"""HTML report generators for execution-report.html, dashboard.html, and trends.html."""

from __future__ import annotations

import html
from collections import defaultdict
from pathlib import Path
from typing import Any


BASE_CSS = """
:root {
  --bg: #120b1c;
  --card: #1d122c;
  --border: rgba(250, 245, 232, 0.12);
  --text: #faf5e8;
  --muted: #b8a9c9;
  --accent: #d4957a;
  --pass: #4cc38a;
  --fail: #ef6461;
  --skip: #e6b85c;
}
* { box-sizing: border-box; }
body {
  margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg); color: var(--text); padding: 24px; line-height: 1.5;
}
.container { max-width: 1320px; margin: 0 auto; }
.nav { display: flex; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
.nav-links { display: flex; gap: 10px; flex-wrap: wrap; }
.nav a {
  color: var(--text); text-decoration: none; padding: 8px 14px; border-radius: 999px;
  background: var(--card); border: 1px solid var(--border); font-size: 13px; font-weight: 600;
}
.nav a.active { background: var(--accent); color: #1b0f26; border-color: var(--accent); }
h1 { margin: 0 0 6px 0; font-size: 26px; }
.subtitle { color: var(--muted); font-size: 14px; margin-bottom: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 14px; margin-bottom: 24px; }
.card {
  background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 16px;
}
.card .label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted); }
.card .value { font-size: 28px; font-weight: 700; margin-top: 4px; }
.pass { color: var(--pass); } .fail { color: var(--fail); } .skip { color: var(--skip); }
.section { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 22px; overflow-x: auto; }
.section h2 { margin-top: 0; font-size: 18px; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
th { color: var(--muted); font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.6px; }
.badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.badge-PASSED { background: rgba(76,195,138,0.18); color: var(--pass); }
.badge-FAILED, .badge-BLOCKED { background: rgba(239,100,97,0.2); color: var(--fail); }
.badge-SKIPPED { background: rgba(230,184,92,0.2); color: var(--skip); }
.controls { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
input, select {
  background: #140c21; color: var(--text); border: 1px solid var(--border);
  border-radius: 8px; padding: 8px 12px; font-size: 13px;
}
.bar-bg { background: rgba(255,255,255,0.08); height: 10px; border-radius: 999px; overflow: hidden; min-width: 120px; }
.bar-fill { height: 100%; background: var(--pass); }
.shot-thumb { max-width: 180px; border-radius: 8px; border: 1px solid var(--border); display: block; margin-top: 6px; }
pre { background: #12091d; padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 12px; color: #f6c9c8; }
"""


def _esc(val: Any) -> str:
    return html.escape(str(val if val is not None else ""))


def _nav_bar(active: str, build_num: str) -> str:
    links = [
        ("execution-report.html", "Execution Report"),
        ("dashboard.html", "Dashboard"),
        ("trends.html", "Historical Trends"),
    ]
    nav_html = "".join(
        f'<a href="{href}" class="{"active" if href == active else ""}">{label}</a>'
        for href, label in links
    )
    return (
        f'<div class="nav">'
        f'<div><strong>PCOSense Android E2E</strong> · Build #{_esc(build_num)}</div>'
        f'<div class="nav-links">{nav_html}</div>'
        f'</div>'
    )


def _render_trends_svg(history: list[dict[str, Any]]) -> str:
    if not history:
        return "<p>No historical build records yet.</p>"
    w, h, pad = 760, 200, 32
    pts: list[str] = []
    n = len(history)
    for i, item in enumerate(history):
        x = pad + (i * (w - 2 * pad) / max(n - 1, 1))
        pct = float(item.get("pass_percentage", 0.0))
        y = h - pad - ((pct / 100.0) * (h - 2 * pad))
        pts.append(f"{x:.1f},{y:.1f}")
    polyline = " ".join(pts)
    dots = "".join(
        f'<circle cx="{pt.split(",")[0]}" cy="{pt.split(",")[1]}" r="4.5" fill="#d4957a">'
        f'<title>Build #{_esc(item.get("build_number"))}: {_esc(item.get("pass_percentage"))}%</title></circle>'
        for pt, item in zip(pts, history)
    )
    return (
        f'<svg viewBox="0 0 {w} {h}" width="100%" height="200" style="background:#140c21;border-radius:10px;">'
        f'<line x1="{pad}" y1="{h-pad}" x2="{w-pad}" y2="{h-pad}" stroke="rgba(255,255,255,0.2)"/>'
        f'<line x1="{pad}" y1="{pad}" x2="{pad}" y2="{h-pad}" stroke="rgba(255,255,255,0.2)"/>'
        f'<polyline fill="none" stroke="#4cc38a" stroke-width="3" points="{polyline}"/>'
        f'{dots}'
        f'</svg>'
    )


def generate_html_reports(
    data: dict[str, Any],
    html_dir: Path,
    history: list[dict[str, Any]],
    screenshots_rel_prefix: str = "../Screenshots",
) -> list[Path]:
    html_dir.mkdir(parents=True, exist_ok=True)
    meta = data["metadata"]
    summary = data["summary"]
    records = data.get("test_cases", [])
    failed_records = [r for r in records if r.get("status") in {"FAILED", "BLOCKED"}]

    # Module breakdown
    by_module: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in records:
        by_module[str(r.get("module", "General"))].append(r)

    module_rows = []
    for mod, items in sorted(by_module.items()):
        tot = len(items)
        p = sum(1 for x in items if x.get("status") == "PASSED")
        f = sum(1 for x in items if x.get("status") in {"FAILED", "BLOCKED"})
        s = sum(1 for x in items if x.get("status") == "SKIPPED")
        ex = tot - s
        rate = round((p / ex * 100.0), 2) if ex > 0 else 0.0
        module_rows.append(
            f"<tr><td>{_esc(mod)}</td><td>{tot}</td><td>{ex}</td>"
            f"<td class='pass'>{p}</td><td class='fail'>{f}</td><td class='skip'>{s}</td>"
            f"<td>{rate}%<div class='bar-bg'><div class='bar-fill' style='width:{rate}%'></div></div></td></tr>"
        )

    failure_cards = []
    for rec in failed_records:
        shot_html = ""
        if rec.get("screenshot_path"):
            fname = Path(str(rec["screenshot_path"])).name
            shot_html = f'<a href="{screenshots_rel_prefix}/{_esc(fname)}" target="_blank"><img class="shot-thumb" src="{screenshots_rel_prefix}/{_esc(fname)}" alt="Failure screenshot"/></a>'
        failure_cards.append(
            f"<div class='section' style='border-color:rgba(239,100,97,0.4)'>"
            f"<h3>{_esc(rec['test_id'])} — {_esc(rec['test_name'])}</h3>"
            f"<p><strong>Module:</strong> {_esc(rec['module'])} | <strong>Priority:</strong> {_esc(rec['priority'])}</p>"
            f"<p><strong>Reason:</strong> {_esc(rec.get('failure_reason') or rec.get('actual_result'))}</p>"
            f"{shot_html}"
            f"<pre>{_esc(rec.get('stack_trace', ''))}</pre>"
            f"</div>"
        )
    failures_section = "".join(failure_cards) if failure_cards else "<p class='pass'>No failures detected in this execution.</p>"

    case_rows = []
    for r in records:
        shot_link = ""
        if r.get("screenshot_path"):
            fname = Path(str(r["screenshot_path"])).name
            shot_link = f'<a style="color:#d4957a" href="{screenshots_rel_prefix}/{_esc(fname)}" target="_blank">View</a>'
        case_rows.append(
            f"<tr data-status='{_esc(r['status'])}' data-module='{_esc(r['module'])}'>"
            f"<td><strong>{_esc(r['test_id'])}</strong></td>"
            f"<td>{_esc(r['module'])}</td>"
            f"<td>{_esc(r['test_name'])}</td>"
            f"<td>{_esc(r['priority'])}</td>"
            f"<td><span class='badge badge-{_esc(r['status'])}'>{_esc(r['status'])}</span></td>"
            f"<td>{_esc(r['execution_time_sec'])}s</td>"
            f"<td>{_esc(r['expected_result'])}</td>"
            f"<td>{_esc(r['actual_result'])}</td>"
            f"<td>{shot_link}</td>"
            f"</tr>"
        )

    history_rows = "".join(
        f"<tr><td>#{_esc(item.get('build_number'))}</td><td>{_esc(item.get('execution_date_utc'))}</td>"
        f"<td>{_esc(item.get('git_commit'))}</td><td>{_esc(item.get('total_test_cases'))}</td>"
        f"<td class='pass'>{_esc(item.get('passed'))}</td><td class='fail'>{_esc(item.get('failed'))}</td>"
        f"<td class='skip'>{_esc(item.get('skipped'))}</td><td><strong>{_esc(item.get('pass_percentage'))}%</strong></td>"
        f"<td>{_esc(item.get('execution_duration_sec'))}s</td></tr>"
        for item in reversed(history)
    )

    filter_js = """
    <script>
      function filterTable() {
        const q = document.getElementById('searchBox').value.toLowerCase();
        const st = document.getElementById('statusFilter').value;
        const rows = document.querySelectorAll('#casesTable tbody tr');
        rows.forEach(r => {
          const text = r.innerText.toLowerCase();
          const rowSt = r.getAttribute('data-status');
          const match = text.includes(q) && (st === 'ALL' || rowSt === st);
          r.style.display = match ? '' : 'none';
        });
      }
    </script>
    """

    # 1. execution-report.html
    exec_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>PCOSense Android E2E Execution Report — Build #{_esc(meta['build_number'])}</title>
<style>{BASE_CSS}</style>
</head>
<body>
<div class="container">
  {_nav_bar("execution-report.html", str(meta["build_number"]))}
  <h1>Android Appium E2E Execution Report</h1>
  <div class="subtitle">
    Date: {_esc(meta['execution_date_utc'])} · Commit: <code>{_esc(meta['git_commit'])}</code> ({_esc(meta['git_branch'])}) ·
    Device: {_esc(meta['device_name'])} (Android {_esc(meta['android_version'])}) · App v{_esc(meta['app_version'])}
  </div>

  <div class="grid">
    <div class="card"><div class="label">Total Tests</div><div class="value">{summary['total_test_cases']}</div></div>
    <div class="card"><div class="label">Executed</div><div class="value">{summary['executed']}</div></div>
    <div class="card"><div class="label">Passed</div><div class="value pass">{summary['passed']}</div></div>
    <div class="card"><div class="label">Failed</div><div class="value fail">{summary['failed']}</div></div>
    <div class="card"><div class="label">Skipped</div><div class="value skip">{summary['skipped']}</div></div>
    <div class="card"><div class="label">Pass %</div><div class="value pass">{summary['pass_percentage']}%</div></div>
    <div class="card"><div class="label">Duration</div><div class="value">{meta['execution_duration_sec']}s</div></div>
  </div>

  <div class="section">
    <h2>Module Pass Rate Breakdown</h2>
    <table><thead><tr><th>Module</th><th>Total</th><th>Executed</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Pass Rate</th></tr></thead>
    <tbody>{"".join(module_rows)}</tbody></table>
  </div>

  <div class="section">
    <h2>Failure Details &amp; Screenshots</h2>
    {failures_section}
  </div>

  <div class="section">
    <h2>Historical Trends</h2>
    {_render_trends_svg(history)}
    <table style="margin-top:14px"><thead><tr><th>Build</th><th>Date</th><th>Commit</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Pass %</th><th>Duration</th></tr></thead>
    <tbody>{history_rows}</tbody></table>
  </div>

  <div class="section">
    <h2>All Test Cases ({len(records)})</h2>
    <div class="controls">
      <input id="searchBox" type="text" placeholder="Search ID, module, or test name..." onkeyup="filterTable()"/>
      <select id="statusFilter" onchange="filterTable()">
        <option value="ALL">All Statuses</option>
        <option value="PASSED">PASSED</option>
        <option value="FAILED">FAILED</option>
        <option value="SKIPPED">SKIPPED</option>
      </select>
    </div>
    <table id="casesTable">
      <thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Priority</th><th>Status</th><th>Time</th><th>Expected</th><th>Actual</th><th>Shot</th></tr></thead>
      <tbody>{"".join(case_rows)}</tbody>
    </table>
  </div>
</div>
{filter_js}
</body></html>"""

    # 2. dashboard.html
    dash_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>PCOSense QA Dashboard — Build #{_esc(meta['build_number'])}</title>
<style>{BASE_CSS}</style>
</head>
<body>
<div class="container">
  {_nav_bar("dashboard.html", str(meta["build_number"]))}
  <h1>QA Executive Dashboard</h1>
  <div class="subtitle">App: {_esc(meta['app_package'])} v{_esc(meta['app_version'])} · Device: {_esc(meta['device_name'])} (Android {_esc(meta['android_version'])})</div>
  <div class="grid">
    <div class="card"><div class="label">Total Suite</div><div class="value">{summary['total_test_cases']}</div></div>
    <div class="card"><div class="label">Pass Rate</div><div class="value pass">{summary['pass_percentage']}%</div></div>
    <div class="card"><div class="label">Failed</div><div class="value fail">{summary['failed']}</div></div>
    <div class="card"><div class="label">Skipped</div><div class="value skip">{summary['skipped']}</div></div>
    <div class="card"><div class="label">Duration</div><div class="value">{meta['execution_duration_sec']}s</div></div>
  </div>
  <div class="section">
    <h2>Module Health Matrix</h2>
    <table><thead><tr><th>Module</th><th>Total</th><th>Executed</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Pass Rate</th></tr></thead>
    <tbody>{"".join(module_rows)}</tbody></table>
  </div>
  <div class="section">
    <h2>Recent Pass Rate Trend</h2>
    {_render_trends_svg(history)}
  </div>
</div>
</body></html>"""

    # 3. trends.html
    trends_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>PCOSense Execution Trends — Build #{_esc(meta['build_number'])}</title>
<style>{BASE_CSS}</style>
</head>
<body>
<div class="container">
  {_nav_bar("trends.html", str(meta["build_number"]))}
  <h1>Historical Execution Trends</h1>
  <div class="subtitle">Tracking pass rate and duration across CI builds for {_esc(meta['github_repo'])}</div>
  <div class="section">
    <h2>Pass Percentage Over Builds</h2>
    {_render_trends_svg(history)}
  </div>
  <div class="section">
    <h2>Build Archive</h2>
    <table><thead><tr><th>Build</th><th>Date</th><th>Commit</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Pass %</th><th>Duration</th></tr></thead>
    <tbody>{history_rows}</tbody></table>
  </div>
</div>
</body></html>"""

    p1 = html_dir / "execution-report.html"
    p2 = html_dir / "dashboard.html"
    p3 = html_dir / "trends.html"
    p1.write_text(exec_html, encoding="utf-8")
    p2.write_text(dash_html, encoding="utf-8")
    p3.write_text(trends_html, encoding="utf-8")
    return [p1, p2, p3]
