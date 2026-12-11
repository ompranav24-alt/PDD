# Backend Security, API, & Performance Audit Toolkit

## Overview

This directory contains the automated discovery, 520-case security/API test catalog, and deliverable generator for `PCOSenseAI-Backend`.

## Helper Scripts

- `security-audit/discover_backend.py`: Auto-detects backend technology stack, extracts all FastAPI endpoints via AST (`endpoint-inventory.xlsx`), and audits `requirements.txt`.
- `security-audit/findings_catalog.py`: Structured SAST/DAST/Configuration security findings mapped to CWE and OWASP Top 10 (2021).
- `security-audit/test_catalog.py`: Generates 520 structured test cases across Authentication, Authorization, Input Validation, Injection, Business Logic, Configuration, Cryptography/Secrets, Functional API, Performance, and DAST.
- `security-audit/generate_audit_reports.py`: Produces all 12 audit deliverables inside `Vulnerability Test Results/`.
- `PCOSenseAI-Backend/tests/test_security_and_api.py`: Non-destructive Pytest functional + detection-only DAST verification tests using an isolated temporary `users_db.json`.

## Running Locally

```bash
# 1. Run non-destructive API & security verification tests
python -m pytest PCOSenseAI-Backend/tests/test_security_and_api.py -v

# 2. Generate all 12 files in 'Vulnerability Test Results/'
python security-audit/generate_audit_reports.py

# 3. Optional: run k6, Artillery, or JMeter scripts against local uvicorn
k6 run "Vulnerability Test Results/k6-load-test.js"
```

## CI/CD Pipeline

[`.github/workflows/security-review.yml`](../.github/workflows/security-review.yml) runs on `push`, `pull_request`, and `workflow_dispatch` to detect the backend stack, execute Semgrep, Trivy, Gitleaks, Dependency Review / `pip-audit`, Pytest API tests, baseline load testing, generate reports, upload artifacts, publish the summary, and fail only when Critical vulnerabilities remain.
