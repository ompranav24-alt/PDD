"""Runtime ML inference module backed by the PCOSense trained clinical dataset."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Dict, List

ML_DIR = Path(__file__).resolve().parents[1] / "ml"
WEIGHTS_PATH = ML_DIR / "pcos_model_weights.json"

FEATURE_LABELS = {
    "patient_age": "Age (yrs)",
    "lh": "LH (mIU/mL)",
    "fsh": "FSH (mIU/mL)",
    "lh_fsh_ratio": "LH:FSH Ratio",
    "free_testosterone": "Free Testosterone (pg/mL)",
    "fasting_insulin": "Fasting Insulin (uIU/mL)",
    "fasting_glucose": "Fasting Glucose (mg/dL)",
    "homa_ir": "HOMA-IR",
    "vitamin_d": "Vitamin D (ng/mL)",
    "cycle_day": "Cycle Day",
    "has_fshr_mut": "FSHR Variant",
    "has_ins_mut": "INSR Variant",
}

_MODEL_CACHE: Dict[str, Any] | None = None


def _load_model() -> Dict[str, Any]:
    global _MODEL_CACHE
    if _MODEL_CACHE is not None:
        return _MODEL_CACHE
    if not WEIGHTS_PATH.exists():
        from ml.train_pcos_model import train_and_export

        _MODEL_CACHE = train_and_export()
        return _MODEL_CACHE
    _MODEL_CACHE = json.loads(WEIGHTS_PATH.read_text(encoding="utf-8"))
    return _MODEL_CACHE


def _sigmoid(z: float) -> float:
    z = max(-35.0, min(35.0, z))
    return 1.0 / (1.0 + math.exp(-z))


def get_ml_model_info() -> Dict[str, Any]:
    model = _load_model()
    features = model["features"]
    weights = model["weights"]
    importances = sorted(
        [
            {
                "feature": f,
                "label": FEATURE_LABELS.get(f, f),
                "weight": round(float(w), 4),
                "abs_importance": round(abs(float(w)), 4),
                "direction": "risk_increasing" if w >= 0 else "protective",
            }
            for f, w in zip(features, weights)
        ],
        key=lambda item: item["abs_importance"],
        reverse=True,
    )
    return {
        "model_name": model["model_name"],
        "dataset_file": model["dataset_file"],
        "dataset_size": model["dataset_size"],
        "positive_samples": model["positive_samples"],
        "negative_samples": model["negative_samples"],
        "metrics": model["metrics"],
        "feature_importances": importances,
    }


def predict_pcos_ml(
    *,
    patient_age: float,
    lh: float,
    fsh: float,
    free_testosterone: float,
    fasting_insulin: float,
    fasting_glucose: float,
    vitamin_d: float,
    cycle_day: float,
    has_fshr_mut: bool,
    has_ins_mut: bool,
) -> Dict[str, Any]:
    model = _load_model()
    lh_fsh_ratio = round(lh / max(0.5, fsh), 2)
    homa_ir = round((fasting_insulin * fasting_glucose) / 450.0, 2)

    raw_values = {
        "patient_age": float(patient_age),
        "lh": float(lh),
        "fsh": float(fsh),
        "lh_fsh_ratio": float(lh_fsh_ratio),
        "free_testosterone": float(free_testosterone),
        "fasting_insulin": float(fasting_insulin),
        "fasting_glucose": float(fasting_glucose),
        "homa_ir": float(homa_ir),
        "vitamin_d": float(vitamin_d),
        "cycle_day": float(cycle_day),
        "has_fshr_mut": 1.0 if has_fshr_mut else 0.0,
        "has_ins_mut": 1.0 if has_ins_mut else 0.0,
    }

    features: List[str] = model["features"]
    means: List[float] = model["scaler_mean"]
    stds: List[float] = model["scaler_std"]
    weights: List[float] = model["weights"]
    bias: float = float(model["bias"])

    logit = bias
    attributions: List[Dict[str, Any]] = []
    for name, mean, std, weight in zip(features, means, stds, weights):
        val = raw_values[name]
        z = (val - mean) / (std if std > 1e-12 else 1.0)
        contrib = weight * z
        logit += contrib
        attributions.append(
            {
                "feature": name,
                "label": FEATURE_LABELS.get(name, name),
                "value": round(val, 2),
                "z_score": round(z, 2),
                "contribution": round(contrib, 3),
                "direction": "increases_risk" if contrib > 0 else "reduces_risk",
            }
        )

    prob = _sigmoid(logit)
    prob_pct = round(prob * 100.0, 1)

    if prob >= 0.75 or prob <= 0.25:
        confidence_tier = "High Confidence"
    elif prob >= 0.60 or prob <= 0.40:
        confidence_tier = "Moderate Confidence"
    else:
        confidence_tier = "Borderline"

    top_contributions = sorted(attributions, key=lambda a: abs(a["contribution"]), reverse=True)[:6]

    return {
        "model_name": model["model_name"],
        "dataset_size": model["dataset_size"],
        "ml_probability": prob_pct,
        "ml_prediction": "PCOS Positive" if prob >= 0.5 else "PCOS Negative",
        "confidence_tier": confidence_tier,
        "metrics": model["metrics"],
        "top_feature_contributions": top_contributions,
    }
