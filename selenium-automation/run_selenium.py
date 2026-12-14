"""Runner for Selenium Web E2E tests generating Excel, HTML, JSON, and Markdown reports."""

from __future__ import annotations

import argparse
import html
import json
import os
import sys
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pytest
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent


def write_excel(results: list[dict[str, Any]], summary: dict[str, Any], out_path: Path) -> None:
    wb = Workbook()
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="F8FAFC")
    pass_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    fail_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")

    def prep(ws, headers: list[str]) -> None:
        ws.append(headers)
        for i in range(1, len(headers) + 1):
            c = ws.cell(row=1, column=i)
            c.fill = header_fill
            c.font = header_font
            c.alignment = Alignment(horizontal="center", vertical="center")
        ws.freeze_panes = "A2"

    def autosize(ws) -> None:
        for col in ws.columns:
            letter = get_column_letter(col[0].column)
            longest = max((len(str(c.value or "")) for c in col), default=12)
            ws.column_dimensions[letter].width = min(max(longest + 4, 12), 48)

    ws1 = wb.active
    ws1.title = "Executed Tests"
    prep(ws1, ["Test ID", "Module", "Test Name", "Status", "Duration (s)", "Detail", "Screenshot"])
    for r in results:
        ws1.append([r["test_id"], r["module"], r["test_name"], r["status"], r["duration_sec"], r["detail"], r["screenshot"]])
        ws1.cell(row=ws1.max_row, column=4).fill = pass_fill if r["status"] == "PASSED" else fail_fill
    autosize(ws1)

    ws2 = wb.create_sheet("Summary Metrics")
    prep(ws2, ["Metric", "Value"])
    for k, v in summary.items():
        ws2.append([k, v])
    autosize(ws2)

    ws3 = wb.create_sheet("Module Breakdown")
    prep(ws3, ["Module", "Total", "Passed", "Failed", "Pass Rate (%)"])
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in results:
        grouped[r["module"]].append(r)
    for mod, items in sorted(grouped.items()):
        tot = len(items)
        p = sum(1 for x in items if x["status"] == "PASSED")
        f = tot - p
        ws3.append([mod, tot, p, f, round(p / tot * 100.0, 2) if tot else 0.0])
    autosize(ws3)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out_path)


def write_html(results: list[dict[str, Any]], summary: dict[str, Any], out_path: Path) -> None:
    rows = "".join(
        f"<tr><td><strong>{html.escape(r['test_id'])}</strong></td>"
        f"<td>{html.escape(r['module'])}</td>"
        f"<td>{html.escape(r['test_name'])}</td>"
        f"<td style='color:{'#4cc38a' if r['status']=='PASSED' else '#ef6461'};font-weight:700'>{r['status']}</td>"
        f"<td>{r['duration_sec']}s</td>"
        f"<td>{html.escape(r['detail'])}</td></tr>"
        for r in results
    )
    doc = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Selenium Web E2E Report</title>
<style>
  body{{font-family:system-ui,sans-serif;background:#120b1c;color:#faf5e8;padding:24px;margin:0}}
  .wrap{{max-width:1200px;margin:0 auto}}
  .grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:20px 0}}
  .card{{background:#1d122c;border:1px solid rgba(250,245,232,.14);border-radius:12px;padding:14px}}
  table{{width:100%;border-collapse:collapse;background:#1d122c;border-radius:12px;overflow:hidden;font-size:13px}}
  th,td{{padding:10px 12px;border-bottom:1px solid rgba(250,245,232,.1);text-align:left}}
  th{{color:#c2b3d6;text-transform:uppercase;font-size:11px}}
</style></head><body><div class="wrap">
<h1>Selenium Web E2E Execution Report</h1>
<p>Target: <code>{html.escape(str(summary['target_url']))}</code> · Date: {html.escape(str(summary['execution_date_utc']))}</p>
<div class="grid">
  <div class="card"><div>Total</div><h2>{summary['total']}</h2></div>
  <div class="card"><div>Passed</div><h2 style="color:#4cc38a">{summary['passed']}</h2></div>
  <div class="card"><div>Failed</div><h2 style="color:#ef6461">{summary['failed']}</h2></div>
  <div class="card"><div>Pass Rate</div><h2 style="color:#4cc38a">{summary['pass_percentage']}%</h2></div>
  <div class="card"><div>Duration</div><h2>{summary['duration_sec']}s</h2></div>
</div>
<table><thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Status</th><th>Time</th><th>Detail</th></tr></thead>
<tbody>{rows}</tbody></table></div></body></html>"""
    out_path.write_text(doc, encoding="utf-8")


def write_markdown(results: list[dict[str, Any]], summary: dict[str, Any], out_path: Path) -> None:
    lines = [
        "# Selenium Web E2E Execution Summary",
        "",
        f"- **Target URL:** `{summary['target_url']}`",
        f"- **Execution Date:** {summary['execution_date_utc']}",
        f"- **Total Tests:** {summary['total']}",
        f"- **Passed / Failed:** {summary['passed']} / {summary['failed']} ({summary['pass_percentage']}%)",
        f"- **Duration:** {summary['duration_sec']}s",
        "",
        "| Test ID | Module | Test Name | Status | Time (s) |",
        "| --- | --- | --- | --- | ---: |",
    ]
    for r in results:
        lines.append(f"| `{r['test_id']}` | {r['module']} | {r['test_name']} | {r['status']} | {r['duration_sec']} |")
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Selenium Web E2E tests and produce reports.")
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument("--results-dir", default=str(REPO_ROOT / "Selenium Test Results"))
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    os.environ["SELENIUM_BASE_URL"] = args.base_url
    os.environ["SELENIUM_RESULTS_DIR"] = args.results_dir
    if args.dry_run:
        os.environ["SELENIUM_DRY_RUN"] = "true"

    results_dir = Path(args.results_dir)
    results_dir.mkdir(parents=True, exist_ok=True)

    sys.path.insert(0, str(SCRIPT_DIR))
    import test_web_e2e  # noqa: E402

    test_web_e2e.RESULTS.clear()
    t0 = time.perf_counter()
    exit_code = pytest.main(["-v", str(SCRIPT_DIR / "test_web_e2e.py")])
    elapsed = round(time.perf_counter() - t0, 2)

    results = list(test_web_e2e.RESULTS)
    total = len(results)
    passed = sum(1 for r in results if r["status"] == "PASSED")
    failed = total - passed
    pass_pct = round((passed / total * 100.0), 2) if total else 0.0
    summary = {
        "target_url": args.base_url,
        "execution_date_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "total": total,
        "passed": passed,
        "failed": failed,
        "pass_percentage": pass_pct,
        "duration_sec": elapsed,
        "dry_run": args.dry_run,
    }

    (results_dir / "selenium-results.json").write_text(json.dumps({"summary": summary, "tests": results}, indent=2), encoding="utf-8")
    write_excel(results, summary, results_dir / "selenium-report.xlsx")
    write_html(results, summary, results_dir / "selenium-report.html")
    write_markdown(results, summary, results_dir / "summary.md")
    print((results_dir / "summary.md").read_text(encoding="utf-8"))
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
