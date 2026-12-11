"""Markdown summary generator for GitHub Actions Summary and Summary/summary.md."""

from __future__ import annotations

from pathlib import Path
from typing import Any


def generate_markdown_summary(data: dict[str, Any], output_path: Path) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    meta = data["metadata"]
    summary = data["summary"]
    records = data.get("test_cases", [])

    passed = [r for r in records if r.get("status") == "PASSED"]
    failed = [r for r in records if r.get("status") in {"FAILED", "BLOCKED"}]
    skipped = [r for r in records if r.get("status") == "SKIPPED"]

    lines = [
        "# Android Appium E2E Execution Summary",
        "",
        f"- **Build Number:** {meta.get('build_number')}",
        f"- **Execution Date:** {meta.get('execution_date_utc')}",
        f"- **Git Commit:** `{meta.get('git_commit')}`",
        f"- **Branch:** `{meta.get('git_branch')}`",
        f"- **APK Version:** {meta.get('app_version')}",
        f"- **Device:** {meta.get('device_name')}",
        f"- **Android Version:** {meta.get('android_version')}",
        "",
        "## Execution Metrics",
        "",
        "| Metric | Value |",
        "| --- | ---: |",
        f"| Total Test Cases | {summary.get('total_test_cases')} |",
        f"| Executed | {summary.get('executed')} |",
        f"| Passed | {summary.get('passed')} |",
        f"| Failed | {summary.get('failed')} |",
        f"| Skipped | {summary.get('skipped')} |",
        f"| Blocked | {summary.get('blocked')} |",
        f"| Pass Percentage | {summary.get('pass_percentage')}% |",
        f"| Fail Percentage | {summary.get('fail_percentage')}% |",
        f"| Execution Duration | {meta.get('execution_duration_sec')}s |",
        "",
        "## PASSED TESTS (Sample / Highlights)",
        "",
    ]
    for r in passed[:25]:
        lines.append(f"- ✓ `{r['test_id']}` - {r['test_name']}")
    if len(passed) > 25:
        lines.append(f"- _...and {len(passed) - 25} more passed test cases (see `Automation_Test_Report.xlsx` / `execution-report.html`)._")

    lines.extend(["", "## FAILED TESTS", ""])
    if not failed:
        lines.append("- None (0 failed tests)")
    else:
        for r in failed:
            lines.append(f"- ✗ `{r['test_id']}` - {r['test_name']}")
            lines.append(f"  Reason: {r.get('failure_reason') or r.get('actual_result')}")

    lines.extend(["", "## SKIPPED TESTS", ""])
    if not skipped:
        lines.append("- None (0 skipped tests)")
    else:
        for r in skipped:
            lines.append(f"- `- {r['test_id']}` - {r['test_name']}")
            lines.append(f"  Reason: {r.get('actual_result')}")

    output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return output_path
