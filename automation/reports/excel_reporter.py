"""Excel report generator producing the 7-sheet Automation_Test_Report.xlsx and split workbooks."""

from __future__ import annotations

from collections import defaultdict
from pathlib import Path
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


HEADER_FILL = PatternFill(start_color="2B1940", end_color="2B1940", fill_type="solid")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="FAF5E8")
PASS_FILL = PatternFill(start_color="DFF6DD", end_color="DFF6DD", fill_type="solid")
FAIL_FILL = PatternFill(start_color="FDE7E9", end_color="FDE7E9", fill_type="solid")
SKIP_FILL = PatternFill(start_color="FFF4CE", end_color="FFF4CE", fill_type="solid")


def _style_header(ws, headers: list[str]) -> None:
    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}1"


def _autosize(ws, max_width: int = 48) -> None:
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        longest = max((len(str(c.value or "")) for c in col), default=10)
        ws.column_dimensions[col_letter].width = min(max(longest + 3, 12), max_width)


def _status_fill(status: str) -> PatternFill | None:
    if status == "PASSED":
        return PASS_FILL
    if status in {"FAILED", "BLOCKED"}:
        return FAIL_FILL
    if status == "SKIPPED":
        return SKIP_FILL
    return None


def _write_case_rows(ws, records: list[dict[str, Any]], include_failure_cols: bool = False) -> None:
    headers = [
        "Test ID",
        "Module",
        "Test Name",
        "Priority",
        "Status",
        "Execution Time (s)",
        "Pass/Fail",
        "Preconditions",
        "Test Steps",
        "Test Data",
        "Expected Result",
        "Actual Result",
    ]
    if include_failure_cols:
        headers.extend(["Failure Reason", "Screenshot", "Device Screenshot", "Device Log"])
    _style_header(ws, headers)

    for rec in records:
        row = [
            rec.get("test_id", ""),
            rec.get("module", ""),
            rec.get("test_name", ""),
            rec.get("priority", ""),
            rec.get("status", ""),
            rec.get("execution_time_sec", 0.0),
            rec.get("pass_fail", ""),
            rec.get("preconditions", ""),
            rec.get("test_steps", ""),
            rec.get("test_data", ""),
            rec.get("expected_result", ""),
            rec.get("actual_result", ""),
        ]
        if include_failure_cols:
            row.extend([
                rec.get("failure_reason", ""),
                rec.get("screenshot_path", ""),
                rec.get("device_screenshot_path", ""),
                rec.get("device_log_path", ""),
            ])
        ws.append(row)
        fill = _status_fill(str(rec.get("status", "")))
        if fill is not None:
            ws.cell(row=ws.max_row, column=5).fill = fill
            ws.cell(row=ws.max_row, column=7).fill = fill

    _autosize(ws)


def _write_metrics_sheet(ws, data: dict[str, Any]) -> None:
    meta = data["metadata"]
    summary = data["summary"]
    _style_header(ws, ["Metric", "Value"])
    rows = [
        ("Build Number", meta.get("build_number")),
        ("Execution Date (UTC)", meta.get("execution_date_utc")),
        ("Git Commit", meta.get("git_commit")),
        ("Branch", meta.get("git_branch")),
        ("App Package", meta.get("app_package")),
        ("APK Version", meta.get("app_version")),
        ("Device", meta.get("device_name")),
        ("Android Version", meta.get("android_version")),
        ("Total Test Cases", summary.get("total_test_cases")),
        ("Executed", summary.get("executed")),
        ("Passed", summary.get("passed")),
        ("Failed", summary.get("failed")),
        ("Skipped", summary.get("skipped")),
        ("Blocked", summary.get("blocked")),
        ("Pass Percentage (%)", summary.get("pass_percentage")),
        ("Fail Percentage (%)", summary.get("fail_percentage")),
        ("Execution Duration (s)", meta.get("execution_duration_sec")),
    ]
    for k, v in rows:
        ws.append([k, v])
    _autosize(ws)


def _write_defect_summary_sheet(ws, failed_records: list[dict[str, Any]]) -> None:
    _style_header(ws, ["Defect #", "Test ID", "Module", "Priority", "Test Name", "Failure Reason", "Screenshot", "Device Log"])
    if not failed_records:
        ws.append(["-", "NONE", "-", "-", "No defects recorded in this execution", "-", "-", "-"])
    else:
        for idx, rec in enumerate(failed_records, 1):
            ws.append([
                f"DEF-{idx:03d}",
                rec.get("test_id", ""),
                rec.get("module", ""),
                rec.get("priority", ""),
                rec.get("test_name", ""),
                rec.get("failure_reason", ""),
                rec.get("screenshot_path", ""),
                rec.get("device_log_path", ""),
            ])
    _autosize(ws)


def _write_pass_rate_summary_sheet(ws, records: list[dict[str, Any]]) -> None:
    _style_header(ws, ["Module", "Total", "Executed", "Passed", "Failed", "Skipped", "Blocked", "Pass Rate (%)"])
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for rec in records:
        grouped[str(rec.get("module", "General"))].append(rec)

    for module, items in sorted(grouped.items()):
        total = len(items)
        passed = sum(1 for r in items if r.get("status") == "PASSED")
        failed = sum(1 for r in items if r.get("status") == "FAILED")
        skipped = sum(1 for r in items if r.get("status") == "SKIPPED")
        blocked = sum(1 for r in items if r.get("status") == "BLOCKED")
        executed = total - skipped - blocked
        pass_rate = round((passed / executed * 100.0), 2) if executed > 0 else 0.0
        ws.append([module, total, executed, passed, failed, skipped, blocked, pass_rate])
    _autosize(ws)


def generate_excel_reports(data: dict[str, Any], excel_dir: Path) -> list[Path]:
    """Generate Automation_Test_Report.xlsx (7 sheets) and individual Excel workbooks."""
    excel_dir.mkdir(parents=True, exist_ok=True)
    records = data.get("test_cases", [])
    passed_records = [r for r in records if r.get("status") == "PASSED"]
    failed_records = [r for r in records if r.get("status") in {"FAILED", "BLOCKED"}]
    skipped_records = [r for r in records if r.get("status") == "SKIPPED"]
    executed_records = [r for r in records if r.get("status") not in {"SKIPPED", "BLOCKED"}]

    # 1. Master 7-sheet Automation_Test_Report.xlsx
    master_wb = Workbook()
    ws_exec = master_wb.active
    ws_exec.title = "Executed Test Cases"
    _write_case_rows(ws_exec, executed_records)

    ws_pass = master_wb.create_sheet("Passed Tests")
    _write_case_rows(ws_pass, passed_records)

    ws_fail = master_wb.create_sheet("Failed Tests")
    _write_case_rows(ws_fail, failed_records, include_failure_cols=True)

    ws_skip = master_wb.create_sheet("Skipped Tests")
    _write_case_rows(ws_skip, skipped_records)

    ws_metrics = master_wb.create_sheet("Execution Metrics")
    _write_metrics_sheet(ws_metrics, data)

    ws_defects = master_wb.create_sheet("Defect Summary")
    _write_defect_summary_sheet(ws_defects, failed_records)

    ws_rates = master_wb.create_sheet("Pass Rate Summary")
    _write_pass_rate_summary_sheet(ws_rates, records)

    master_path = excel_dir / "Automation_Test_Report.xlsx"
    master_wb.save(master_path)

    # 2. Passed_Test_Cases.xlsx
    pass_wb = Workbook()
    pass_wb.active.title = "Passed Tests"
    _write_case_rows(pass_wb.active, passed_records)
    passed_path = excel_dir / "Passed_Test_Cases.xlsx"
    pass_wb.save(passed_path)

    # 3. Failed_Test_Cases.xlsx
    fail_wb = Workbook()
    fail_wb.active.title = "Failed Tests"
    _write_case_rows(fail_wb.active, failed_records, include_failure_cols=True)
    failed_path = excel_dir / "Failed_Test_Cases.xlsx"
    fail_wb.save(failed_path)

    # 4. Execution_Summary.xlsx
    sum_wb = Workbook()
    sum_wb.active.title = "Execution Metrics"
    _write_metrics_sheet(sum_wb.active, data)
    ws_sum_rates = sum_wb.create_sheet("Pass Rate Summary")
    _write_pass_rate_summary_sheet(ws_sum_rates, records)
    summary_path = excel_dir / "Execution_Summary.xlsx"
    sum_wb.save(summary_path)

    return [master_path, passed_path, failed_path, summary_path]
