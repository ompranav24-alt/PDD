import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { ChevronDown, Share2, X, AlertTriangle, Upload, GitBranch } from "lucide-react";
import { RadialGauge } from "@/components/RadialGauge";
import { Reveal } from "@/components/Reveal";
import { ReportChat } from "@/components/ReportChat";
import { MlModelInsightsCard } from "@/components/MlModelInsightsCard";
import { useAppContext } from "@/store/AppContext";
import { extractMultiOmicsFromReport } from "@/services/api";
import { extractMlInsightsFromReport } from "@/lib/mlPredictor";
import { runPathwayEngine } from "@/lib/pathwayEngine";
import { toast } from "sonner";

export const Route = createFileRoute("/report")({
  head: () => ({ meta: [{ title: "Your PCOSense Report" }] }),
  component: ReportPage,
});

const phenotypeDescs = {
  A: { title: "Phenotype A (Classic)", desc: "Hyperandrogenism + Ovulatory Dysfunction + Polycystic Ovaries" },
  B: { title: "Phenotype B (Hyperandrogenic Anovulatory)", desc: "Hyperandrogenism + Ovulatory Dysfunction" },
  C: { title: "Phenotype C (Ovulatory)", desc: "Hyperandrogenism + Polycystic Ovaries" },
  D: { title: "Phenotype D (Non-Hyperandrogenic)", desc: "Ovulatory Dysfunction + Polycystic Ovaries" },
  None: { title: "No Clinical Phenotype Detected", desc: "Entered lab values fall within baseline ranges; consult your clinician for full interpretation." },
};

function ReportPage() {
  const { report: r, userToken } = useAppContext();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    // Redirect if not logged in
    const token = userToken || (typeof window !== "undefined" && localStorage.getItem("userToken"));
    if (!token) {
      navigate({ to: "/login" });
    }
  }, [userToken, navigate]);

  if (!userToken && (typeof window !== "undefined" && !localStorage.getItem("userToken"))) {
    return null;
  }

  if (!r) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-16 text-center">
        <Reveal>
          <div className="glass shadow-card rounded-3xl p-8 border border-glass-border">
            <h2 className="font-display text-2xl font-medium">No Analysis Report Found</h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-md mx-auto">
              Please upload a medical scan or enter your lab values in the Analyze section to generate your clinical report card.
            </p>
            <div className="mt-6">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-pill px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow cursor-pointer"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                Go to Analyze
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
    );
  }

  const phenInfo = phenotypeDescs[r.patient.phenotype as keyof typeof phenotypeDescs] || {
    title: `Phenotype ${r.patient.phenotype}`,
    desc: "Endocrine indicators match clinical trends"
  };

  const pathwaySummary = runPathwayEngine(extractMultiOmicsFromReport(r));
  const mlSummary = extractMlInsightsFromReport(r);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      setTimeout(() => {
        try {
          window.print();
        } catch {
          toast.info("Use browser Print (Ctrl+P) to save as PDF.");
        }
      }, 50);
    }
  };

  const handleDownloadReport = () => {
    const lines = [
      "PCOSense / PMOS — Clinical Educational Report Summary",
      `Patient: ${r.patient.name} (Age ${r.patient.age})`,
      `Risk Score: ${r.riskScore}/100 | Classification: ${phenInfo.title}`,
      `Cycle: Day ${r.cycleDay} (${r.cyclePhase})`,
      "",
      "Hormones & Labs:",
      ...r.hormones.map((h) => `  - ${h.name}: ${h.value} ${h.unit} (${h.status})`),
      "",
      "Metabolic & Steroidogenic Pathway Perturbation:",
      ...pathwaySummary.pathway_scores.map(
        (ps) => `  - ${ps.name}: ${ps.score}% (${ps.status}) — ${ps.summary}`
      ),
      ...(pathwaySummary.bottlenecks.length > 0
        ? [
            "",
            "Detected Pathway Bottlenecks:",
            ...pathwaySummary.bottlenecks.map((b) => `  - [${b.severity.toUpperCase()}] ${b.title}: ${b.mechanism}`),
          ]
        : []),
      "",
      `Pathway Narrative: ${pathwaySummary.clinical_narrative}`,
      "",
      "Trained ML Clinical Dataset Assessment:",
      `  - Model: ${mlSummary.model_name} (${mlSummary.dataset_size} clinical profiles, ROC-AUC ${mlSummary.metrics.roc_auc.toFixed(2)})`,
      `  - Prediction: ${mlSummary.ml_prediction} (${mlSummary.ml_probability}% probability, ${mlSummary.confidence_tier})`,
      ...mlSummary.top_feature_contributions.map(
        (c) => `  - ${c.label} (${c.value}): ${c.contribution > 0 ? `+${c.contribution}` : c.contribution} log-odds`
      ),
      "",
      "Disclaimer: App-generated educational observation from user-entered values. Never diagnoses PCOS/PMOS or prescribes treatment.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pcosense-report.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded report summary");
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12 print:p-0 print:bg-white print:text-black">
      {/* Print styles */}
      <style>{`
        @media print {
          header, footer, button, .no-print {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
          }
          .glass, .glass-strong {
            border: 1px solid #ccc !important;
            background: none !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
          }
        }
      `}</style>

      <Reveal>
        <div className="flex items-center justify-between border-b border-border/40 pb-4 no-print">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">PCOSense Analysis</p>
            <h1 className="mt-1 font-display text-4xl font-medium">Your Report</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/analyze"
              className="flex items-center gap-2 rounded-pill border border-glass-border bg-glass px-5 py-2.5 text-xs font-semibold text-foreground hover:bg-glass/80 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Upload className="h-4 w-4 text-primary" /> Scan Another Document
            </Link>
            <button
              onClick={handleDownloadReport}
              className="flex items-center gap-2 rounded-pill border border-glass-border bg-glass px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-glass/80 transition cursor-pointer"
            >
              Download (.txt)
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 rounded-pill px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              style={{ background: "var(--gradient-rose-gold)" }}
            >
              <Share2 className="h-4 w-4" /> Export Report (PDF)
            </button>
          </div>
        </div>
      </Reveal>

      <div className="mt-4 rounded-xl bg-primary/10 border border-primary/25 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-pill bg-primary/20 text-primary px-2.5 py-0.5 font-semibold">App-Generated Observation</span>
          <span className="text-muted-foreground">
            Based on <strong>User-Entered</strong> values. Supports clinical care for PCOS/PMOS—never diagnoses or prescribes treatment.
          </span>
        </div>
        <Link to="/care" className="font-semibold text-primary underline">Prepare Visit Summary →</Link>
      </div>

      {/* Main Layout Grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Predictions & Criteria */}
        <div className="lg:col-span-5 space-y-6">
          {/* Prediction Score */}
          <Reveal delay={0.05}>
            <section className="glass shadow-card rounded-2xl p-6">
              <SectionHeader n="01" title="Prediction Score" />
              <div className="mt-4 flex justify-center"><RadialGauge score={r.riskScore} /></div>

              <h3 className="mt-6 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Why this score</h3>
              <div className="flex flex-wrap gap-2">
                {r.contributors.map((c) => (
                  <span key={c.label} className="glass rounded-pill px-3 py-1.5 text-xs">
                    {c.label} <span className="ml-1 text-accent">+{c.weight}</span>
                  </span>
                ))}
              </div>

              <h3 className="mt-6 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rotterdam Criteria</h3>
              <div className="space-y-2">
                {r.rotterdam.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between rounded-pill border border-glass-border px-4 py-2.5 text-sm"
                    style={{
                      background: c.met === true ? "color-mix(in oklab, var(--mint) 22%, transparent)"
                        : c.met === false ? "transparent"
                        : "repeating-linear-gradient(45deg, var(--glass), var(--glass) 6px, transparent 6px, transparent 12px)",
                    }}
                  >
                    <span>{c.label}</span>
                    <span className="text-xs uppercase tracking-wider font-semibold" style={{
                      color: c.met === true ? "var(--mint)" : c.met === false ? "var(--muted-foreground)" : "var(--amber)",
                    }}>
                      {c.met === true ? "Met" : c.met === false ? "Not met" : "Need USG"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Diagnosis Correlation */}
          <Reveal delay={0.1}>
            <section className="glass shadow-card rounded-2xl p-6">
              <SectionHeader n="02" title="Diagnosis Correlation" />
              <div className="mt-4 rounded-xl p-5 text-center shadow" style={{ background: "var(--gradient-rose-gold)" }}>
                <p className="text-xs uppercase tracking-[0.2em] text-primary-foreground/85">Most Likely Phenotype</p>
                <p className="font-display text-3xl font-semibold text-primary-foreground mt-1">{phenInfo.title}</p>
                <p className="text-[11px] text-primary-foreground/90 mt-2 leading-relaxed">{phenInfo.desc}</p>
              </div>
            </section>
          </Reveal>
        </div>

        {/* Right Side: Hormones, Differentials, & Management */}
        <div className="lg:col-span-7 space-y-6">
          {/* Hormone Panel */}
          <Reveal delay={0.15}>
            <section className="glass shadow-card rounded-2xl p-6">
              <SectionHeader n="03" title="Hormone & Lab Indicators" />
              <div className="mt-5 space-y-4">
                {r.hormones.map((h, i) => {
                  const pct = Math.min(100, (h.value / (h.ref[1] * 1.5)) * 100);
                  const color = h.status === "NORMAL" ? "var(--mint)" : h.status === "LOW" ? "var(--amber)" : "var(--coral)";
                  return (
                    <div key={h.name}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground font-medium">{h.name}</span>
                        <span className="font-semibold" style={{ color }}>
                          {h.value} {h.unit} <span className="text-[10px] text-muted-foreground">· {h.status}</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-pill bg-glass">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${pct}%` }}
                          viewport={{ once: true }}
                          transition={{ delay: 0.1 + i * 0.05, duration: 0.9, ease: [0.34, 1.4, 0.64, 1] }}
                          className="h-full rounded-pill"
                          style={{ background: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </Reveal>

          {/* Differentials */}
          {r.differentials.filter((d) => !dismissed.includes(d.name)).length > 0 && (
            <Reveal delay={0.2}>
              <section className="glass shadow-card rounded-2xl p-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Differentials to rule out</h3>
                <div className="space-y-2">
                  <AnimatePresence>
                    {r.differentials.filter((d) => !dismissed.includes(d.name)).map((d) => (
                      <motion.div
                        key={d.name}
                        layout
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 80 }}
                        className="glass flex items-start gap-3 rounded-lg p-3"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium">{d.name}</p>
                          <p className="text-xs text-muted-foreground">{d.note}</p>
                        </div>
                        <button onClick={() => setDismissed((s) => [...s, d.name])} className="text-muted-foreground hover:text-foreground cursor-pointer" aria-label={`Dismiss ${d.name}`}>
                          <X className="h-4 w-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            </Reveal>
          )}

          {/* Management Plan */}
          <Reveal delay={0.25}>
            <section className="glass shadow-card rounded-2xl p-6">
              <SectionHeader n="04" title="Clinical Management Options" />
              <p className="mt-2 text-xs text-muted-foreground">Endocrinology-supported recommendations to review with your provider.</p>
              <div className="mt-4 space-y-2">
                {r.management.map((m, i) => (
                  <div key={m.title} className="glass overflow-hidden rounded-lg border border-glass-border">
                    <button
                      onClick={() => setOpen(open === i ? null : i)}
                      className="flex w-full items-center justify-between p-4 text-left cursor-pointer hover:bg-glass/30 transition"
                    >
                      <div>
                        <p className="font-medium text-sm">{m.title}</p>
                        <span className="text-[9px] font-semibold bg-secondary/80 text-secondary-foreground border border-glass-border px-2 py-0.5 rounded uppercase tracking-wider mt-1 inline-block">{m.tag}</span>
                      </div>
                      <motion.div animate={{ rotate: open === i ? 180 : 0 }}>
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      </motion.div>
                    </button>
                    <AnimatePresence>
                      {open === i && (
                        <motion.div
                          initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                          className="overflow-hidden"
                        >
                          <p className="px-4 pb-4 text-xs md:text-sm text-muted-foreground leading-relaxed border-t border-border/10 pt-3">{m.body}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>

              {/* Monitoring */}
              <h3 className="mt-6 mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Monitoring Schedule</h3>
              <div className="relative flex items-center justify-between px-2 pb-2">
                <div className="absolute left-4 right-4 top-1/2 -translate-y-1 h-px bg-glass-border" />
                {["Now", "6 wk", "3 mo", "6 mo"].map((t, i) => (
                  <div key={t} className="relative flex flex-col items-center gap-1">
                    <div
                      className="h-3.5 w-3.5 rounded-pill shadow-sm"
                      style={{
                        background: i === 0 ? "var(--gradient-rose-gold)" : "var(--glass)",
                        border: "1px solid var(--glass-border)"
                      }}
                    />
                    <span className="text-[10px] text-muted-foreground mt-1 font-medium">{t}</span>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>
        </div>
      </div>

      {/* Section 05: Metabolic & Steroidogenic Pathway Perturbation */}
      <Reveal delay={0.28}>
        <section className="mt-8 rounded-2xl border border-[#362146] bg-[#23142E]/90 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeader n="05" title="Metabolic & Steroidogenic Pathway Perturbation" />
            <Link
              to="/insights"
              className="no-print inline-flex items-center gap-1.5 rounded-pill border border-[#F48FB1]/40 bg-[#F48FB1]/10 px-4 py-2 text-xs font-semibold text-[#F48FB1] hover:bg-[#F48FB1]/20 transition"
            >
              <GitBranch className="h-3.5 w-3.5" /> Open Interactive Pathway Explorer
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pathwaySummary.pathway_scores.map((ps) => {
              const badgeColor =
                ps.status === "Dysregulated"
                  ? "text-[#F48FB1] border-[#F48FB1]/40 bg-[#F48FB1]/10"
                  : ps.status === "Borderline"
                  ? "text-[#FFB74D] border-[#FFB74D]/40 bg-[#FFB74D]/10"
                  : "text-[#4DB6AC] border-[#4DB6AC]/40 bg-[#4DB6AC]/10";
              return (
                <div key={ps.id} className="rounded-xl border border-[#362146] bg-[#1A0E22] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground">{ps.shortName}</p>
                    <span className={`rounded-pill border px-2 py-0.5 text-[10px] font-semibold ${badgeColor}`}>
                      {ps.status}
                    </span>
                  </div>
                  <p className="font-display text-2xl font-medium">{ps.score}%</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{ps.summary}</p>
                </div>
              );
            })}
          </div>

          {pathwaySummary.bottlenecks.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Key Enzymatic &amp; Signaling Bottlenecks</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pathwaySummary.bottlenecks.map((b) => (
                  <div key={b.id} className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3.5">
                    <p className="text-xs font-semibold text-[#FFB74D]">{b.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{b.mechanism}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground leading-relaxed border-t border-[#362146] pt-3">
            <strong className="text-foreground">Pathway Clinical Narrative:</strong> {pathwaySummary.clinical_narrative}
          </p>
        </section>
      </Reveal>

      {/* Section 06: Trained ML Clinical Dataset Assessment */}
      <Reveal delay={0.29}>
        <section className="mt-8 space-y-4">
          <SectionHeader n="06" title="Trained ML Clinical Dataset Assessment" />
          <MlModelInsightsCard insights={mlSummary} />
        </section>
      </Reveal>

      {/* Critical Alert */}
      <Reveal delay={0.3}>
        <div className="mt-8 flex gap-3 rounded-xl border border-amber/30 bg-glass p-4 no-print" style={{ borderColor: "color-mix(in oklab, var(--amber) 40%, transparent)" }}>
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--amber)" }} />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Free testosterone & insulin levels indicate standard metabolic components. A specialist endocrinologist appointment within 2–4 weeks is highly recommended.
          </p>
        </div>
      </Reveal>

      <p className="mt-6 mb-2 rounded-xl bg-glass/20 border border-glass-border p-4 text-center text-[10px] text-muted-foreground no-print">
        ⚠ PCOSense AI compiles clinical educational data from standard benchmarks. Always share with your clinician for verification.
      </p>

      {/* Floating Chat Box Assistant */}
      <div className="no-print">
        <ReportChat report={r} />
      </div>
    </main>
  );
}

function SectionHeader({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-border/20 pb-2">
      <span className="font-display text-xs text-accent font-semibold">{n}</span>
      <h2 className="font-display text-2xl font-medium">{title}</h2>
    </div>
  );
}
