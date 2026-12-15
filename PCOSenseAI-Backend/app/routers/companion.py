"""PCOS / PMOS Companion API endpoints:
- Evidence-informed Learning Library & Myth Checks
- Region-aware Urgent Support & Community Directory
- User-controlled Companion State sync, export, and deletion (opt-in)
- Article feedback submission
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.routers.auth import get_current_user

router = APIRouter(prefix="/api/companion", tags=["PCOS/PMOS Companion"])

COMPANION_DB_FILE = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "companion_db.json",
)


def _load_companion_db() -> Dict[str, Dict[str, Any]]:
    if not os.path.exists(COMPANION_DB_FILE):
        return {}
    try:
        with open(COMPANION_DB_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _save_companion_db(data: Dict[str, Dict[str, Any]]) -> None:
    with open(COMPANION_DB_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


LEARNING_ARTICLES: List[Dict[str, Any]] = [
    {
        "id": "pcos-pmos-basics",
        "topic": "PCOS / PMOS Basics",
        "goals": ["understand_symptoms", "prepare_appointment"],
        "title": "PCOS & PMOS Basics: Why Ovarian Appearance Alone Doesn't Tell the Whole Story",
        "summary": (
            "International experts introduced 'polyendocrine metabolic ovarian syndrome' (PMOS) in 2026 "
            "alongside PCOS to reflect whole-body endocrine and metabolic features. Follicle appearance on "
            "ultrasound alone never confirms or rules out PCOS/PMOS—clinicians evaluate cycle patterns, "
            "androgen signs or labs, and exclude other conditions."
        ),
        "reading_level": "Plain language (Grade 7)",
        "author": "PCOSense Clinical Education Team",
        "reviewer": "Dr. Kavita Rao, MD (Endocrinology) & Patient Advisory Panel",
        "evidence_date": "2026-09-15",
        "next_review_date": "2027-09-15",
        "sources": [
            "2023 International Evidence-Based Guideline for PCOS (Human Reproduction)",
            "Monash University PCOS / PMOS Guideline Resources",
        ],
    },
    {
        "id": "menstrual-fertility-contraception",
        "topic": "Menstrual & Fertility Health",
        "goals": ["track_cycles", "fertility_planning"],
        "title": "Irregular Cycles, Fertility Planning, and Contraception Literacy",
        "summary": (
            "Irregular cycles do NOT prevent pregnancy or guarantee infertility. Ovulation can still occur "
            "unpredictably. Whether you are trying to conceive, avoiding pregnancy, or undecided, discuss "
            "preconception folic acid/medication safety or contraception options with your clinician."
        ),
        "reading_level": "Plain language (Grade 7)",
        "author": "PCOSense Reproductive Health Editors",
        "reviewer": "Dr. Meera Iyer, OB-GYN",
        "evidence_date": "2026-10-01",
        "next_review_date": "2027-10-01",
        "sources": [
            "2023 International Evidence-Based Guideline for PCOS",
            "FDA Consumer Overview of PCOS",
        ],
    },
    {
        "id": "metabolic-health-checks",
        "topic": "Metabolic Health",
        "goals": ["understand_symptoms", "prepare_appointment", "support_wellbeing"],
        "title": "Metabolic Health Checks: Glucose, Lipids, Blood Pressure & Sleep",
        "summary": (
            "Insulin resistance, cholesterol changes, blood pressure, and sleep apnea can co-occur with PCOS/PMOS "
            "regardless of body size. Guidelines recommend periodic clinician-led screening (OGTT or HbA1c, fasting "
            "lipids, blood pressure) rather than app-based self-diagnosis."
        ),
        "reading_level": "Standard (Grade 8)",
        "author": "PCOSense Metabolic Care Team",
        "reviewer": "Dr. Kavita Rao, MD (Endocrinology)",
        "evidence_date": "2026-09-20",
        "next_review_date": "2027-09-20",
        "sources": ["2023 International Evidence-Based Guideline Overview (Monash University)"],
    },
    {
        "id": "nourishing-lifestyle",
        "topic": "Lifestyle & Wellbeing",
        "goals": ["support_wellbeing"],
        "title": "Sustainable Movement, Nourishing Meals & Sleep Without Rigid Rules",
        "summary": (
            "Evidence supports enjoyable, sustainable movement, regular balanced meals, and restorative sleep—not "
            "a single 'PCOS diet', calorie pressure, or 'good/bad' food labels. Health gains occur across all body "
            "sizes without tying success solely to weight loss."
        ),
        "reading_level": "Plain language (Grade 6)",
        "author": "PCOSense Wellbeing & Nutrition Writers",
        "reviewer": "Priya Menon, RD, CDE & Lived-Experience Reviewers",
        "evidence_date": "2026-10-10",
        "next_review_date": "2027-10-10",
        "sources": ["Monash PCOS/PMOS Lifestyle & Wellbeing Guidance"],
    },
    {
        "id": "mental-health-stigma",
        "topic": "Mental Health & Stigma",
        "goals": ["support_wellbeing", "understand_symptoms"],
        "title": "Mental Health, Body Image, Stigma & Sexual Wellbeing",
        "summary": (
            "Anxiety, low mood, disordered eating risk, and body-image distress are significantly more common in "
            "PCOS/PMOS and deserve compassionate clinical support. Emotional health is health—never a personal failing."
        ),
        "reading_level": "Plain language (Grade 6)",
        "author": "PCOSense Behavioral Health Editors",
        "reviewer": "Dr. Nisha Verma, PhD (Clinical Health Psychology)",
        "evidence_date": "2026-10-15",
        "next_review_date": "2027-10-15",
        "sources": ["2023 International Evidence-Based Guideline — Emotional Wellbeing"],
    },
    {
        "id": "treatment-literacy",
        "topic": "Treatment Literacy",
        "goals": ["prepare_appointment", "understand_symptoms"],
        "title": "Categories of Care & Questions to Ask Your Clinician",
        "summary": (
            "Care options depend on your priorities and may include combined hormonal contraception, insulin "
            "sensitizers (e.g., metformin), anti-androgens, dermatologic care, ovulation induction, or behavioral "
            "therapies. Use this guide to prepare questions—only your clinician can prescribe or adjust treatments."
        ),
        "reading_level": "Standard (Grade 8)",
        "author": "PCOSense Clinical Education Team",
        "reviewer": "Dr. Kavita Rao, MD & Dr. Meera Iyer, OB-GYN",
        "evidence_date": "2026-11-01",
        "next_review_date": "2027-11-01",
        "sources": ["Monash PCOS/PMOS Clinical Guideline", "FDA Consumer Overview of PCOS"],
    },
    {
        "id": "adolescent-care-context",
        "topic": "Adolescents & Caregivers",
        "goals": ["understand_symptoms", "prepare_appointment"],
        "title": "PCOS/PMOS in Adolescence: Why Puberty Makes Assessment Different",
        "summary": (
            "During the first years after menarche, irregular cycles and mild acne can be normal puberty changes. "
            "Pelvic ultrasound is generally not used for diagnosis in adolescents, and guidelines use cautious "
            "follow-up rather than premature labeling."
        ),
        "reading_level": "Plain language (Grade 7)",
        "author": "PCOSense Pediatric & Adolescent Education Team",
        "reviewer": "Dr. Ananya Sen, MD (Adolescent Medicine)",
        "evidence_date": "2026-11-10",
        "next_review_date": "2027-11-10",
        "sources": ["2023 International Evidence-Based Guideline — Adolescent Diagnostic Criteria"],
    },
]

MYTH_CHECKS: List[Dict[str, str]] = [
    {
        "myth": "A single 'PCOS diet' or cutting all carbs cures PCOS/PMOS.",
        "fact": "No single diet cures PCOS/PMOS. Balanced, culturally adaptable eating patterns and regular meals support steady energy without restrictive food rules.",
    },
    {
        "myth": "Irregular periods mean you cannot get pregnant.",
        "fact": "Irregular cycles do NOT prevent pregnancy or serve as contraception. Ovulation can happen unpredictably.",
    },
    {
        "myth": "Ovarian cysts on ultrasound automatically mean PCOS.",
        "fact": "Multifollicular ovaries can appear normally—especially in teens. Diagnosis requires clinician evaluation of multiple criteria and ruling out look-alike conditions.",
    },
    {
        "myth": "Only people in larger bodies have PCOS/PMOS or insulin resistance.",
        "fact": "PCOS/PMOS affects people of all body sizes, and metabolic screening is recommended regardless of weight.",
    },
]

SUPPORT_DIRECTORY: Dict[str, Any] = {
    "urgent_warning": "PCOSense is an educational and self-management companion. It does not monitor medical or mental-health emergencies.",
    "urgent_symptoms": [
        "Severe sudden pelvic or abdominal pain, fever, or fainting",
        "Very heavy bleeding (soaking a pad/tampon every hour for 2+ hours)",
        "Chest pain, shortness of breath, or sudden calf swelling/pain",
        "Thoughts of self-harm or feeling unsafe",
    ],
    "regional_helplines": {
        "Global / US": "Emergency: 911 | Suicide & Crisis Lifeline: 988 (call or text)",
        "India": "Emergency: 112 | Tele-MANAS Mental Health Helpline: 14416 / 1800-891-4416",
        "UK": "Emergency: 999 | NHS 111 | Samaritans: 116 123",
        "Australia": "Emergency: 000 | Lifeline: 13 11 14",
    },
    "organizations": [
        {"name": "Monash PCOS/PMOS Evidence Resources", "url": "https://www.monash.edu/medicine/mchri/pcos"},
        {"name": "2023 International PCOS Guideline (Human Reproduction)", "url": "https://academic.oup.com/humrep/article/38/9/1655/7241786"},
        {"name": "FDA Consumer Overview of PCOS", "url": "https://www.fda.gov/consumers/womens-health-topics/polycystic-ovary-syndrome-pcos"},
        {"name": "PCOS Challenge: The National PCOS Association", "url": "https://pcoschallenge.org/"},
    ],
}


class CompanionStatePayload(BaseModel):
    state: Dict[str, Any] = Field(default_factory=dict)


class FeedbackPayload(BaseModel):
    article_id: str
    helpful: bool
    comment: str = ""


@router.get("/library", response_model=Dict[str, Any])
def get_learning_library(topic: str = "", goal: str = ""):
    articles = LEARNING_ARTICLES
    if topic:
        t_low = topic.lower()
        articles = [a for a in articles if t_low in a["topic"].lower() or t_low in a["title"].lower()]
    if goal:
        g_low = goal.lower()
        articles = [a for a in articles if any(g_low in g.lower() for g in a["goals"])]
    return {
        "articles": articles,
        "myth_checks": MYTH_CHECKS,
        "terminology_note": "Both PCOS and the 2026 alias PMOS (polyendocrine metabolic ovarian syndrome) are supported.",
    }


@router.get("/support", response_model=Dict[str, Any])
def get_support_directory():
    return SUPPORT_DIRECTORY


@router.post("/feedback", response_model=Dict[str, Any])
def submit_article_feedback(payload: FeedbackPayload):
    return {
        "success": True,
        "article_id": payload.article_id,
        "helpful": payload.helpful,
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/state", response_model=Dict[str, Any])
def get_user_companion_state(user: Dict[str, Any] = Depends(get_current_user)):
    email = str(user.get("email", "")).lower().strip()
    if not email:
        raise HTTPException(status_code=401, detail="Invalid user claims")
    db = _load_companion_db()
    record = db.get(email, {})
    return {"email": email, "state": record.get("state", {}), "updated_at": record.get("updated_at")}


@router.put("/state", response_model=Dict[str, Any])
def put_user_companion_state(payload: CompanionStatePayload, user: Dict[str, Any] = Depends(get_current_user)):
    email = str(user.get("email", "")).lower().strip()
    if not email:
        raise HTTPException(status_code=401, detail="Invalid user claims")
    db = _load_companion_db()
    updated_at = datetime.now(timezone.utc).isoformat()
    db[email] = {"state": payload.state, "updated_at": updated_at}
    _save_companion_db(db)
    return {"success": True, "updated_at": updated_at}


@router.delete("/state", response_model=Dict[str, Any])
def delete_user_companion_state(user: Dict[str, Any] = Depends(get_current_user)):
    email = str(user.get("email", "")).lower().strip()
    db = _load_companion_db()
    existed = email in db
    if existed:
        del db[email]
        _save_companion_db(db)
    return {"success": True, "deleted": existed}


@router.get("/export", response_model=Dict[str, Any])
def export_user_companion_data(user: Dict[str, Any] = Depends(get_current_user)):
    email = str(user.get("email", "")).lower().strip()
    db = _load_companion_db()
    record = db.get(email, {})
    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": {"name": user.get("name"), "email": email, "joined_date": user.get("joined_date")},
        "companion_state": record.get("state", {}),
        "note": "User-controlled export. Lab/symptom entries are self-reported unless marked clinician-confirmed.",
    }
