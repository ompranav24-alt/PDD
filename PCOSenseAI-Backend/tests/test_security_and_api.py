"""Non-destructive functional API & security verification tests for PCOSenseAI-Backend."""

from __future__ import annotations

import base64
import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402


@pytest.fixture()
def isolated_client(tmp_path, monkeypatch):
    """Use an isolated temporary users_db.json so repository state is never modified."""
    temp_db = tmp_path / "users_db.json"
    monkeypatch.setattr(auth_router, "DB_FILE", str(temp_db))
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with TestClient(app) as client:
        yield client


@pytest.fixture()
def auth_headers(isolated_client):
    isolated_client.post(
        "/api/auth/signup",
        json={"name": "Audit User", "email": "audit.user@example.com", "password": "Password123!"},
    )
    login = isolated_client.post(
        "/api/auth/login",
        json={"email": "audit.user@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200
    token = login.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_root_endpoint(isolated_client):
    resp = isolated_client.get("/")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "online"
    assert body["documentation"] == "/docs"


def test_signup_and_login_flow(isolated_client):
    signup = isolated_client.post(
        "/api/auth/signup",
        json={"name": "Audit User", "email": "audit@example.com", "password": "Password123!"},
    )
    assert signup.status_code == 200
    assert signup.json()["success"] is True

    dup = isolated_client.post(
        "/api/auth/signup",
        json={"name": "Audit User", "email": "audit@example.com", "password": "Password123!"},
    )
    assert dup.status_code == 400

    login = isolated_client.post(
        "/api/auth/login",
        json={"email": "audit@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200
    data = login.json()
    assert data["success"] is True
    assert "token" in data
    parts = data["token"].split(".")
    assert len(parts) == 3
    padded = parts[1] + "=" * ((4 - len(parts[1]) % 4) % 4)
    claims = json.loads(base64.urlsafe_b64decode(padded))
    assert claims["email"] == "audit@example.com"
    assert "exp" in claims and "iat" in claims


def test_login_invalid_credentials_returns_401(isolated_client):
    resp = isolated_client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "wrong"},
    )
    assert resp.status_code == 401


def test_protected_endpoints_reject_unauthenticated_requests(isolated_client):
    assert isolated_client.post("/api/analyze", json={}).status_code == 401
    assert isolated_client.post("/api/chat", json={"history": [], "message": "hi"}).status_code == 401
    assert isolated_client.get("/api/wellness/nutrition").status_code == 401
    assert isolated_client.get("/api/wellness/activity").status_code == 401
    assert isolated_client.get("/api/wellness/lifestyle").status_code == 401


def test_analyze_valid_payload(isolated_client, auth_headers):
    payload = {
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
        "has_ins_mut": False,
    }
    resp = isolated_client.post("/api/analyze", json=payload, headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert 5 <= body["riskScore"] <= 95
    assert body["diagnostics"]["lh_fsh_ratio"] == round(14.3 / 5.1, 2)


def test_analyze_zero_fsh_triggers_400_division_guard(isolated_client, auth_headers):
    payload = {
        "patient_name": "Boundary Test",
        "patient_age": 25,
        "cycle_day": 5,
        "cycle_phase": "Follicular",
        "lh": 10.0,
        "fsh": 0.0,
        "free_testosterone": 40.0,
        "fasting_insulin": 10.0,
        "fasting_glucose": 90.0,
        "vitamin_d": 30.0,
        "has_fshr_mut": False,
        "has_ins_mut": False,
    }
    resp = isolated_client.post("/api/analyze", json=payload, headers=auth_headers)
    assert resp.status_code == 400


def test_analyze_missing_required_fields_returns_422(isolated_client, auth_headers):
    resp = isolated_client.post("/api/analyze", json={"patient_name": "Incomplete"}, headers=auth_headers)
    assert resp.status_code == 422


def test_wellness_endpoints_return_200(isolated_client, auth_headers):
    assert isolated_client.get("/api/wellness/nutrition?phenotype=Classic", headers=auth_headers).status_code == 200
    assert isolated_client.get("/api/wellness/activity?cycle_phase=Follicular", headers=auth_headers).status_code == 200
    assert isolated_client.get("/api/wellness/lifestyle", headers=auth_headers).status_code == 200


def test_chat_endpoint_offline_fallback_and_blank_guard(isolated_client, auth_headers):
    blank = isolated_client.post("/api/chat", json={"history": [], "message": "   "}, headers=auth_headers)
    assert blank.status_code == 400

    ok = isolated_client.post("/api/chat", json={"history": [], "message": "Explain my LH:FSH ratio"}, headers=auth_headers)
    assert ok.status_code == 200
    assert "LH:FSH" in ok.json()["content"]


def test_upload_without_gemini_key_returns_400(isolated_client, auth_headers):
    resp = isolated_client.post(
        "/api/upload",
        files={"file": ("sample.pdf", b"%PDF-1.4\n%test", "application/pdf")},
        headers=auth_headers,
    )
    assert resp.status_code == 400
