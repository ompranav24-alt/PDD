import { BrainCircuit, Database, ShieldCheck } from "lucide-react";
import type { MlInsightsResult } from "@/lib/mlPredictor";
import { TRAINED_ML_MODEL } from "@/lib/mlPredictor";

interface MlModelInsightsCardProps {
  insights: MlInsightsResult;
  compact?: boolean;
}

export function MlModelInsightsCard({ insights, compact = false }: MlModelInsightsCardProps) {
  const isPositive = insights.ml_prediction === "PCOS Positive";
  const maxAbsContrib = Math.max(
    0.25,
    ...insights.top_feature_contributions.map((c) => Math.abs(c.contribution))
  );

  return (
    <div className="rounded-2xl border border-[#362146] bg-[#23142E]/90 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#F48FB1]">
            <BrainCircuit className="h-3.5 w-3.5" />
            <span>Trained ML Clinical Dataset Classifier</span>
          </div>
          <h3 className="font-display text-xl font-medium text-foreground">
            {insights.model_name} · {insights.dataset_size}-Patient Cohort
          </h3>
          <p className="text-xs text-muted-foreground">
            L2-regularized Logistic Regression trained on {TRAINED_ML_MODEL.positive_samples} PCOS (Rotterdam A–D) &amp;{" "}
            {TRAINED_ML_MODEL.negative_samples} control clinical profiles.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#362146] bg-[#1A0E22] px-4 py-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">ML Probability</p>
            <p className="font-display text-2xl font-semibold text-foreground">{insights.ml_probability}%</p>
          </div>
          <div className="text-right space-y-1">
            <span
              className={`inline-block rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold ${
                isPositive
                  ? "text-[#F48FB1] border-[#F48FB1]/40 bg-[#F48FB1]/10"
                  : "text-[#4DB6AC] border-[#4DB6AC]/40 bg-[#4DB6AC]/10"
              }`}
            >
              {insights.ml_prediction}
            </span>
            <p className="text-[10px] text-muted-foreground">{insights.confidence_tier}</p>
          </div>
        </div>
      </div>

      {/* Dataset & Validation Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Test Accuracy</p>
          <p className="mt-0.5 font-display text-lg font-medium text-[#4DB6AC]">
            {(insights.metrics.test_accuracy * 100).toFixed(1)}%
          </p>
        </div>
        <div className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">ROC-AUC</p>
          <p className="mt-0.5 font-display text-lg font-medium text-[#F48FB1]">
            {insights.metrics.roc_auc.toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">F1 Score</p>
          <p className="mt-0.5 font-display text-lg font-medium text-[#FFB74D]">
            {insights.metrics.f1_score.toFixed(3)}
          </p>
        </div>
        <div className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">5-Fold CV</p>
          <p className="mt-0.5 font-display text-lg font-medium text-foreground">
            {(insights.metrics.cv_5fold_accuracy * 100).toFixed(1)}%
          </p>
        </div>
      </div>

      {!compact && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#F48FB1]" /> Top Feature Log-Odds Attributions
            </span>
            <span className="flex items-center gap-1 text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#4DB6AC]" /> Standardized z-score impact
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {insights.top_feature_contributions.map((item) => {
              const widthPct = Math.min(100, Math.round((Math.abs(item.contribution) / maxAbsContrib) * 100));
              const increases = item.direction === "increases_risk";
              return (
                <div key={item.feature} className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {item.label}{" "}
                      <span className="text-[11px] text-muted-foreground">({item.value})</span>
                    </span>
                    <span className={`font-semibold ${increases ? "text-[#F48FB1]" : "text-[#4DB6AC]"}`}>
                      {item.contribution > 0 ? `+${item.contribution}` : item.contribution}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#2B1938] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: increases ? "#F48FB1" : "#4DB6AC",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
