"""Verification tests for the PCOS/PMOS Companion API endpoints."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402
from app.routers import companion as companion_router  # noqa: E402


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(auth_router, "DB_FILE", str(tmp_path / "users.json"))
    monkeypatch.setattr(companion_router, "COMPANION_DB_FILE", str(tmp_path / "companion.json"))
    with TestClient(app) as c:
        yield c


def _auth_headers(client: TestClient) -> dict[str, str]:
    client.post("/api/auth/signup", json={"name": "Companion User", "email": "comp@pcosense.app", "password": "Password123!"})
    r = client.post("/api/auth/login", json={"email": "comp@pcosense.app", "password": "Password123!"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_learning_library_and_pmos_terminology(client: TestClient):
    r = client.get("/api/companion/library")
    assert r.status_code == 200
    body = r.json()
    assert "PMOS" in body["terminology_note"]
    assert len(body["articles"]) >= 7
    assert len(body["myth_checks"]) >= 4
    first = body["articles"][0]
    for field in ("author", "reviewer", "evidence_date", "reading_level", "next_review_date"):
        assert field in first and first[field]


def test_support_directory_and_feedback(client: TestClient):
    r = client.get("/api/companion/support")
    assert r.status_code == 200
    body = r.json()
    assert "regional_helplines" in body and len(body["urgent_symptoms"]) >= 3

    fb = client.post("/api/companion/feedback", json={"article_id": "pcos-pmos-basics", "helpful": True})
    assert fb.status_code == 200 and fb.json()["success"] is True


def test_companion_state_requires_auth_and_supports_export_delete(client: TestClient):
    assert client.get("/api/companion/state").status_code == 401
    headers = _auth_headers(client)

    put_resp = client.put(
        "/api/companion/state",
        json={"state": {"goals": ["track_cycles"], "fertilityGoal": "undecided"}},
        headers=headers,
    )
    assert put_resp.status_code == 200 and put_resp.json()["success"] is True

    get_resp = client.get("/api/companion/state", headers=headers)
    assert get_resp.status_code == 200 and get_resp.json()["state"]["fertilityGoal"] == "undecided"

    exp = client.get("/api/companion/export", headers=headers)
    assert exp.status_code == 200 and exp.json()["companion_state"]["fertilityGoal"] == "undecided"

    del_resp = client.delete("/api/companion/state", headers=headers)
    assert del_resp.status_code == 200 and del_resp.json()["deleted"] is True

    after_del = client.get("/api/companion/state", headers=headers)
    assert after_del.status_code == 200 and after_del.json()["state"] == {}


def test_upload_offline_fallback_parses_real_lab_file(client: TestClient, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    headers = _auth_headers(client)
    lab_txt = b"Patient Name: Aanya\nAge: 26\nLH: 14.3\nFSH: 5.1\nFree Testosterone: 82.0\nFasting Insulin: 16.5\nFasting Glucose: 95\nVitamin D: 18\n"
    r = client.post("/api/upload", files={"file": ("lab_report.txt", lab_txt, "text/plain")}, headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert "Phenotype A" in body["phenotype"]
    assert body["diagnostics"]["lh"] == 14.3


def test_upload_different_binary_files_produce_different_results(client: TestClient, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    headers = _auth_headers(client)
    r1 = client.post("/api/upload", files={"file": ("scan_one.png", b"\x89PNG\r\n\x1a\n" + b"A" * 200, "image/png")}, headers=headers)
    r2 = client.post("/api/upload", files={"file": ("scan_two.png", b"\x89PNG\r\n\x1a\n" + b"B" * 250, "image/png")}, headers=headers)
    assert r1.status_code == 200 and r2.status_code == 200
    b1, b2 = r1.json(), r2.json()
    assert (b1["riskScore"], b1["diagnostics"], b1["phenotype"]) != (b2["riskScore"], b2["diagnostics"], b2["phenotype"])
