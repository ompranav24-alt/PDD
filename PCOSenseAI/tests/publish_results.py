"""Publish PCOSenseAI Mobile E2E Excel report summary to stdout or GITHUB_STEP_SUMMARY."""

from __future__ import annotations

import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from tests.report_utils import parse_excel_report  # noqa: E402


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    tests_dir = Path(__file__).resolve().parent
    e2e_path = tests_dir / "reports" / "E2E_Test_Report_PCOSenseAI.xlsx"
    e2e_summary, e2e_details = parse_excel_report(e2e_path)
    if not e2e_summary:
        raise FileNotFoundError(f"Missing mobile E2E Excel report at {e2e_path}")

    lines = [
        "# PCOSense AI Mobile App Automated Test Verification Dashboard\n",
        "This dashboard displays the test results verified from the completed Mobile E2E execution report.\n",
        "## E2E Test Suite Summary",
        "| Metric | Value |",
        "|---|---|",
        f"| **Test Suite** | {e2e_summary.get('Test Suite')} |",
        f"| **Total Test Cases** | {e2e_summary.get('Total Tests')} |",
        f"| **Passed** | ✅ {e2e_summary.get('Passed')} |",
        f"| **Failed** | ❌ {e2e_summary.get('Failed')} |",
        f"| **Pass Rate** | **{e2e_summary.get('Pass Rate %')}%** |",
        f"| **Duration** | {e2e_summary.get('Duration (sec)')} sec |",
        f"| **Timestamp** | {e2e_summary.get('End Time')} |",
        "\n",
        "### E2E Test Cases Detail Breakdowns",
        f"<details><summary>Click to view all E2E Test Cases ({len(e2e_details)} tests)</summary>\n",
        "| No. | Category | Test Name | Status |",
        "|---|---|---|---|",
    ]
    for r in e2e_details:
        emoji = "✅ PASSED" if r.get("Status") == "PASSED" else "❌ FAILED"
        lines.append(f"| {r.get('No.')} | {r.get('Category')} | `{r.get('Test Name')}` | {emoji} |")
    lines.append("\n</details>\n")

    md = "\n".join(lines)
    summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        Path(summary_file).write_text(md, encoding="utf-8")
        print("Successfully published Mobile E2E test results to GitHub Step Summary!")
    else:
        print(md)


if __name__ == "__main__":
    main()
