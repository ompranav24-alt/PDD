"""CLI runner orchestrating Pytest Appium execution, worker merging, reporting, and pass/fail gates."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

from automation.config.settings import REPO_ROOT, get_config
from automation.data.test_catalog import export_catalog_json
from automation.reports.excel_reporter import generate_excel_reports
from automation.reports.html_reporter import generate_html_reports
from automation.reports.markdown_reporter import generate_markdown_summary
from automation.utils.history_util import append_build_history


def merge_worker_results(json_dir: Path) -> Path:
    """Merge pytest-xdist worker JSON files into execution-results.json if present."""
    master = json_dir / "execution-results.json"
    worker_files = sorted(json_dir.glob("worker-*-results.json"))
    if not worker_files:
        if not master.exists():
            raise FileNotFoundError(f"No execution results JSON found in {json_dir}")
        return master

    merged_records: list[dict[str, Any]] = []
    base_meta: dict[str, Any] = {}
    max_duration = 0.0
    for wf in worker_files:
        payload = json.loads(wf.read_text(encoding="utf-8"))
        if not base_meta:
            base_meta = dict(payload.get("metadata", {}))
        max_duration = max(max_duration, float(payload.get("metadata", {}).get("execution_duration_sec", 0.0)))
        merged_records.extend(payload.get("test_cases", []))

    total = len(merged_records)
    passed = sum(1 for r in merged_records if r.get("status") == "PASSED")
    failed = sum(1 for r in merged_records if r.get("status") == "FAILED")
    skipped = sum(1 for r in merged_records if r.get("status") == "SKIPPED")
    blocked = sum(1 for r in merged_records if r.get("status") == "BLOCKED")
    executed = total - skipped - blocked
    pass_pct = round((passed / executed * 100.0), 2) if executed > 0 else 0.0

    base_meta["execution_duration_sec"] = round(max_duration, 2)
    merged_payload = {
        "metadata": base_meta,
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
        "test_cases": merged_records,
    }
    master.write_text(json.dumps(merged_payload, indent=2), encoding="utf-8")
    return master


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run PCOSense Android Appium E2E suite and generate reports.")
    parser.add_argument("--workers", type=int, default=1, help="Parallel pytest-xdist workers (1 = sequential)")
    parser.add_argument("--reruns", type=int, default=1, help="Retries for transient flaky UI failures")
    parser.add_argument("--marker", default="", help="Optional pytest -m marker filter")
    parser.add_argument("--dry-run", action="store_true", help="Validate catalog & reporting pipeline without emulator")
    parser.add_argument("--skip-pytest", action="store_true", help="Regenerate reports from existing execution-results.json")
    parser.add_argument("--min-pass-pct", type=float, default=None, help="Minimum pass percentage gate (default 95.0)")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    export_catalog_json()

    env = os.environ.copy()
    if args.dry_run:
        env["E2E_DRY_RUN"] = "true"
    os.environ.update(env)

    cfg = get_config()
    cfg.results_dir.mkdir(parents=True, exist_ok=True)
    (cfg.results_dir / "Screenshots").mkdir(parents=True, exist_ok=True)
    (cfg.results_dir / "Logs").mkdir(parents=True, exist_ok=True)
    (cfg.results_dir / "JSON").mkdir(parents=True, exist_ok=True)

    pytest_exit = 0
    if not args.skip_pytest:
        cmd = [
            sys.executable,
            "-m",
            "pytest",
            "-c",
            str(REPO_ROOT / "automation" / "config" / "pytest.ini"),
            f"--rootdir={REPO_ROOT}",
            str(REPO_ROOT / "automation" / "tests"),
            f"--reruns={args.reruns}",
            "--reruns-delay=1",
        ]
        if args.workers > 1:
            cmd.extend(["-n", str(args.workers)])
        if args.marker:
            cmd.extend(["-m", args.marker])

        log_path = cfg.results_dir / "Logs" / "pytest-execution.log"
        proc = subprocess.run(cmd, cwd=str(REPO_ROOT), env=env, capture_output=True, text=True, check=False)
        log_path.write_text((proc.stdout or "") + "\n" + (proc.stderr or ""), encoding="utf-8")
        print(proc.stdout)
        if proc.stderr:
            print(proc.stderr, file=sys.stderr)
        pytest_exit = proc.returncode

    json_path = merge_worker_results(cfg.results_dir / "JSON")
    data = json.loads(json_path.read_text(encoding="utf-8"))
    meta = data["metadata"]
    summary = data["summary"]

    history_entry = {
        "build_number": meta["build_number"],
        "execution_date_utc": meta["execution_date_utc"],
        "git_commit": meta["git_commit"],
        "git_branch": meta["git_branch"],
        "total_test_cases": summary["total_test_cases"],
        "executed": summary["executed"],
        "passed": summary["passed"],
        "failed": summary["failed"],
        "skipped": summary["skipped"],
        "pass_percentage": summary["pass_percentage"],
        "execution_duration_sec": meta["execution_duration_sec"],
    }
    history = append_build_history(cfg.history_dir / "history.json", history_entry)

    generate_excel_reports(data, cfg.results_dir / "Excel")
    generate_html_reports(data, cfg.results_dir / "HTML", history, screenshots_rel_prefix="../Screenshots")
    summary_md = generate_markdown_summary(data, cfg.results_dir / "Summary" / "summary.md")

    print("\n" + summary_md.read_text(encoding="utf-8"))

    gate = args.min_pass_pct if args.min_pass_pct is not None else cfg.min_pass_percentage
    pass_pct = float(summary.get("pass_percentage", 0.0))
    if summary.get("total_test_cases", 0) == 0:
        print("GATE FAILED: Zero test cases recorded.", file=sys.stderr)
        return 1
    if pass_pct < gate:
        print(f"GATE FAILED: Pass percentage {pass_pct}% is below {gate}%.", file=sys.stderr)
        return 1
    if pytest_exit not in (0, 1):
        # Pytest exit codes >1 indicate internal/collection/usage error
        print(f"GATE FAILED: Pytest exited with error code {pytest_exit}.", file=sys.stderr)
        return pytest_exit
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
