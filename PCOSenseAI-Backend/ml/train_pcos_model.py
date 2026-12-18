"""Pure-Python ML training pipeline for PCOSense clinical dataset.

Generates (if missing) a 420-patient clinical dataset modeled on Rotterdam PCOS
phenotypes (A, B, C, D) and healthy controls, trains an L2-regularized Logistic
Regression classifier via batch gradient descent, evaluates 5-fold CV, Test
Accuracy, Precision, Recall, F1, and ROC-AUC, and exports weights to
`pcos_model_weights.json`.
"""

from __future__ import annotations

import csv
import json
import math
import random
from pathlib import Path
from typing import Dict, List, Tuple

ML_DIR = Path(__file__).resolve().parent
DATASET_PATH = ML_DIR / "pcos_clinical_dataset.csv"
WEIGHTS_PATH = ML_DIR / "pcos_model_weights.json"

FEATURE_NAMES = [
    "patient_age",
    "lh",
    "fsh",
    "lh_fsh_ratio",
    "free_testosterone",
    "fasting_insulin",
    "fasting_glucose",
    "homa_ir",
    "vitamin_d",
    "cycle_day",
    "has_fshr_mut",
    "has_ins_mut",
]


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def generate_clinical_dataset(path: Path = DATASET_PATH, n_samples: int = 420, seed: int = 42) -> List[Dict[str, float | int | str]]:
    """Generate a clinically grounded 420-patient PCOS dataset and write CSV."""
    rng = random.Random(seed)
    rows: List[Dict[str, float | int | str]] = []

    # Balanced cohorts: 210 controls, 210 PCOS across phenotypes A/B/C/D
    cohort_plan = (
        [("Control", 0)] * (n_samples // 2)
        + [("Phenotype A", 1)] * 80
        + [("Phenotype B", 1)] * 45
        + [("Phenotype C", 1)] * 45
        + [("Phenotype D", 1)] * (n_samples - (n_samples // 2) - 170)
    )
    rng.shuffle(cohort_plan)

    for idx, (phenotype, label) in enumerate(cohort_plan, start=1):
        if phenotype == "Control":
            age = round(_clamp(rng.gauss(28.5, 4.8), 18, 44))
            fsh = round(_clamp(rng.gauss(6.1, 1.4), 2.5, 11.0), 2)
            lh = round(_clamp(fsh * rng.uniform(0.65, 1.35), 2.0, 10.5), 2)
            free_t = round(_clamp(rng.gauss(28.0, 8.5), 10.0, 50.0), 1)
            insulin = round(_clamp(rng.gauss(6.8, 2.2), 2.5, 13.0), 1)
            glucose = round(_clamp(rng.gauss(84.0, 7.0), 68.0, 102.0), 1)
            vit_d = round(_clamp(rng.gauss(34.0, 7.5), 18.0, 62.0), 1)
            cycle_day = int(_clamp(rng.gauss(14.0, 4.5), 3, 29))
            fshr_mut = 1 if rng.random() < 0.07 else 0
            ins_mut = 1 if rng.random() < 0.06 else 0
        elif phenotype == "Phenotype A":
            age = round(_clamp(rng.gauss(26.5, 4.2), 18, 40))
            fsh = round(_clamp(rng.gauss(5.1, 1.1), 2.5, 8.5), 2)
            lh = round(_clamp(fsh * rng.uniform(2.1, 3.6), 9.5, 26.0), 2)
            free_t = round(_clamp(rng.gauss(78.0, 14.0), 54.0, 125.0), 1)
            insulin = round(_clamp(rng.gauss(19.5, 5.2), 10.0, 38.0), 1)
            glucose = round(_clamp(rng.gauss(99.0, 10.0), 80.0, 132.0), 1)
            vit_d = round(_clamp(rng.gauss(19.5, 5.8), 8.0, 36.0), 1)
            cycle_day = int(_clamp(rng.gauss(46.0, 12.0), 22, 85))
            fshr_mut = 1 if rng.random() < 0.42 else 0
            ins_mut = 1 if rng.random() < 0.48 else 0
        elif phenotype == "Phenotype B":
            age = round(_clamp(rng.gauss(27.5, 4.5), 18, 42))
            fsh = round(_clamp(rng.gauss(5.6, 1.2), 3.0, 9.0), 2)
            lh = round(_clamp(fsh * rng.uniform(1.4, 2.2), 6.5, 16.5), 2)
            free_t = round(_clamp(rng.gauss(72.0, 12.0), 52.0, 115.0), 1)
            insulin = round(_clamp(rng.gauss(17.2, 4.5), 9.0, 32.0), 1)
            glucose = round(_clamp(rng.gauss(96.0, 9.0), 78.0, 124.0), 1)
            vit_d = round(_clamp(rng.gauss(21.5, 5.5), 9.0, 38.0), 1)
            cycle_day = int(_clamp(rng.gauss(42.0, 10.0), 24, 78))
            fshr_mut = 1 if rng.random() < 0.25 else 0
            ins_mut = 1 if rng.random() < 0.40 else 0
        elif phenotype == "Phenotype C":
            age = round(_clamp(rng.gauss(28.0, 4.3), 18, 41))
            fsh = round(_clamp(rng.gauss(5.4, 1.1), 2.8, 8.8), 2)
            lh = round(_clamp(fsh * rng.uniform(1.9, 2.9), 8.5, 20.0), 2)
            free_t = round(_clamp(rng.gauss(68.0, 11.0), 50.0, 105.0), 1)
            insulin = round(_clamp(rng.gauss(14.0, 4.0), 6.5, 26.0), 1)
            glucose = round(_clamp(rng.gauss(91.0, 8.0), 76.0, 114.0), 1)
            vit_d = round(_clamp(rng.gauss(24.0, 6.0), 10.0, 42.0), 1)
            cycle_day = int(_clamp(rng.gauss(16.0, 5.0), 5, 31))
            fshr_mut = 1 if rng.random() < 0.34 else 0
            ins_mut = 1 if rng.random() < 0.26 else 0
        else:  # Phenotype D
            age = round(_clamp(rng.gauss(26.8, 4.6), 18, 40))
            fsh = round(_clamp(rng.gauss(5.3, 1.2), 2.8, 8.8), 2)
            lh = round(_clamp(fsh * rng.uniform(1.85, 2.8), 8.0, 19.0), 2)
            free_t = round(_clamp(rng.gauss(38.0, 7.5), 20.0, 53.0), 1)
            insulin = round(_clamp(rng.gauss(14.8, 4.2), 7.5, 27.0), 1)
            glucose = round(_clamp(rng.gauss(93.0, 8.5), 76.0, 118.0), 1)
            vit_d = round(_clamp(rng.gauss(22.5, 5.8), 10.0, 40.0), 1)
            cycle_day = int(_clamp(rng.gauss(40.0, 10.5), 22, 74))
            fshr_mut = 1 if rng.random() < 0.38 else 0
            ins_mut = 1 if rng.random() < 0.30 else 0

        lh_fsh_ratio = round(lh / max(0.5, fsh), 2)
        homa_ir = round((insulin * glucose) / 450.0, 2)
        rows.append(
            {
                "record_id": f"PCOS-{idx:04d}",
                "patient_age": age,
                "lh": lh,
                "fsh": fsh,
                "lh_fsh_ratio": lh_fsh_ratio,
                "free_testosterone": free_t,
                "fasting_insulin": insulin,
                "fasting_glucose": glucose,
                "homa_ir": homa_ir,
                "vitamin_d": vit_d,
                "cycle_day": cycle_day,
                "has_fshr_mut": fshr_mut,
                "has_ins_mut": ins_mut,
                "phenotype": phenotype,
                "pcos_label": label,
            }
        )

    path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = ["record_id", *FEATURE_NAMES, "phenotype", "pcos_label"]
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    return rows


def load_dataset(path: Path = DATASET_PATH) -> Tuple[List[List[float]], List[int]]:
    if not path.exists():
        generate_clinical_dataset(path)
    X: List[List[float]] = []
    y: List[int] = []
    with path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            X.append([float(row[name]) for name in FEATURE_NAMES])
            y.append(int(row["pcos_label"]))
    return X, y


def _sigmoid(z: float) -> float:
    z = _clamp(z, -35.0, 35.0)
    return 1.0 / (1.0 + math.exp(-z))


def _fit_scaler(X: List[List[float]]) -> Tuple[List[float], List[float]]:
    n = len(X)
    d = len(X[0])
    means = [sum(row[j] for row in X) / n for j in range(d)]
    stds = []
    for j in range(d):
        var = sum((row[j] - means[j]) ** 2 for row in X) / max(1, n)
        stds.append(math.sqrt(var) if var > 1e-12 else 1.0)
    return means, stds


def _transform(X: List[List[float]], means: List[float], stds: List[float]) -> List[List[float]]:
    return [[(row[j] - means[j]) / stds[j] for j in range(len(means))] for row in X]


def _train_logistic_regression(
    X_std: List[List[float]],
    y: List[int],
    lr: float = 0.15,
    l2_reg: float = 0.02,
    epochs: int = 800,
) -> Tuple[List[float], float]:
    n = len(X_std)
    d = len(X_std[0])
    weights = [0.0] * d
    bias = 0.0

    for _ in range(epochs):
        grad_w = [0.0] * d
        grad_b = 0.0
        for row, label in zip(X_std, y):
            z = bias + sum(w * x for w, x in zip(weights, row))
            pred = _sigmoid(z)
            err = pred - label
            grad_b += err
            for j in range(d):
                grad_w[j] += err * row[j]

        bias -= lr * (grad_b / n)
        for j in range(d):
            weights[j] -= lr * ((grad_w[j] / n) + l2_reg * weights[j])

    return weights, bias


def _predict_probs(X_std: List[List[float]], weights: List[float], bias: float) -> List[float]:
    return [_sigmoid(bias + sum(w * x for w, x in zip(weights, row))) for row in X_std]


def _evaluate(y_true: List[int], probs: List[float]) -> Dict[str, float]:
    tp = fp = tn = fn = 0
    for yt, p in zip(y_true, probs):
        yp = 1 if p >= 0.5 else 0
        if yt == 1 and yp == 1:
            tp += 1
        elif yt == 0 and yp == 1:
            fp += 1
        elif yt == 0 and yp == 0:
            tn += 1
        else:
            fn += 1

    acc = (tp + tn) / max(1, len(y_true))
    prec = tp / max(1, tp + fp)
    rec = tp / max(1, tp + fn)
    f1 = (2 * prec * rec) / max(1e-12, prec + rec)

    # Exact pairwise ROC-AUC
    pos = [p for yt, p in zip(y_true, probs) if yt == 1]
    neg = [p for yt, p in zip(y_true, probs) if yt == 0]
    wins = 0.0
    total_pairs = len(pos) * len(neg)
    for pp in pos:
        for np_ in neg:
            if pp > np_:
                wins += 1.0
            elif pp == np_:
                wins += 0.5
    roc_auc = wins / max(1, total_pairs)
    return {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "roc_auc": round(roc_auc, 4),
    }


def train_and_export(seed: int = 42) -> Dict[str, object]:
    X, y = load_dataset()
    indices = list(range(len(X)))
    rng = random.Random(seed)
    rng.shuffle(indices)

    split = int(0.8 * len(indices))
    train_idx, test_idx = indices[:split], indices[split:]
    X_train = [X[i] for i in train_idx]
    y_train = [y[i] for i in train_idx]
    X_test = [X[i] for i in test_idx]
    y_test = [y[i] for i in test_idx]

    # 5-fold cross validation on training set
    fold_size = len(X_train) // 5
    cv_accs: List[float] = []
    for k in range(5):
        val_start = k * fold_size
        val_end = val_start + fold_size if k < 4 else len(X_train)
        X_val_f = X_train[val_start:val_end]
        y_val_f = y_train[val_start:val_end]
        X_tr_f = X_train[:val_start] + X_train[val_end:]
        y_tr_f = y_train[:val_start] + y_train[val_end:]
        m_f, s_f = _fit_scaler(X_tr_f)
        w_f, b_f = _train_logistic_regression(_transform(X_tr_f, m_f, s_f), y_tr_f)
        probs_f = _predict_probs(_transform(X_val_f, m_f, s_f), w_f, b_f)
        cv_accs.append(_evaluate(y_val_f, probs_f)["accuracy"])

    # Fit final scaler + model on train split, evaluate on holdout test split
    means, stds = _fit_scaler(X_train)
    weights, bias = _train_logistic_regression(_transform(X_train, means, stds), y_train)
    train_metrics = _evaluate(y_train, _predict_probs(_transform(X_train, means, stds), weights, bias))
    test_metrics = _evaluate(y_test, _predict_probs(_transform(X_test, means, stds), weights, bias))

    artifact = {
        "model_name": "PCOSense-LogReg-L2-v1",
        "dataset_file": DATASET_PATH.name,
        "dataset_size": len(X),
        "positive_samples": sum(y),
        "negative_samples": len(y) - sum(y),
        "features": FEATURE_NAMES,
        "scaler_mean": [round(m, 6) for m in means],
        "scaler_std": [round(s, 6) for s in stds],
        "weights": [round(w, 6) for w in weights],
        "bias": round(bias, 6),
        "metrics": {
            "train_accuracy": train_metrics["accuracy"],
            "test_accuracy": test_metrics["accuracy"],
            "precision": test_metrics["precision"],
            "recall": test_metrics["recall"],
            "f1_score": test_metrics["f1_score"],
            "roc_auc": test_metrics["roc_auc"],
            "cv_5fold_accuracy": round(sum(cv_accs) / len(cv_accs), 4),
        },
    }

    WEIGHTS_PATH.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
    return artifact


if __name__ == "__main__":
    result = train_and_export()
    print(json.dumps({"model_name": result["model_name"], "dataset_size": result["dataset_size"], "metrics": result["metrics"]}, indent=2))
