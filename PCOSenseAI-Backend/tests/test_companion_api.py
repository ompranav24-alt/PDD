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


def test_multi_omics_analyze_and_vcf_upload(client: TestClient, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    headers = _auth_headers(client)

    analyze_resp = client.post(
        "/api/analyze",
        json={
            "patient_name": "Meera",
            "patient_age": 29,
            "cycle_day": 14,
            "cycle_phase": "Follicular",
            "lh": 13.8,
            "fsh": 5.0,
            "free_testosterone": 78.0,
            "fasting_insulin": 18.6,
            "fasting_glucose": 98.0,
            "vitamin_d": 22.0,
            "has_fshr_mut": True,
            "has_ins_mut": True,
            "shbg": 21.0,
            "total_testosterone": 68.0,
            "hba1c": 5.8,
            "triglycerides": 172.0,
            "hdl": 41.0,
            "dheas": 245.0,
            "snp_genotypes": {"INSR": "CT (Risk)", "DENND1A": "AG (Risk)"},
        },
        headers=headers,
    )
    assert analyze_resp.status_code == 200
    diag = analyze_resp.json()["diagnostics"]
    assert diag["shbg"] == 21.0
    assert diag["hba1c"] == 5.8
    assert diag["snp_genotypes"]["DENND1A"] == "AG (Risk)"

    vcf_txt = (
        b"##fileformat=VCFv4.2\n"
        b"#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tSAMPLE\n"
        b"19\t7150583\trs2059807\tC\tT\t.\tPASS\t.\tGT\t0/1\n"
        b"9\t126135629\trs2479106\tA\tG\t.\tPASS\t.\tGT\t0/1\n"
        b"SHBG: 24.5\nHbA1c: 5.7\n"
    )
    upload_resp = client.post("/api/upload", files={"file": ("panel.vcf", vcf_txt, "text/plain")}, headers=headers)
    assert upload_resp.status_code == 200
    u_diag = upload_resp.json()["diagnostics"]
    assert u_diag["shbg"] == 24.5
    assert u_diag["hba1c"] == 5.7
    assert "INSR" in (u_diag.get("snp_genotypes") or {})
    assert "DENND1A" in (u_diag.get("snp_genotypes") or {})


def test_ml_model_info_and_predict_endpoints(client: TestClient):
    headers = _auth_headers(client)

    info_resp = client.get("/api/ml/model-info", headers=headers)
    assert info_resp.status_code == 200
    info = info_resp.json()
    assert info["model_name"] == "PCOSense-LogReg-L2-v1"
    assert info["dataset_size"] == 420
    assert info["metrics"]["test_accuracy"] >= 0.9
    assert info["metrics"]["roc_auc"] >= 0.9
    assert len(info["feature_importances"]) == 12

    high_risk_payload = {
        "patient_name": "HighRisk",
        "patient_age": 27,
        "cycle_day": 45,
        "cycle_phase": "Follicular",
        "lh": 16.5,
        "fsh": 5.0,
        "free_testosterone": 85.0,
        "fasting_insulin": 22.0,
        "fasting_glucose": 102.0,
        "vitamin_d": 16.0,
        "has_fshr_mut": True,
        "has_ins_mut": True,
    }
    low_risk_payload = {
        "patient_name": "LowRisk",
        "patient_age": 29,
        "cycle_day": 14,
        "cycle_phase": "Follicular",
        "lh": 5.0,
        "fsh": 6.0,
        "free_testosterone": 25.0,
        "fasting_insulin": 6.0,
        "fasting_glucose": 82.0,
        "vitamin_d": 38.0,
        "has_fshr_mut": False,
        "has_ins_mut": False,
    }
    r_high = client.post("/api/ml/predict", json=high_risk_payload, headers=headers)
    r_low = client.post("/api/ml/predict", json=low_risk_payload, headers=headers)
    assert r_high.status_code == 200 and r_low.status_code == 200
    assert r_high.json()["ml_prediction"] == "PCOS Positive"
    assert r_low.json()["ml_prediction"] == "PCOS Negative"
    assert r_high.json()["ml_probability"] > r_low.json()["ml_probability"]

    analyze_resp = client.post("/api/analyze", json=high_risk_payload, headers=headers)
    assert analyze_resp.status_code == 200
    assert analyze_resp.json()["ml_insights"]["ml_prediction"] == "PCOS Positive"
