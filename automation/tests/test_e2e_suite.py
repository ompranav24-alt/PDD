"""Executable Pytest E2E suite driving all 500 data-driven Appium test cases."""

from __future__ import annotations

import time
from typing import Any

import pytest

from automation.data.test_catalog import build_test_catalog

ALL_CASES: list[dict[str, Any]] = build_test_catalog()


def _cases_for_modules(*modules: str) -> list[dict[str, Any]]:
    wanted = set(modules)
    return [c for c in ALL_CASES if c["module"] in wanted]


def _execute_case(
    case: dict[str, Any],
    framework_cfg,
    action_executor,
    appium_driver,
    result_tracker,
) -> None:
    t0 = time.perf_counter()
    if framework_cfg.dry_run:
        if case["action"] == "skip_unimplemented":
            reason = case.get("payload", {}).get("reason", "Feature not implemented")
            result_tracker.record(
                case,
                status="SKIPPED",
                actual_result=reason,
                duration_sec=time.perf_counter() - t0,
            )
            pytest.skip(reason)
        result_tracker.record(
            case,
            status="PASSED",
            actual_result=f"[DRY-RUN VALIDATED] {case['expected_result']}",
            duration_sec=time.perf_counter() - t0,
        )
        return

    try:
        actual = action_executor.execute(case)
        capture_checkpoint = case["module"] in {"Regression Suite", "Dashboard", "Report"} and case["test_id"].endswith("01")
        result_tracker.record(
            case,
            status="PASSED",
            actual_result=actual,
            duration_sec=time.perf_counter() - t0,
            driver=appium_driver,
            capture_artifacts=capture_checkpoint,
        )
    except pytest.skip.Exception as skip_exc:
        result_tracker.record(
            case,
            status="SKIPPED",
            actual_result=str(skip_exc),
            duration_sec=time.perf_counter() - t0,
        )
        raise
    except Exception as exc:
        result_tracker.record(
            case,
            status="FAILED",
            actual_result=f"Failed: {exc}",
            duration_sec=time.perf_counter() - t0,
            driver=appium_driver,
            failure_reason=f"{type(exc).__name__}: {exc}",
            exc=exc,
            capture_artifacts=True,
        )
        raise


@pytest.mark.auth
@pytest.mark.parametrize("case", _cases_for_modules("Registration", "Authentication", "Authorization"), ids=lambda c: c["test_id"])
def test_01_auth_and_registration(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.validation
@pytest.mark.parametrize("case", _cases_for_modules("Input Validation", "Error Handling", "Forms"), ids=lambda c: c["test_id"])
def test_02_validation_errors_and_forms(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.smoke
@pytest.mark.parametrize("case", _cases_for_modules("Navigation", "Dashboard", "File Upload"), ids=lambda c: c["test_id"])
def test_03_navigation_dashboard_and_upload(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.regression
@pytest.mark.parametrize("case", _cases_for_modules("CRUD Operations", "Profile Management", "Filters", "Search"), ids=lambda c: c["test_id"])
def test_04_crud_profile_filters_and_search(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.offline
@pytest.mark.parametrize("case", _cases_for_modules("Session Management", "Notifications", "Offline Handling"), ids=lambda c: c["test_id"])
def test_05_session_notifications_and_offline(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.accessibility
@pytest.mark.performance
@pytest.mark.parametrize("case", _cases_for_modules("Accessibility", "Responsive UI", "Performance Smoke Tests"), ids=lambda c: c["test_id"])
def test_06_accessibility_responsive_and_performance(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)


@pytest.mark.regression
@pytest.mark.parametrize("case", _cases_for_modules("Regression Suite"), ids=lambda c: c["test_id"])
def test_07_e2e_regression_suite(case, framework_cfg, action_executor, appium_driver, result_tracker):
    _execute_case(case, framework_cfg, action_executor, appium_driver, result_tracker)
