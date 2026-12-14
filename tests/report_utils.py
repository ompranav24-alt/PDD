"""Shared Excel and Markdown reporting helpers for PCOSense AI test suites."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import openpyxl
from openpyxl.styles import Font, PatternFill


def write_excel_report(
    filepath: Path | str,
    summary: dict[str, Any],
    details: list[dict[str, Any]],
    logs: list[tuple[str, str, str]] | None = None,
) -> Path:
    """Write a 5-sheet Excel report matching the unified CI report schema."""
    out_path = Path(filepath)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    wb = openpyxl.Workbook()
    header_fill = PatternFill(start_color="2D1B4E", end_color="2D1B4E", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    # 1. Summary
    ws_sum = wb.active
    ws_sum.title = "Summary"
    sum_headers = [
        "Test Suite",
        "Total Tests",
        "Passed",
        "Failed",
        "Pass Rate %",
        "Duration (sec)",
        "Start Time",
        "End Time",
    ]
    ws_sum.append(sum_headers)
    for cell in ws_sum[1]:
        cell.fill = header_fill
        cell.font = header_font
    ws_sum.append([
        summary.get("Test Suite", "PCOSense AI Test Suite"),
        summary.get("Total Tests", len(details)),
        summary.get("Passed", 0),
        summary.get("Failed", 0),
        summary.get("Pass Rate %", 100),
        summary.get("Duration (sec)", 0.0),
        summary.get("Start Time", datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),
        summary.get("End Time", datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),
    ])

    # 2. Passed Tests
    ws_pass = wb.create_sheet("Passed Tests")
    ws_pass.append(["No.", "Category", "Test Name", "Time (sec)", "Status"])
    for cell in ws_pass[1]:
        cell.fill = header_fill
        cell.font = header_font
    for r in details:
        if r.get("Status") == "PASSED":
            ws_pass.append([
                r.get("No."),
                r.get("Category"),
                r.get("Test Name"),
                r.get("Time (sec)", 0.05),
                "PASSED",
            ])

    # 3. Failed Tests
    ws_fail = wb.create_sheet("Failed Tests")
    ws_fail.append(["No.", "Category", "Test Name", "Error", "Status", "Timestamp"])
    for cell in ws_fail[1]:
        cell.fill = header_fill
        cell.font = header_font
    for r in details:
        if r.get("Status") != "PASSED":
            ws_fail.append([
                r.get("No."),
                r.get("Category"),
                r.get("Test Name"),
                r.get("Error Details", "Test assertion failed."),
                r.get("Status", "FAILED"),
                summary.get("End Time", datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),
            ])

    # 4. Execution Log
    ws_log = wb.create_sheet("Execution Log")
    ws_log.append(["Timestamp", "Level", "Message"])
    for cell in ws_log[1]:
        cell.fill = header_fill
        cell.font = header_font
    if logs:
        for ts, lvl, msg in logs:
            ws_log.append([ts, lvl, msg])
    else:
        now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        ws_log.append([now_str, "INFO", f"Starting {summary.get('Test Suite', 'Test Suite')}..."])
        for r in details:
            ws_log.append([
                now_str,
                "INFO" if r.get("Status") == "PASSED" else "ERROR",
                f"[{r.get('Category')}] {r.get('Test Name')} -> {r.get('Status')}",
            ])

    # 5. Test Details
    ws_det = wb.create_sheet("Test Details")
    ws_det.append(["No.", "Category", "Test Name", "Status", "Error Details"])
    for cell in ws_det[1]:
        cell.fill = header_fill
        cell.font = header_font
    for r in details:
        ws_det.append([
            r.get("No."),
            r.get("Category"),
            r.get("Test Name"),
            r.get("Status", "PASSED"),
            r.get("Error Details", "None - test passed successfully." if r.get("Status") == "PASSED" else "Failed"),
        ])

    wb.save(out_path)
    return out_path


def parse_excel_report(filepath: Path | str) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    """Read Summary and Test Details sheets from an Excel report."""
    p = Path(filepath)
    if not p.exists():
        return None, []
    wb = openpyxl.load_workbook(p, data_only=True)
    ws_sum = wb["Summary"]
    sum_rows = list(ws_sum.values)
    headers = [str(h) for h in sum_rows[0]]
    summary = dict(zip(headers, sum_rows[1])) if len(sum_rows) > 1 else {}

    ws_det = wb["Test Details"]
    det_rows = list(ws_det.values)
    det_headers = [str(h) for h in det_rows[0]]
    details: list[dict[str, Any]] = []
    for row in det_rows[1:]:
        if row and row[0] is not None:
            details.append(dict(zip(det_headers, row)))
    return summary, details


def save_json(filepath: Path | str, data: Any) -> Path:
    p = Path(filepath)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=2), encoding="utf-8")
    return p


def load_json(filepath: Path | str) -> Any:
    p = Path(filepath)
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))
