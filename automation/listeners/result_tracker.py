"""Execution result tracker and Pytest listener for detailed test telemetry."""

from __future__ import annotations

import threading
import time
import traceback
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from automation.logs.logger import capture_adb_logcat
from automation.utils.screenshot_util import capture_appium_screenshot, capture_device_screenshot


@dataclass
class TestExecutionRecord:
    test_id: str
    module: str
    test_name: str
    priority: str
    preconditions: str
    test_steps: str
    test_data: str
    expected_result: str
    actual_result: str
    status: str          # PASSED | FAILED | SKIPPED | BLOCKED
    pass_fail: str       # PASS | FAIL | SKIP | BLOCKED
    execution_time_sec: float
    failure_reason: str = ""
    stack_trace: str = ""
    screenshot_path: str = ""
    device_screenshot_path: str = ""
    device_log_path: str = ""
    timestamp_utc: str = ""


class ResultTracker:
    """Thread-safe collector for test case execution outcomes."""

    def __init__(self, results_dir: Path, udid: str = "") -> None:
        self._lock = threading.Lock()
        self._records: dict[str, TestExecutionRecord] = {}
        self._failure_artifacts_count = 0
        self.results_dir = results_dir
        self.udid = udid
        self.started_at = time.perf_counter()
        self.started_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    def record(
        self,
        case: dict[str, Any],
        status: str,
        actual_result: str,
        duration_sec: float,
        driver: Any = None,
        failure_reason: str = "",
        exc: BaseException | None = None,
        capture_artifacts: bool = False,
    ) -> TestExecutionRecord:
        test_id = str(case["test_id"])
        pass_fail_map = {
            "PASSED": "PASS",
            "FAILED": "FAIL",
            "SKIPPED": "SKIP",
            "BLOCKED": "BLOCKED",
        }
        stack = ""
        if exc is not None:
            stack = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))

        screenshot_rel = ""
        device_screenshot_rel = ""
        log_rel = ""

        if capture_artifacts or status in {"FAILED", "BLOCKED"}:
            should_capture = capture_artifacts or self._failure_artifacts_count < 25
            if should_capture:
                shots_dir = self.results_dir / "Screenshots"
                shot = capture_appium_screenshot(driver, shots_dir, test_id, suffix=status.lower())
                if shot is not None:
                    screenshot_rel = str(shot.relative_to(self.results_dir)).replace("\\", "/")
                elif status in {"FAILED", "BLOCKED"}:
                    dev_shot = capture_device_screenshot(shots_dir, test_id, udid=self.udid)
                    if dev_shot is not None:
                        device_screenshot_rel = str(dev_shot.relative_to(self.results_dir)).replace("\\", "/")
                if status in {"FAILED", "BLOCKED"}:
                    self._failure_artifacts_count += 1
                    if self._failure_artifacts_count <= 10:
                        log_file = self.results_dir / "Logs" / f"{test_id}_logcat.log"
                        captured_log = capture_adb_logcat(log_file, udid=self.udid, tail_lines=300)
                        if captured_log is not None:
                            log_rel = str(captured_log.relative_to(self.results_dir)).replace("\\", "/")

        rec = TestExecutionRecord(
            test_id=test_id,
            module=str(case["module"]),
            test_name=str(case["test_name"]),
            priority=str(case["priority"]),
            preconditions=str(case["preconditions"]),
            test_steps=str(case["test_steps"]),
            test_data=str(case["test_data"]),
            expected_result=str(case["expected_result"]),
            actual_result=actual_result,
            status=status,
            pass_fail=pass_fail_map.get(status, "FAIL"),
            execution_time_sec=round(duration_sec, 4),
            failure_reason=failure_reason,
            stack_trace=stack,
            screenshot_path=screenshot_rel,
            device_screenshot_path=device_screenshot_rel,
            device_log_path=log_rel,
            timestamp_utc=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        )

        with self._lock:
            self._records[test_id] = rec
        return rec

    def all_records(self) -> list[dict[str, Any]]:
        with self._lock:
            return [asdict(r) for r in self._records.values()]

    def elapsed_seconds(self) -> float:
        return round(time.perf_counter() - self.started_at, 2)
