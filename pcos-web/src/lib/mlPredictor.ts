import type { Report } from "@/lib/mockData";

export interface MlFeatureContribution {
  feature: string;
  label: string;
  value: number;
  z_score: number;
  contribution: number;
  direction: "increases_risk" | "reduces_risk";
}

export interface MlMetrics {
  train_accuracy: number;
  test_accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  cv_5fold_accuracy: number;
}

export interface MlInsightsResult {
  model_name: string;
  dataset_size: number;
  ml_probability: number;
  ml_prediction: "PCOS Positive" | "PCOS Negative";
  confidence_tier: "High Confidence" | "Moderate Confidence" | "Borderline";
  metrics: MlMetrics;
  top_feature_contributions: MlFeatureContribution[];
}

export const TRAINED_ML_MODEL = {
  model_name: "PCOSense-LogReg-L2-v1",
  dataset_file: "pcos_clinical_dataset.csv",
  dataset_size: 420,
  positive_samples: 210,
  negative_samples: 210,
  features: [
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
  ] as const,
  labels: {
    patient_age: "Age (yrs)",
    lh: "LH (mIU/mL)",
    fsh: "FSH (mIU/mL)",
    lh_fsh_ratio: "LH:FSH Ratio",
    free_testosterone: "Free Testosterone (pg/mL)",
    fasting_insulin: "Fasting Insulin (uIU/mL)",
    fasting_glucose: "Fasting Glucose (mg/dL)",
    homa_ir: "HOMA-IR",
    vitamin_d: "Vitamin D (ng/mL)",
    cycle_day: "Cycle Day",
    has_fshr_mut: "FSHR Variant",
    has_ins_mut: "INSR Variant",
  } as Record<string, string>,
  scaler_mean: [
    28.110119, 9.491042, 5.77378, 1.713363, 47.090179, 12.436607,
    89.522917, 2.557649, 27.651786, 24.348214, 0.214286, 0.208333,
  ],
  scaler_std: [
    4.667174, 4.231234, 1.367948, 0.812141, 23.897036, 6.831849,
    10.06095, 1.577114, 9.213296, 15.693138, 0.410326, 0.406116,
  ],
  weights: [
    -0.106082, 0.829434, -0.361484, 0.933993, 0.835665, 0.662487,
    0.374843, 0.615119, -0.538392, 0.610958, 0.202011, 0.269986,
  ],
  bias: 0.460426,
  metrics: {
    train_accuracy: 1.0,
    test_accuracy: 0.9881,
    precision: 1.0,
    recall: 0.9778,
    f1_score: 0.9888,
    roc_auc: 1.0,
    cv_5fold_accuracy: 1.0,
  } satisfies MlMetrics,
};

function sigmoid(z: number): number {
  const clamped = Math.max(-35, Math.min(35, z));
  return 1 / (1 + Math.exp(-clamped));
}

export interface MlInputFeatures {
  patientAge: number;
  lh: number;
  fsh: number;
  freeTestosterone: number;
  fastingInsulin: number;
  fastingGlucose: number;
  vitaminD: number;
  cycleDay: number;
  hasFshrMut: boolean;
  hasInsMut: boolean;
}

export function predictPcosMlLocal(input: MlInputFeatures): MlInsightsResult {
  const lhFshRatio = Number((input.lh / Math.max(0.5, input.fsh)).toFixed(2));
  const homaIr = Number(((input.fastingInsulin * input.fastingGlucose) / 450).toFixed(2));

  const raw: Record<string, number> = {
    patient_age: input.patientAge,
    lh: input.lh,
    fsh: input.fsh,
    lh_fsh_ratio: lhFshRatio,
    free_testosterone: input.freeTestosterone,
    fasting_insulin: input.fastingInsulin,
    fasting_glucose: input.fastingGlucose,
    homa_ir: homaIr,
    vitamin_d: input.vitaminD,
    cycle_day: input.cycleDay,
    has_fshr_mut: input.hasFshrMut ? 1 : 0,
    has_ins_mut: input.hasInsMut ? 1 : 0,
  };

  let logit = TRAINED_ML_MODEL.bias;
  const attributions: MlFeatureContribution[] = TRAINED_ML_MODEL.features.map((feat, idx) => {
    const val = raw[feat] ?? 0;
    const mean = TRAINED_ML_MODEL.scaler_mean[idx];
    const std = TRAINED_ML_MODEL.scaler_std[idx] || 1;
    const weight = TRAINED_ML_MODEL.weights[idx];
    const z = (val - mean) / std;
    const contrib = weight * z;
    logit += contrib;
    return {
      feature: feat,
      label: TRAINED_ML_MODEL.labels[feat] || feat,
      value: Number(val.toFixed(2)),
      z_score: Number(z.toFixed(2)),
      contribution: Number(contrib.toFixed(3)),
      direction: contrib > 0 ? "increases_risk" : "reduces_risk",
    };
  });

  const prob = sigmoid(logit);
  const probPct = Number((prob * 100).toFixed(1));
  const confidence_tier: MlInsightsResult["confidence_tier"] =
    prob >= 0.75 || prob <= 0.25 ? "High Confidence" : prob >= 0.6 || prob <= 0.4 ? "Moderate Confidence" : "Borderline";

  return {
    model_name: TRAINED_ML_MODEL.model_name,
    dataset_size: TRAINED_ML_MODEL.dataset_size,
    ml_probability: probPct,
    ml_prediction: prob >= 0.5 ? "PCOS Positive" : "PCOS Negative",
    confidence_tier,
    metrics: TRAINED_ML_MODEL.metrics,
    top_feature_contributions: [...attributions]
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 6),
  };
}

export function extractMlInsightsFromReport(report?: Report | null): MlInsightsResult {
  if (report?.mlInsights && report.mlInsights.metrics && Array.isArray(report.mlInsights.top_feature_contributions)) {
    return report.mlInsights;
  }
  const getHormone = (prefix: string, fallback: number) => {
    const found = report?.hormones.find((h) => h.name.toLowerCase().startsWith(prefix.toLowerCase()));
    return found ? found.value : fallback;
  };
  const lh = report?.multiOmics?.lh ?? getHormone("LH", 14.2);
  const fsh = report?.multiOmics?.fsh ?? getHormone("FSH", 5.1);
  return predictPcosMlLocal({
    patientAge: report?.patient.age ?? 28,
    lh,
    fsh,
    freeTestosterone: report?.multiOmics?.freeTestosterone ?? getHormone("Free Testosterone", 68.0),
    fastingInsulin: report?.multiOmics?.fastingInsulin ?? getHormone("Fasting Insulin", 18.6),
    fastingGlucose: report?.multiOmics?.fastingGlucose ?? getHormone("Fasting Glucose", 96.0),
    vitaminD: getHormone("Vitamin D", 22.0),
    cycleDay: report?.cycleDay ?? 14,
    hasFshrMut: Boolean(report?.multiOmics?.snps?.FSHR),
    hasInsMut: Boolean(report?.multiOmics?.snps?.INSR),
  });
}
