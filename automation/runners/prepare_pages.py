"""Prepare GitHub Pages site directory with reports/latest/ and reports/history/build-NNN/."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

from automation.reports.html_reporter import generate_html_reports
from automation.utils.history_util import append_build_history


def copy_tree_contents(src: Path, dst: Path) -> None:
    dst.mkdir(parents=True, exist_ok=True)
    if not src.exists():
        return
    for item in src.iterdir():
        target = dst / item.name
        if item.is_dir():
            shutil.copytree(item, target, dirs_exist_ok=True)
        else:
            shutil.copy2(item, target)


def format_build_folder(build_number: str) -> str:
    if build_number.isdigit():
        return f"build-{int(build_number):03d}"
    return f"build-{build_number}"


def build_root_index(history: list[dict], repo_slug: str) -> str:
    rows = "".join(
        f"<li><a href='./reports/history/{format_build_folder(str(h['build_number']))}/execution-report.html'>"
        f"Build #{h['build_number']}</a> — {h['pass_percentage']}% pass ({h['passed']}/{h['executed']}) · {h['execution_date_utc']}</li>"
        for h in reversed(history[-15:])
    )
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta http-equiv="refresh" content="0; url=./reports/latest/execution-report.html"/>
<title>PCOSense E2E Reports — {repo_slug}</title>
<style>
  body {{ font-family: system-ui, sans-serif; background: #120b1c; color: #faf5e8; padding: 32px; line-height: 1.6; }}
  a {{ color: #d4957a; }}
</style>
</head>
<body>
  <h1>PCOSense Android E2E Reports</h1>
  <p>Redirecting to <a href="./reports/latest/execution-report.html">Latest Execution Report</a>...</p>
  <h2>Recent Builds</h2>
  <ul>{rows}</ul>
</body>
</html>
"""


def main() -> int:
    parser = argparse.ArgumentParser(description="Publish reports to GitHub Pages layout.")
    parser.add_argument("--results-dir", required=True, help="Path to Test Results artifact directory")
    parser.add_argument("--pages-dir", required=True, help="Path to checked-out gh-pages working directory")
    parser.add_argument("--build-number", default="", help="Override build number")
    args = parser.parse_args()

    results_dir = Path(args.results_dir)
    pages_dir = Path(args.pages_dir)
    json_file = results_dir / "JSON" / "execution-results.json"
    data = json.loads(json_file.read_text(encoding="utf-8"))

    meta = data["metadata"]
    summary = data["summary"]
    build_num = str(args.build_number or meta.get("build_number", "1"))
    meta["build_number"] = build_num

    reports_root = pages_dir / "reports"
    history_root = reports_root / "history"
    history_file = history_root / "history.json"
    build_dir = history_root / format_build_folder(build_num)
    latest_dir = reports_root / "latest"

    entry = {
        "build_number": build_num,
        "execution_date_utc": meta.get("execution_date_utc"),
        "git_commit": meta.get("git_commit"),
        "git_branch": meta.get("git_branch"),
        "total_test_cases": summary.get("total_test_cases"),
        "executed": summary.get("executed"),
        "passed": summary.get("passed"),
        "failed": summary.get("failed"),
        "skipped": summary.get("skipped"),
        "pass_percentage": summary.get("pass_percentage"),
        "execution_duration_sec": meta.get("execution_duration_sec"),
    }
    history = append_build_history(history_file, entry, max_entries=100)

    # Refresh latest/ cleanly and archive build-NNN/
    if latest_dir.exists():
        shutil.rmtree(latest_dir)
    latest_dir.mkdir(parents=True, exist_ok=True)
    build_dir.mkdir(parents=True, exist_ok=True)

    for dest in (latest_dir, build_dir):
        generate_html_reports(data, dest, history, screenshots_rel_prefix="screenshots")
        copy_tree_contents(results_dir / "Screenshots", dest / "screenshots")
        copy_tree_contents(results_dir / "Logs", dest / "logs")
        if (results_dir / "Summary" / "summary.md").exists():
            shutil.copy2(results_dir / "Summary" / "summary.md", dest / "summary.md")
        shutil.copy2(json_file, dest / "execution-results.json")
        copy_tree_contents(results_dir / "Excel", dest / "excel")

    (reports_root / "index.html").write_text(
        build_root_index(history, str(meta.get("github_repo", "ompranav24-alt/PDD"))),
        encoding="utf-8",
    )
    if not (pages_dir / "index.html").exists():
        (pages_dir / "index.html").write_text(
            build_root_index(history, str(meta.get("github_repo", "ompranav24-alt/PDD"))),
            encoding="utf-8",
        )
    (pages_dir / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Prepared GitHub Pages bundle in {pages_dir} (build {format_build_folder(build_num)})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
