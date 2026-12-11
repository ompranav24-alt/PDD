"""Pytest fixtures and reporting session lifecycle hooks."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Generator

import pytest

from automation.config.settings import get_config
from automation.drivers.appium_driver import create_driver
from automation.listeners.result_tracker import ResultTracker
from automation.logs.logger import capture_adb_logcat, get_logger
from automation.tests.executor import ActionExecutor

logger = get_logger("conftest")


def _worker_index(request: pytest.FixtureRequest) -> int:
    worker_input = getattr(request.config, "workerinput", None)
    if worker_input and "workerid" in worker_input:
        wid = str(worker_input["workerid"]).replace("gw", "")
        if wid.isdigit():
            return int(wid)
    return 0


@pytest.fixture(scope="session")
def framework_cfg():
    return get_config()


@pytest.fixture(scope="session")
def result_tracker(framework_cfg) -> Generator[ResultTracker, None, None]:
    tracker = ResultTracker(results_dir=framework_cfg.results_dir, udid=framework_cfg.udid)
    yield tracker

    # Persist raw JSON worker/session output when session completes
    json_dir = framework_cfg.results_dir / "JSON"
    json_dir.mkdir(parents=True, exist_ok=True)
    worker_id = os.getenv("PYTEST_XDIST_WORKER", "master")
    out_file = json_dir / (
        "execution-results.json" if worker_id == "master" else f"worker-{worker_id}-results.json"
    )
    records = tracker.all_records()
    total = len(records)
    passed = sum(1 for r in records if r["status"] == "PASSED")
    failed = sum(1 for r in records if r["status"] == "FAILED")
    skipped = sum(1 for r in records if r["status"] == "SKIPPED")
    blocked = sum(1 for r in records if r["status"] == "BLOCKED")
    executed = total - skipped - blocked
    pass_pct = round((passed / executed * 100.0), 2) if executed > 0 else 0.0

    payload = {
        "metadata": {
            "build_number": framework_cfg.build_number,
            "execution_date_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "git_commit": framework_cfg.git_commit,
            "git_branch": framework_cfg.git_branch,
            "github_repo": framework_cfg.github_repo,
            "app_package": framework_cfg.app_package,
            "app_version": framework_cfg.app_version,
            "device_name": framework_cfg.device_name,
            "android_version": framework_cfg.platform_version,
            "dry_run": framework_cfg.dry_run,
            "execution_duration_sec": tracker.elapsed_seconds(),
        },
        "summary": {
            "total_test_cases": total,
            "executed": executed,
            "passed": passed,
            "failed": failed,
            "skipped": skipped,
            "blocked": blocked,
            "pass_percentage": pass_pct,
            "fail_percentage": round(100.0 - pass_pct, 2) if executed > 0 else 0.0,
        },
        "test_cases": records,
    }
    out_file.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # Capture final full device logcat if running against real emulator/device
    if not framework_cfg.dry_run:
        capture_adb_logcat(framework_cfg.results_dir / "Logs" / "adb-logcat.log", udid=framework_cfg.udid)


@pytest.fixture(scope="session")
def appium_driver(framework_cfg, request: pytest.FixtureRequest) -> Generator[Any, None, None]:
    if framework_cfg.dry_run:
        yield None
        return
    driver = create_driver(framework_cfg, worker_index=_worker_index(request))
    yield driver
    try:
        driver.quit()
    except Exception:
        pass


@pytest.fixture(scope="session")
def action_executor(appium_driver, framework_cfg) -> ActionExecutor | None:
    if framework_cfg.dry_run:
        return None
    return ActionExecutor(appium_driver, timeout=framework_cfg.explicit_wait_sec)
