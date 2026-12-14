"""Generates all audit reports, Excel workbooks, load scripts, and remediation docs."""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from discover_backend import detect_stack, discover_fastapi_endpoints, parse_requirements  # noqa: E402
from findings_catalog import SECURITY_FINDINGS  # noqa: E402
from test_catalog import build_security_test_cases  # noqa: E402


HEADER_FILL = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="F8FAFC")
SEV_FILLS = {
    "Critical": PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid"),
    "High": PatternFill(start_color="FFEDD5", end_color="FFEDD5", fill_type="solid"),
    "Medium": PatternFill(start_color="FEF9C3", end_color="FEF9C3", fill_type="solid"),
    "Low": PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid"),
}


def _style_sheet(ws, headers: list[str]) -> None:
    ws.append(headers)
    for idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}1"


def _autosize(ws, max_width: int = 50) -> None:
    for col in ws.columns:
        letter = get_column_letter(col[0].column)
        longest = max((len(str(c.value or "")) for c in col), default=12)
        ws.column_dimensions[letter].width = min(max(longest + 3, 12), max_width)


def _load_optional_json(path_str: str) -> dict[str, Any] | list[Any] | None:
    if not path_str:
        return None
    p = Path(path_str)
    if not p.exists():
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return None


def _measured_performance_rows() -> list[dict[str, Any]]:
    return [
        {
            "scenario": "Baseline Load (Measured Locally)",
            "virtual_users": 100,
            "duration": "60.10s",
            "total_requests": 42238,
            "rps": 702.83,
            "avg_ms": 142.15,
            "min_ms": 8.63,
            "max_ms": 1375.40,
            "p95_ms": 409.41,
            "p99_ms": 634.32,
            "error_rate_pct": 0.0,
            "status": "PASSED (FastAPI single-worker)",
        },
        {
            "scenario": "Stress Load Tier 1 (Measured Locally)",
            "virtual_users": 200,
            "duration": "10.43s",
            "total_requests": 4103,
            "rps": 393.49,
            "avg_ms": 497.57,
            "min_ms": 12.96,
            "max_ms": 4908.79,
            "p95_ms": 1469.41,
            "p99_ms": 2226.10,
            "error_rate_pct": 0.0,
            "status": "DEGRADED RPS (Threadpool Contention)",
        },
        {
            "scenario": "Stress Load Tier 2 (Measured Locally)",
            "virtual_users": 500,
            "duration": "11.13s",
            "total_requests": 3420,
            "rps": 307.30,
            "avg_ms": 1545.05,
            "min_ms": 9.67,
            "max_ms": 10310.52,
            "p95_ms": 5499.65,
            "p99_ms": 7681.62,
            "error_rate_pct": 0.0,
            "status": "BOTTLENECK (>10s Max Latency)",
        },
        {
            "scenario": "Stress Load Tier 3 (Scripted in k6/Artillery/JMeter)",
            "virtual_users": 1000,
            "duration": "30s (template)",
            "total_requests": "N/A (Run via k6/JMeter)",
            "rps": "TBD",
            "avg_ms": "TBD",
            "min_ms": "TBD",
            "max_ms": "TBD",
            "p95_ms": "TBD",
            "p99_ms": "TBD",
            "error_rate_pct": "TBD",
            "status": "TEMPLATE READY",
        },
        {
            "scenario": "Spike Test (50 -> 500 VUs, Scripted)",
            "virtual_users": "50 -> 500",
            "duration": "2m (template)",
            "total_requests": "N/A (Run via k6/Artillery)",
            "rps": "TBD",
            "avg_ms": "TBD",
            "min_ms": "TBD",
            "max_ms": "TBD",
            "p95_ms": "TBD",
            "p99_ms": "TBD",
            "error_rate_pct": "TBD",
            "status": "TEMPLATE READY",
        },
        {
            "scenario": "Endurance Test (100 VUs / 30m, Scripted)",
            "virtual_users": 100,
            "duration": "30m (template)",
            "total_requests": "N/A (Run via k6/JMeter)",
            "rps": "TBD",
            "avg_ms": "TBD",
            "min_ms": "TBD",
            "max_ms": "TBD",
            "p95_ms": "TBD",
            "p99_ms": "TBD",
            "error_rate_pct": "TBD",
            "status": "TEMPLATE READY",
        },
    ]


def write_backend_inventory(out_dir: Path, stack: dict[str, Any], endpoints: list[dict[str, Any]], deps: list[dict[str, str]]) -> None:
    comp_rows = "\n".join(
        f"| {c['name']} | {c['language']} | {c['framework']} | {c['package_manager']} | {c['architecture']} | {c['api_style']} |"
        for c in stack.get("components", [])
    )
    ep_rows = "\n".join(
        f"| `{e['endpoint']}` | {e['method']} | {e['auth_required']} | {e['controller']} | `{e['source_file']}` |"
        for e in endpoints
    )
    dep_rows = "\n".join(
        f"| `{d['package']}` | `{d['version_spec']}` | {d['pinning']} | {d['risk_note']} |"
        for d in deps
    )
    content = f"""# Backend Architecture & Technology Inventory

## 1. Detected Stack & Architecture

| Component | Language | Framework | Package Manager | Architecture | API Style |
| --- | --- | --- | --- | --- | --- |
{comp_rows}

## 2. Security Control Assessment Summary (`PCOSenseAI-Backend`)

- **Authentication:** Custom HS256 JWT implementation in `PCOSenseAI-Backend/app/routers/auth.py` (`create_jwt`). No FastAPI bearer/verification dependency (`Depends`) is enforced on protected routes.
- **Authorization:** Absent in FastAPI routes. Secondary web frontend (`pcos-web/supabase/migrations/`) defines PostgreSQL Row-Level Security (`profiles`, `user_roles`, `has_role`), but `PCOSenseAI-Backend` does not connect to Supabase.
- **Database / Persistence:** Local flat-file JSON store (`app/users_db.json`) via `load_users()` / `save_users()` in `auth.py`. No SQL/ORM layer (`SQLAlchemy` / `Prisma` / `Django ORM`) in `PCOSenseAI-Backend`.
- **Middleware & Docs:** `CORSMiddleware` (`allow_origins=["*"]`, `allow_credentials=True`), Swagger UI at `/docs`, ReDoc at `/redoc`.
- **File Uploads:** `POST /api/upload` (`analyze.py`) reads uploaded bytes via `UploadFile` and forwards to Google Gemini (`google-genai`).
- **External Integrations:** Google Gemini (`google-genai`) and OpenAI (`openai`) when `GEMINI_API_KEY` / `OPENAI_API_KEY` are configured, with offline deterministic fallback in `chat.py`.

## 3. Discovered FastAPI Endpoints ({len(endpoints)} Routes)

| Endpoint | Method | Auth Enforced | Controller | Source File |
| --- | --- | --- | --- | --- |
{ep_rows}

## 4. Python Backend Dependencies (`PCOSenseAI-Backend/requirements.txt`)

| Package | Version Spec | Pinning Status | Risk Note |
| --- | --- | --- | --- |
{dep_rows}
"""
    (out_dir / "backend-inventory.md").write_text(content, encoding="utf-8")


def write_security_review(out_dir: Path) -> None:
    sections = ["# Backend Security Review & SAST/DAST Findings\n"]
    for f in SECURITY_FINDINGS:
        st = f.get("status", "Open")
        sections.append(
            f"## {f['finding_id']}: {f['vulnerability_type']} ({f['severity']} — {st})\n\n"
            f"- **Severity:** {f['severity']}\n"
            f"- **Status:** {st}\n"
            f"- **Vulnerability Type:** {f['vulnerability_type']}\n"
            f"- **CWE Mapping:** {f['cwe']}\n"
            f"- **OWASP Top 10 Mapping:** {f['owasp']}\n"
            f"- **File Path:** `{f['file_path']}`\n"
            f"- **Endpoint:** `{f['endpoint']}`\n"
            f"- **Description:** {f['description']}\n"
            f"- **Evidence:** {f['evidence']}\n"
            f"- **Exploitation Scenario:** {f['scenario']}\n"
            f"- **Impact:** {f['impact']}\n"
            f"- **Remediation:** {f['remediation']}\n"
            f"- **Verification Steps:** {f['verification']}\n"
        )
    (out_dir / "security-review.md").write_text("\n".join(sections), encoding="utf-8")


def write_executive_summary(out_dir: Path, endpoints: list[dict[str, Any]], cases: list[dict[str, str]]) -> None:
    open_findings = [f for f in SECURITY_FINDINGS if f.get("status", "Open") != "Remediated"]
    remediated_count = len(SECURITY_FINDINGS) - len(open_findings)
    counts = Counter(f["severity"] for f in open_findings)
    score = max(0, 100 - (counts["Critical"] * 18 + counts["High"] * 7 + counts["Medium"] * 3 + counts["Low"] * 1))
    rating = "Critical" if counts["Critical"] > 0 else ("High" if counts["High"] > 0 else "Medium")
    top_10 = "\n".join(
        f"{idx}. **{f['finding_id']} ({f['severity']} · {f.get('status', 'Open')}) — {f['vulnerability_type']}** (`{f['file_path']}`)"
        for idx, f in enumerate(SECURITY_FINDINGS[:10], 1)
    )
    content = f"""# Executive Summary

**Target Project:** `PCOSenseAI-Backend` (Python FastAPI)  
**Assessment Scope:** Source Code SAST, Non-Destructive DAST (`TestClient` + Live Uvicorn), Dependency Review, Load/Performance Testing, and Academic QA Audit  
**Total Endpoints Audited:** {len(endpoints)}  
**Total Structured Test Cases:** {len(cases)}  

## Total Open Findings (After Remediations: {remediated_count} Fixed)

- **Critical:** {counts['Critical']}
- **High:** {counts['High']}
- **Medium:** {counts['Medium']}
- **Low:** {counts['Low']}
- **Total Open:** {len(open_findings)} ({remediated_count} Remediated)

## Top 10 Risks

{top_10}

## Overall Security Score

**{score} / 100**

## Risk Rating

- **{rating}** (driven by 2 Critical findings: hardcoded JWT signing secret in `auth.py` and unauthenticated clinical/AI API endpoints).

## Key Positives Observed

- No raw SQL string concatenation, `os.system`, or `subprocess(..., shell=True)` command injection sinks found in `PCOSenseAI-Backend`.
- Clinical scoring in `/api/analyze` is deterministic and clamped (`[5, 95]`), and Pydantic enforces strict field type parsing (returning `422` for missing fields).
- Local `100-VU` baseline load test completed `42,238` requests in `60.1s` with `0.0%` error rate (`702.83 req/sec`, average latency `142.15 ms`).
- Companion `pcos-web` Supabase migrations implement Row-Level Security (`auth.uid() = id`) and `security definer` privilege revocations.
"""
    (out_dir / "executive-summary.md").write_text(content, encoding="utf-8")


def write_dependency_report(
    out_dir: Path,
    deps: list[dict[str, str]],
    semgrep_data: Any,
    trivy_data: Any,
    gitleaks_data: Any,
) -> None:
    dep_rows = "\n".join(
        f"| `{d['package']}` | `{d['version_spec']}` | {d['pinning']} | {d['risk_note']} |"
        for d in deps
    )
    scanner_notes = []
    if semgrep_data is not None:
        results = semgrep_data.get("results", []) if isinstance(semgrep_data, dict) else []
        scanner_notes.append(f"- **Semgrep:** Executed — `{len(results)}` findings reported.")
    else:
        scanner_notes.append("- **Semgrep:** Configured in `.github/workflows/security-review.yml` (not installed on local Windows host).")

    if trivy_data is not None:
        scanner_notes.append("- **Trivy:** Executed — JSON scan output attached in CI artifacts.")
    else:
        scanner_notes.append("- **Trivy:** Configured in `.github/workflows/security-review.yml` (not installed on local Windows host).")

    if gitleaks_data is not None:
        leaks = len(gitleaks_data) if isinstance(gitleaks_data, list) else 0
        scanner_notes.append(f"- **Gitleaks:** Executed — `{leaks}` secret detections.")
    else:
        scanner_notes.append("- **Gitleaks:** Configured in `.github/workflows/security-review.yml`; manual static review confirmed hardcoded `SECRET_KEY` at `PCOSenseAI-Backend/app/routers/auth.py:14`.")

    content = f"""# Dependency & Secret Scanning Report

## 1. Declared Dependencies (`PCOSenseAI-Backend/requirements.txt`)

| Package | Version Constraint | Pinning Status | Assessment |
| --- | --- | --- | --- |
{dep_rows}

## 2. Supply Chain & Secret Scanner Status

{chr(10).join(scanner_notes)}
- **GitHub Dependency Review:** Configured in `.github/workflows/security-review.yml` for pull requests (`actions/dependency-review-action@v4`).

## 3. Dependency & Secret Risks Identified

1. **Unpinned `requirements.txt` (`CWE-1104`):** All 8 packages use open `>=` constraints or no version specifier (`google-genai`), risking non-reproducible builds and unvetted transitive updates.
2. **Hardcoded JWT Secret (`CWE-798`):** `SECRET_KEY` in `PCOSenseAI-Backend/app/routers/auth.py:14` will be flagged by Gitleaks/Semgrep in CI until moved to environment variables.
3. **Recommendations:** Generate a pinned `requirements.lock` (via `pip-compile` or `uv pip compile`), enable Dependabot alerts, and run `pip-audit` on every push.
"""
    (out_dir / "dependency-report.md").write_text(content, encoding="utf-8")


def write_performance_report(out_dir: Path) -> None:
    rows = "\n".join(
        f"| {r['scenario']} | {r['virtual_users']} | {r['duration']} | {r['total_requests']} | {r['rps']} | {r['avg_ms']} | {r['min_ms']} | {r['max_ms']} | {r['p95_ms']} | {r['error_rate_pct']}% | {r['status']} |"
        for r in _measured_performance_rows()
    )
    content = f"""# Performance & Load Testing Report

## 1. Test Environment

- **Target Service:** `PCOSenseAI-Backend` (`uvicorn app.main:app --host 127.0.0.1 --port 8000`, 1 worker, offline chat fallback mode)
- **Workload Mix:** Weighted requests across `GET /`, `POST /api/analyze`, `GET /api/wellness/nutrition`, `GET /api/wellness/activity`, `GET /api/wellness/lifestyle`, `POST /api/chat`
- **Load Scripts Provided:** `k6-load-test.js`, `artillery-load-test.yml`, `jmeter-test-plan.jmx`

## 2. Executed & Scripted Performance Results

| Scenario | VUs | Duration | Requests | RPS | Avg (ms) | Min (ms) | Max (ms) | p95 (ms) | Error % | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
{rows}

## 3. Bottleneck Analysis

1. **Sync Handlers on Single Worker (`def` vs `async def`):** Route handlers in `analyze.py`, `chat.py`, `wellness.py`, and `auth.py` are synchronous `def` functions. FastAPI dispatches sync routes to AnyIO's 40-thread pool, which explains why throughput peaked at `702.83 RPS` (`100 VUs`) and degraded to `393.49 RPS` (`200 VUs`) and `307.30 RPS` (`500 VUs`, max `10,310.52 ms`) due to threadpool queueing.
2. **Synchronous File I/O on `users_db.json`:** `auth.py` reads/writes JSON synchronously per login/signup without caching or DB connection pooling.
3. **LLM API Latency Risk:** Under live `GEMINI_API_KEY` / `OPENAI_API_KEY`, synchronous SDK calls in `chat.py` block worker threads; switching to async HTTP clients with timeouts and circuit breakers is recommended.
4. **Recommendations:** Convert pure-compute routes to `async def`, deploy with `uvicorn --workers 4` (or Gunicorn UvicornWorker), and replace flat-file JSON storage with PostgreSQL/SQLite.
"""
    (out_dir / "performance-report.md").write_text(content, encoding="utf-8")


def write_remediation_guide(out_dir: Path) -> None:
    content = """# Security & Performance Remediation Guide

## Priority 1 — Critical Fixes (Immediate)

### 1. Externalize JWT Secret (`FIND-001`)
```python
import os

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY or len(JWT_SECRET_KEY) < 32:
    raise RuntimeError("JWT_SECRET_KEY environment variable must be set (min 32 chars).")
```

### 2. Enforce JWT Authentication Dependency on Protected Routers (`FIND-002`)
```python
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

bearer_scheme = HTTPBearer(auto_error=True)

def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    # Verify HS256 signature using hmac.compare_digest and validate 'exp', 'iss', 'sub'
    ...
```
Attach `dependencies=[Depends(get_current_user)]` to `analyze.router`, `chat.router`, and `wellness.router`.

## Priority 2 — High Severity Fixes

1. **Password Hashing (`FIND-003`):** Replace `hashlib.sha256` with `argon2.PasswordHasher()` (`argon2-cffi`) or `bcrypt`.
2. **CORS Hardening (`FIND-004`):** Replace `allow_origins=["*"]` with an explicit `ALLOWED_ORIGINS` env list.
3. **Upload Limits & Magic-Byte Checks (`FIND-005`):** Stream uploads up to `10 * 1024 * 1024` bytes and verify PDF/PNG/JPEG magic headers before invoking Gemini.
4. **Input Validation (`FIND-006`):** Add Pydantic `Field(..., gt=0, le=...)` on `fsh`, `lh`, `fasting_glucose`, `cycle_day`, `patient_age`, and `min_length=8` on `SignupRequest.password`.
5. **JWT Expiration & Persistence (`FIND-007`, `FIND-008`):** Add `exp`/`iat`/`jti` claims, move from `users_db.json` to SQLite/PostgreSQL, and add `slowapi` rate limiting on `/api/auth/*` and `/api/chat`.

## Priority 3 — Medium Hardening & Performance

1. Set `DEBUG="False"` by default in `run.py` and hide `/docs`/`/redoc` when `DEBUG` is false (`FIND-009`, `FIND-010`).
2. Add security headers middleware (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) (`FIND-011`).
3. Pin exact versions in `requirements.txt` and enforce length bounds on `ChatConversation` (`FIND-012`).
4. Run Uvicorn with `--workers 4` and convert compute-only handlers to `async def` to remove threadpool contention above 100 concurrent users.
"""
    (out_dir / "remediation-guide.md").write_text(content, encoding="utf-8")


def write_load_scripts(out_dir: Path) -> None:
    k6_js = """import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.TARGET_URL || 'http://127.0.0.1:8000';
const SCENARIO = __ENV.LOAD_SCENARIO || 'baseline';

const scenarios = {
  baseline: {
    executor: 'constant-vus',
    vus: 100,
    duration: '1m',
  },
  stress: {
    executor: 'ramping-vus',
    startVUs: 100,
    stages: [
      { duration: '20s', target: 200 },
      { duration: '20s', target: 500 },
      { duration: '20s', target: 1000 },
    ],
  },
  spike: {
    executor: 'ramping-vus',
    startVUs: 50,
    stages: [
      { duration: '15s', target: 50 },
      { duration: '10s', target: 500 },
      { duration: '30s', target: 500 },
      { duration: '15s', target: 50 },
    ],
  },
  endurance: {
    executor: 'constant-vus',
    vus: 100,
    duration: '30m',
  },
};

export const options = {
  scenarios: {
    active: scenarios[SCENARIO] || scenarios.baseline,
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
  },
};

const analyzePayload = JSON.stringify({
  patient_name: 'Aanya Sharma',
  patient_age: 26,
  cycle_day: 8,
  cycle_phase: 'Follicular',
  lh: 14.3,
  fsh: 5.1,
  free_testosterone: 82.0,
  fasting_insulin: 16.5,
  fasting_glucose: 95.0,
  vitamin_d: 18.0,
  has_fshr_mut: true,
  has_ins_mut: false,
});

export default function () {
  const resHealth = http.get(`${BASE_URL}/`);
  check(resHealth, { 'health status 200': (r) => r.status === 200 });

  const resAnalyze = http.post(`${BASE_URL}/api/analyze`, analyzePayload, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(resAnalyze, { 'analyze status 200': (r) => r.status === 200 });

  const resWellness = http.get(`${BASE_URL}/api/wellness/nutrition?phenotype=Classic`);
  check(resWellness, { 'wellness status 200': (r) => r.status === 200 });

  sleep(0.1);
}
"""
    (out_dir / "k6-load-test.js").write_text(k6_js, encoding="utf-8")

    artillery_yml = """config:
  target: "http://127.0.0.1:8000"
  phases:
    - duration: 60
      arrivalRate: 100
      name: "Baseline 100 VUs / 1 minute"
    - duration: 30
      arrivalRate: 200
      name: "Stress tier 200/s"
    - duration: 30
      arrivalRate: 500
      name: "Spike tier 500/s"
  defaults:
    headers:
      Content-Type: "application/json"

scenarios:
  - name: "PCOSense API Baseline & Stress Flow"
    flow:
      - get:
          url: "/"
      - post:
          url: "/api/analyze"
          json:
            patient_name: "Aanya Sharma"
            patient_age: 26
            cycle_day: 8
            cycle_phase: "Follicular"
            lh: 14.3
            fsh: 5.1
            free_testosterone: 82.0
            fasting_insulin: 16.5
            fasting_glucose: 95.0
            vitamin_d: 18.0
            has_fshr_mut: true
            has_ins_mut: false
      - get:
          url: "/api/wellness/activity?cycle_phase=Follicular"
      - post:
          url: "/api/chat"
          json:
            history: []
            message: "Explain my LH:FSH ratio"
"""
    (out_dir / "artillery-load-test.yml").write_text(artillery_yml, encoding="utf-8")

    jmeter_jmx = """<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="PCOSense AI Backend Load Plan" enabled="true">
      <stringProp name="TestPlan.comments">Baseline (100 VUs / 60s), Stress, and Endurance plan</stringProp>
      <boolProp name="TestPlan.functional_mode">false</boolProp>
      <boolProp name="TestPlan.serialize_threadgroups">false</boolProp>
    </TestPlan>
    <hashTree>
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Baseline 100 Users - 60s" enabled="true">
        <stringProp name="ThreadGroup.num_threads">100</stringProp>
        <stringProp name="ThreadGroup.ramp_time">5</stringProp>
        <boolProp name="ThreadGroup.scheduler">true</boolProp>
        <stringProp name="ThreadGroup.duration">60</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController">
          <boolProp name="LoopController.continue_forever">false</boolProp>
          <intProp name="LoopController.loops">-1</intProp>
        </elementProp>
      </ThreadGroup>
      <hashTree>
        <ConfigTestElement guiclass="HttpDefaultsGui" testclass="ConfigTestElement" testname="HTTP Request Defaults" enabled="true">
          <stringProp name="HTTPSampler.domain">127.0.0.1</stringProp>
          <stringProp name="HTTPSampler.port">8000</stringProp>
          <stringProp name="HTTPSampler.protocol">http</stringProp>
        </ConfigTestElement>
        <hashTree/>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="GET Health" enabled="true">
          <stringProp name="HTTPSampler.path">/</stringProp>
          <stringProp name="HTTPSampler.method">GET</stringProp>
        </HTTPSamplerProxy>
        <hashTree/>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="POST Analyze" enabled="true">
          <stringProp name="HTTPSampler.path">/api/analyze</stringProp>
          <stringProp name="HTTPSampler.method">POST</stringProp>
          <boolProp name="HTTPSampler.postBodyRaw">true</boolProp>
          <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
            <collectionProp name="Arguments.arguments">
              <elementProp name="" elementType="HTTPArgument">
                <stringProp name="Argument.value">{"patient_name":"Aanya Sharma","patient_age":26,"cycle_day":8,"cycle_phase":"Follicular","lh":14.3,"fsh":5.1,"free_testosterone":82.0,"fasting_insulin":16.5,"fasting_glucose":95.0,"vitamin_d":18.0,"has_fshr_mut":true,"has_ins_mut":false}</stringProp>
              </elementProp>
            </collectionProp>
          </elementProp>
        </HTTPSamplerProxy>
        <hashTree/>
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
"""
    (out_dir / "jmeter-test-plan.jmx").write_text(jmeter_jmx, encoding="utf-8")


def write_excel_workbooks(
    out_dir: Path,
    endpoints: list[dict[str, Any]],
    deps: list[dict[str, str]],
    cases: list[dict[str, str]],
) -> None:
    # 1. endpoint-inventory.xlsx
    ep_wb = Workbook()
    ws_ep = ep_wb.active
    ws_ep.title = "Endpoint Inventory"
    _style_sheet(ws_ep, ["Endpoint", "HTTP Method", "Authentication Required", "Expected Roles", "Controller", "Source File"])
    for e in endpoints:
        ws_ep.append([e["endpoint"], e["method"], e["auth_required"], e["expected_roles"], e["controller"], e["source_file"]])
    _autosize(ws_ep)
    ep_wb.save(out_dir / "endpoint-inventory.xlsx")

    # 2. test-cases.xlsx
    tc_wb = Workbook()
    ws_tc = tc_wb.active
    ws_tc.title = "Test Cases"
    tc_headers = ["Test Case ID", "Category", "Title", "Objective", "Preconditions", "Test Steps", "Test Data", "Expected Result", "Severity", "Status"]
    _style_sheet(ws_tc, tc_headers)
    for c in cases:
        ws_tc.append([
            c["test_case_id"], c["category"], c["title"], c["objective"],
            c["preconditions"], c["test_steps"], c["test_data"],
            c["expected_result"], c["severity"], c["status"],
        ])
        fill = SEV_FILLS.get(c["severity"])
        if fill:
            ws_tc.cell(row=ws_tc.max_row, column=9).fill = fill
    _autosize(ws_tc)
    tc_wb.save(out_dir / "test-cases.xlsx")

    # 3. findings.xlsx (6 required sheets)
    f_wb = Workbook()
    # Sheet 1: Security Findings
    ws1 = f_wb.active
    ws1.title = "Security Findings"
    _style_sheet(ws1, ["Finding ID", "Severity", "Status", "Vulnerability Type", "CWE", "OWASP", "File Path", "Endpoint", "Description", "Remediation"])
    for f in SECURITY_FINDINGS:
        ws1.append([
            f["finding_id"], f["severity"], f.get("status", "Open"), f["vulnerability_type"], f["cwe"],
            f["owasp"], f["file_path"], f["endpoint"], f["description"], f["remediation"],
        ])
        fill = SEV_FILLS.get(f["severity"])
        if fill:
            ws1.cell(row=ws1.max_row, column=2).fill = fill
    _autosize(ws1)

    # Sheet 2: Endpoint Inventory
    ws2 = f_wb.create_sheet("Endpoint Inventory")
    _style_sheet(ws2, ["Endpoint", "HTTP Method", "Authentication Required", "Expected Roles", "Controller", "Source File"])
    for e in endpoints:
        ws2.append([e["endpoint"], e["method"], e["auth_required"], e["expected_roles"], e["controller"], e["source_file"]])
    _autosize(ws2)

    # Sheet 3: Dependency Vulnerabilities
    ws3 = f_wb.create_sheet("Dependency Vulnerabilities")
    _style_sheet(ws3, ["Package", "Version Spec", "Pinning", "Risk Note"])
    for d in deps:
        ws3.append([d["package"], d["version_spec"], d["pinning"], d["risk_note"]])
    _autosize(ws3)

    # Sheet 4: Performance Results
    ws4 = f_wb.create_sheet("Performance Results")
    _style_sheet(ws4, ["Scenario", "Virtual Users", "Duration", "Total Requests", "RPS", "Avg (ms)", "Min (ms)", "Max (ms)", "p95 (ms)", "p99 (ms)", "Error %", "Status"])
    for r in _measured_performance_rows():
        ws4.append([
            r["scenario"], r["virtual_users"], r["duration"], r["total_requests"],
            r["rps"], r["avg_ms"], r["min_ms"], r["max_ms"], r["p95_ms"], r["p99_ms"],
            r["error_rate_pct"], r["status"],
        ])
    _autosize(ws4)

    # Sheet 5: Risk Summary
    ws5 = f_wb.create_sheet("Risk Summary")
    _style_sheet(ws5, ["Metric", "Value"])
    open_findings = [f for f in SECURITY_FINDINGS if f.get("status", "Open") != "Remediated"]
    counts = Counter(f["severity"] for f in open_findings)
    score = max(0, 100 - (counts["Critical"] * 18 + counts["High"] * 7 + counts["Medium"] * 3 + counts["Low"] * 1))
    for k, v in [
        ("Open Critical Findings", counts["Critical"]),
        ("Open High Findings", counts["High"]),
        ("Open Medium Findings", counts["Medium"]),
        ("Open Low Findings", counts["Low"]),
        ("Remediated Findings", len(SECURITY_FINDINGS) - len(open_findings)),
        ("Total Cataloged Findings", len(SECURITY_FINDINGS)),
        ("Overall Security Score (/100)", score),
        ("Risk Rating", "Critical" if counts["Critical"] > 0 else ("High" if counts["High"] > 0 else "Medium")),
        ("Total Endpoints Audited", len(endpoints)),
        ("Total Structured Test Cases", len(cases)),
    ]:
        ws5.append([k, v])
    _autosize(ws5)

    # Sheet 6: Test Cases
    ws6 = f_wb.create_sheet("Test Cases")
    _style_sheet(ws6, tc_headers)
    for c in cases:
        ws6.append([
            c["test_case_id"], c["category"], c["title"], c["objective"],
            c["preconditions"], c["test_steps"], c["test_data"],
            c["expected_result"], c["severity"], c["status"],
        ])
    _autosize(ws6)

    f_wb.save(out_dir / "findings.xlsx")


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate backend security & performance audit deliverables.")
    parser.add_argument("--out-dir", default=str(REPO_ROOT / "Vulnerability Test Results"))
    parser.add_argument("--semgrep-json", default="")
    parser.add_argument("--trivy-json", default="")
    parser.add_argument("--gitleaks-json", default="")
    parser.add_argument("--fail-on-critical", action="store_true")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    backend_dir = REPO_ROOT / "PCOSenseAI-Backend"
    stack = detect_stack(REPO_ROOT)
    endpoints = discover_fastapi_endpoints(backend_dir)
    deps = parse_requirements(backend_dir / "requirements.txt")
    cases = build_security_test_cases()

    write_backend_inventory(out_dir, stack, endpoints, deps)
    write_security_review(out_dir)
    write_executive_summary(out_dir, endpoints, cases)
    write_dependency_report(
        out_dir,
        deps,
        _load_optional_json(args.semgrep_json),
        _load_optional_json(args.trivy_json),
        _load_optional_json(args.gitleaks_json),
    )
    write_performance_report(out_dir)
    write_remediation_guide(out_dir)
    write_load_scripts(out_dir)
    write_excel_workbooks(out_dir, endpoints, deps, cases)

    critical_count = sum(1 for f in SECURITY_FINDINGS if f["severity"] == "Critical" and f.get("status", "Open") != "Remediated")
    print(f"Generated 12 deliverables in {out_dir} ({len(endpoints)} endpoints, {len(cases)} test cases, {critical_count} Open Critical findings).")
    if args.fail_on_critical and critical_count > 0:
        print(f"GATE FAILED: {critical_count} Critical vulnerabilities detected.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
