"""Baseline / Load Test runner for the PCOSense AI Backend.

Simulates concurrent virtual users sending continuous requests to the API
for a configured duration and reports RPS and response time statistics
(Min, Average, P50, P95, P99, Max).
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import random
import statistics
import sys
import time
from collections import defaultdict
from dataclasses import dataclass
from typing import Any

import httpx


ANALYZE_PAYLOADS: list[dict[str, Any]] = [
    {
        "patient_name": "Aanya Sharma",
        "patient_age": 26,
        "cycle_day": 8,
        "cycle_phase": "Follicular",
        "lh": 14.3,
        "fsh": 5.1,
        "free_testosterone": 82.0,
        "fasting_insulin": 16.5,
        "fasting_glucose": 95.0,
        "vitamin_d": 18.0,
        "has_fshr_mut": True,
        "has_ins_mut": True,
    },
    {
        "patient_name": "Meera Nair",
        "patient_age": 29,
        "cycle_day": 21,
        "cycle_phase": "Luteal",
        "lh": 8.4,
        "fsh": 6.2,
        "free_testosterone": 42.0,
        "fasting_insulin": 9.2,
        "fasting_glucose": 88.0,
        "vitamin_d": 34.0,
        "has_fshr_mut": False,
        "has_ins_mut": False,
    },
    {
        "patient_name": "Riya Patel",
        "patient_age": 24,
        "cycle_day": 38,
        "cycle_phase": "Follicular",
        "lh": 16.0,
        "fsh": 6.8,
        "free_testosterone": 64.0,
        "fasting_insulin": 19.0,
        "fasting_glucose": 102.0,
        "vitamin_d": 15.0,
        "has_fshr_mut": True,
        "has_ins_mut": False,
    },
]

CHAT_PAYLOADS: list[dict[str, Any]] = [
    {"history": [], "message": "What does my LH to FSH ratio mean?"},
    {"history": [], "message": "Should I consider inositol supplements?"},
    {"history": [], "message": "What foods should I eat for PCOS?"},
    {"history": [], "message": "Tell me about my Vitamin D level."},
]

WELLNESS_PHENOTYPES = ["Classic", "Hyperandrogenic", "Ovulatory", "Non-Hyperandrogenic"]
CYCLE_PHASES = ["Menstrual", "Follicular", "Ovulatory", "Luteal"]


@dataclass(frozen=True)
class RequestSpec:
    name: str
    method: str
    path: str
    weight: int


ENDPOINTS: list[RequestSpec] = [
    RequestSpec(name="GET /", method="GET", path="/", weight=1),
    RequestSpec(name="POST /api/analyze", method="POST", path="/api/analyze", weight=4),
    RequestSpec(name="GET /api/wellness/nutrition", method="GET", path="/api/wellness/nutrition", weight=2),
    RequestSpec(name="GET /api/wellness/activity", method="GET", path="/api/wellness/activity", weight=2),
    RequestSpec(name="GET /api/wellness/lifestyle", method="GET", path="/api/wellness/lifestyle", weight=1),
    RequestSpec(name="POST /api/chat", method="POST", path="/api/chat", weight=2),
]

WEIGHTED_ENDPOINTS: list[RequestSpec] = [
    spec for spec in ENDPOINTS for _ in range(spec.weight)
]


def percentile(sorted_values: list[float], p: float) -> float:
    """Return the p-th percentile (0-100) from a pre-sorted list."""
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return sorted_values[0]
    rank = (len(sorted_values) - 1) * (p / 100.0)
    low = int(rank)
    high = min(low + 1, len(sorted_values) - 1)
    frac = rank - low
    return sorted_values[low] * (1.0 - frac) + sorted_values[high] * frac


def build_request_kwargs(spec: RequestSpec, rng: random.Random) -> dict[str, Any]:
    if spec.path == "/api/analyze":
        return {"json": rng.choice(ANALYZE_PAYLOADS)}
    if spec.path == "/api/chat":
        return {"json": rng.choice(CHAT_PAYLOADS)}
    if spec.path == "/api/wellness/nutrition":
        return {"params": {"phenotype": rng.choice(WELLNESS_PHENOTYPES)}}
    if spec.path == "/api/wellness/activity":
        return {"params": {"cycle_phase": rng.choice(CYCLE_PHASES)}}
    return {}


async def virtual_user(
    user_id: int,
    client: httpx.AsyncClient,
    stop_at: float,
    think_time: float,
    latencies_by_endpoint: dict[str, list[float]],
    errors_by_endpoint: dict[str, int],
    error_samples: list[str],
) -> None:
    rng = random.Random(user_id + 1337)
    while time.perf_counter() < stop_at:
        spec = rng.choice(WEIGHTED_ENDPOINTS)
        kwargs = build_request_kwargs(spec, rng)
        t0 = time.perf_counter()
        try:
            resp = await client.request(spec.method, spec.path, **kwargs)
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies_by_endpoint[spec.name].append(elapsed_ms)
            if resp.status_code >= 400:
                errors_by_endpoint[spec.name] += 1
                if len(error_samples) < 10:
                    error_samples.append(f"{spec.name} -> HTTP {resp.status_code}")
        except Exception as exc:
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies_by_endpoint[spec.name].append(elapsed_ms)
            errors_by_endpoint[spec.name] += 1
            if len(error_samples) < 10:
                error_samples.append(f"{spec.name} -> {type(exc).__name__}: {exc}")

        if think_time > 0:
            await asyncio.sleep(think_time)


def summarize_latencies(values: list[float]) -> dict[str, float]:
    if not values:
        return {"min": 0.0, "avg": 0.0, "p50": 0.0, "p95": 0.0, "p99": 0.0, "max": 0.0}
    ordered = sorted(values)
    return {
        "min": round(ordered[0], 2),
        "avg": round(statistics.fmean(ordered), 2),
        "p50": round(percentile(ordered, 50), 2),
        "p95": round(percentile(ordered, 95), 2),
        "p99": round(percentile(ordered, 99), 2),
        "max": round(ordered[-1], 2),
    }


async def run_load_test(
    base_url: str,
    virtual_users: int,
    duration_seconds: float,
    think_time: float,
    timeout_seconds: float,
) -> dict[str, Any]:
    limits = httpx.Limits(
        max_connections=max(virtual_users * 2, 200),
        max_keepalive_connections=max(virtual_users, 100),
    )
    timeout = httpx.Timeout(timeout_seconds)

    latencies_by_endpoint: dict[str, list[float]] = defaultdict(list)
    errors_by_endpoint: dict[str, int] = defaultdict(int)
    error_samples: list[str] = []

    async with httpx.AsyncClient(base_url=base_url, limits=limits, timeout=timeout) as client:
        # Warmup / health probe + obtain Bearer JWT for protected API routes
        probe = await client.get("/")
        probe.raise_for_status()

        load_email = f"loadtest_{int(time.time())}@pcosense.app"
        load_pw = "LoadTestPass123!"
        await client.post("/api/auth/signup", json={"name": "Load Tester", "email": load_email, "password": load_pw})
        login_resp = await client.post("/api/auth/login", json={"email": load_email, "password": load_pw})
        login_resp.raise_for_status()
        token = login_resp.json()["token"]
        client.headers.update({"Authorization": f"Bearer {token}"})

        start_time = time.perf_counter()
        stop_at = start_time + duration_seconds
        tasks = [
            asyncio.create_task(
                virtual_user(
                    user_id=i,
                    client=client,
                    stop_at=stop_at,
                    think_time=think_time,
                    latencies_by_endpoint=latencies_by_endpoint,
                    errors_by_endpoint=errors_by_endpoint,
                    error_samples=error_samples,
                )
            )
            for i in range(virtual_users)
        ]
        await asyncio.gather(*tasks)
        actual_duration = time.perf_counter() - start_time

    all_latencies = [lat for lats in latencies_by_endpoint.values() for lat in lats]
    total_requests = len(all_latencies)
    total_errors = sum(errors_by_endpoint.values())
    successful_requests = total_requests - total_errors
    rps = total_requests / actual_duration if actual_duration > 0 else 0.0
    error_rate_pct = (total_errors / total_requests * 100.0) if total_requests > 0 else 0.0

    endpoints_report: dict[str, Any] = {}
    for spec in ENDPOINTS:
        lats = latencies_by_endpoint.get(spec.name, [])
        errs = errors_by_endpoint.get(spec.name, 0)
        stats = summarize_latencies(lats)
        endpoints_report[spec.name] = {
            "requests": len(lats),
            "errors": errs,
            "rps": round(len(lats) / actual_duration, 2) if actual_duration > 0 else 0.0,
            "latency_ms": stats,
        }

    return {
        "target_url": base_url,
        "virtual_users": virtual_users,
        "configured_duration_seconds": duration_seconds,
        "actual_duration_seconds": round(actual_duration, 2),
        "total_requests": total_requests,
        "successful_requests": successful_requests,
        "failed_requests": total_errors,
        "error_rate_pct": round(error_rate_pct, 4),
        "rps": round(rps, 2),
        "latency_ms": summarize_latencies(all_latencies),
        "endpoints": endpoints_report,
        "error_samples": error_samples,
    }


def format_markdown_report(report: dict[str, Any]) -> str:
    lat = report["latency_ms"]
    lines = [
        "## Baseline Load Test Results",
        "",
        f"- **Target:** `{report['target_url']}`",
        f"- **Virtual Users:** {report['virtual_users']}",
        f"- **Duration:** {report['actual_duration_seconds']}s",
        f"- **Total Requests:** {report['total_requests']:,}",
        f"- **Successful / Failed:** {report['successful_requests']:,} / {report['failed_requests']:,} ({report['error_rate_pct']}% error rate)",
        f"- **Throughput:** **{report['rps']} req/sec (RPS)**",
        "",
        "### Response Time (ms)",
        "",
        "| Min | Average | Median (p50) | p95 | p99 | Max |",
        "| ---: | ---: | ---: | ---: | ---: | ---: |",
        f"| {lat['min']} ms | {lat['avg']} ms | {lat['p50']} ms | {lat['p95']} ms | {lat['p99']} ms | {lat['max']} ms |",
        "",
        "### Per-Endpoint Breakdown",
        "",
        "| Endpoint | Requests | Errors | RPS | Min (ms) | Avg (ms) | p95 (ms) | Max (ms) |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for name, info in report["endpoints"].items():
        elat = info["latency_ms"]
        lines.append(
            f"| `{name}` | {info['requests']:,} | {info['errors']} | {info['rps']} | "
            f"{elat['min']} | {elat['avg']} | {elat['p95']} | {elat['max']} |"
        )
    if report["error_samples"]:
        lines.extend(["", "### Sample Errors", ""])
        for sample in report["error_samples"]:
            lines.append(f"- `{sample}`")
    return "\n".join(lines)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run baseline load test against PCOSense AI Backend.")
    parser.add_argument("--url", default=os.getenv("TARGET_URL", "http://127.0.0.1:8000"), help="Base URL of target API")
    parser.add_argument("--users", type=int, default=int(os.getenv("VIRTUAL_USERS", "100")), help="Concurrent virtual users")
    parser.add_argument("--duration", type=float, default=float(os.getenv("DURATION_SECONDS", "60")), help="Test duration in seconds")
    parser.add_argument("--think-time", type=float, default=float(os.getenv("THINK_TIME_SECONDS", "0")), help="Pause per user between requests in seconds")
    parser.add_argument("--timeout", type=float, default=10.0, help="HTTP request timeout in seconds")
    parser.add_argument("--max-error-rate", type=float, default=1.0, help="Fail if error rate (%) exceeds this value")
    parser.add_argument("--max-avg-ms", type=float, default=2000.0, help="Fail if average response time (ms) exceeds this value")
    parser.add_argument("--json-out", default="", help="Optional path to save JSON report")
    parser.add_argument("--markdown-out", default="", help="Optional path to save Markdown report")
    parser.add_argument("--excel-out", default="", help="Optional path to save Excel (.xlsx) report")
    return parser.parse_args()


def export_excel_report(
    report: dict[str, Any],
    output_path: str,
    max_error_rate: float,
    max_avg_ms: float,
) -> None:
    """Write baseline load test metrics and per-endpoint breakdown to an Excel workbook."""
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="F8FAFC")
    pass_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    fail_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")

    def style_header(ws, headers: list[str]) -> None:
        ws.append(headers)
        for col_idx in range(1, len(headers) + 1):
            c = ws.cell(row=1, column=col_idx)
            c.fill = header_fill
            c.font = header_font
            c.alignment = Alignment(horizontal="center", vertical="center")
        ws.freeze_panes = "A2"

    def autosize(ws) -> None:
        for col in ws.columns:
            letter = get_column_letter(col[0].column)
            longest = max((len(str(c.value or "")) for c in col), default=12)
            ws.column_dimensions[letter].width = min(max(longest + 4, 14), 44)

    wb = Workbook()
    lat = report["latency_ms"]
    overall_pass = (
        report["total_requests"] > 0
        and report["error_rate_pct"] <= max_error_rate
        and lat["avg"] <= max_avg_ms
    )

    # Sheet 1: Baseline Summary
    ws1 = wb.active
    ws1.title = "Baseline Summary"
    style_header(ws1, ["Metric", "Value"])
    summary_rows = [
        ("Target URL", report["target_url"]),
        ("Virtual Users (Concurrency)", report["virtual_users"]),
        ("Configured Duration (s)", report["configured_duration_seconds"]),
        ("Actual Duration (s)", report["actual_duration_seconds"]),
        ("Total Requests", report["total_requests"]),
        ("Successful Requests", report["successful_requests"]),
        ("Failed Requests", report["failed_requests"]),
        ("Error Rate (%)", report["error_rate_pct"]),
        ("Throughput (Requests / Sec - RPS)", report["rps"]),
        ("Min Response Time (ms)", lat["min"]),
        ("Average Response Time (ms)", lat["avg"]),
        ("Median Response Time p50 (ms)", lat["p50"]),
        ("p95 Response Time (ms)", lat["p95"]),
        ("p99 Response Time (ms)", lat["p99"]),
        ("Max Response Time (ms)", lat["max"]),
        ("Overall SLA Status", "PASS" if overall_pass else "FAIL"),
    ]
    for metric, val in summary_rows:
        ws1.append([metric, val])
    ws1.cell(row=ws1.max_row, column=2).fill = pass_fill if overall_pass else fail_fill
    autosize(ws1)

    # Sheet 2: Endpoint Breakdown
    ws2 = wb.create_sheet("Endpoint Breakdown")
    style_header(
        ws2,
        ["Endpoint", "Requests", "Errors", "RPS", "Min (ms)", "Avg (ms)", "p50 (ms)", "p95 (ms)", "p99 (ms)", "Max (ms)"],
    )
    for ep_name, info in report["endpoints"].items():
        elat = info["latency_ms"]
        ws2.append([
            ep_name,
            info["requests"],
            info["errors"],
            info["rps"],
            elat["min"],
            elat["avg"],
            elat["p50"],
            elat["p95"],
            elat["p99"],
            elat["max"],
        ])
    autosize(ws2)

    # Sheet 3: SLA Thresholds
    ws3 = wb.create_sheet("SLA Thresholds")
    style_header(ws3, ["SLA Check", "Threshold", "Observed", "Status"])
    checks = [
        ("Total Requests > 0", "> 0", report["total_requests"], report["total_requests"] > 0),
        ("Error Rate (%)", f"<= {max_error_rate}%", f"{report['error_rate_pct']}%", report["error_rate_pct"] <= max_error_rate),
        ("Average Response Time (ms)", f"<= {max_avg_ms} ms", f"{lat['avg']} ms", lat["avg"] <= max_avg_ms),
    ]
    for name, thresh, obs, ok in checks:
        ws3.append([name, thresh, obs, "PASS" if ok else "FAIL"])
        ws3.cell(row=ws3.max_row, column=4).fill = pass_fill if ok else fail_fill
    autosize(ws3)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    wb.save(output_path)


def main() -> int:
    args = parse_args()
    print(
        f"Starting baseline load test: {args.users} virtual users for {args.duration}s against {args.url} ...",
        flush=True,
    )

    report = asyncio.run(
        run_load_test(
            base_url=args.url,
            virtual_users=args.users,
            duration_seconds=args.duration,
            think_time=args.think_time,
            timeout_seconds=args.timeout,
        )
    )

    markdown = format_markdown_report(report)
    print("\n" + markdown, flush=True)

    if args.json_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.json_out)), exist_ok=True)
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)

    if args.markdown_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.markdown_out)), exist_ok=True)
        with open(args.markdown_out, "w", encoding="utf-8") as f:
            f.write(markdown + "\n")

    if args.excel_out:
        export_excel_report(report, args.excel_out, args.max_error_rate, args.max_avg_ms)

    failed = False
    if report["total_requests"] == 0:
        print("FAIL: Zero requests completed.", file=sys.stderr)
        failed = True
    if report["error_rate_pct"] > args.max_error_rate:
        print(
            f"FAIL: Error rate {report['error_rate_pct']}% exceeded threshold {args.max_error_rate}%.",
            file=sys.stderr,
        )
        failed = True
    if report["latency_ms"]["avg"] > args.max_avg_ms:
        print(
            f"FAIL: Average latency {report['latency_ms']['avg']}ms exceeded threshold {args.max_avg_ms}ms.",
            file=sys.stderr,
        )
        failed = True

    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
