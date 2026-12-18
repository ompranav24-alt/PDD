import { Report } from "../lib/mockData";
import { SAMPLE_MULTI_OMICS_INPUT, type MultiOmicsInput } from "../lib/pathwayEngine";
import { API_BASE_URL, Msg } from "../store/AppContext";

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("userToken");
    if (token) {
      return { ...extra, Authorization: `Bearer ${token}` };
    }
  }
  return extra;
}

// ── Mapper: Transforms Backend Calculated Output to visual State ──
export function mapBackendToReport(b: any): Report {
  const phenotypeLetter = b.phenotype.includes("Phenotype A")
    ? "A"
    : b.phenotype.includes("Phenotype B")
      ? "B"
      : b.phenotype.includes("Phenotype C")
        ? "C"
        : b.phenotype.includes("Phenotype D")
          ? "D"
          : "None";
  
  return {
    patient: {
      name: b.patient.name,
      age: b.patient.age,
      phenotype: phenotypeLetter as any,
      lastReport: "Just analyzed"
    },
    riskScore: b.riskScore,
    rotterdam: [
      { label: "Oligo/Anovulation", met: b.diagnostics.lh_fsh_ratio > 1.8 },
      { label: "Hyperandrogenism", met: b.diagnostics.free_testosterone > 55 },
      { label: "Polycystic Ovaries (USG)", met: b.diagnostics.lh_fsh_ratio > 2.0 }
    ],
    contributors: b.contributors.map((c: any) => ({
      label: `${c.name}: ${c.value}`,
      weight:
        c.status === "elevated" || c.status === "deficient" || c.status === "imbalanced"
          ? 18
          : c.status === "suboptimal"
            ? 8
            : 0
    })),
    hormones: [
      { name: "LH", value: b.diagnostics.lh, unit: "mIU/mL", ref: [2, 12.5], status: b.diagnostics.lh > 12.5 ? "ELEVATED" : "NORMAL" },
      { name: "FSH", value: b.diagnostics.fsh, unit: "mIU/mL", ref: [2.5, 10.2], status: b.diagnostics.fsh > 10.2 ? "ELEVATED" : "NORMAL" },
      { name: "Free Testosterone", value: b.diagnostics.free_testosterone, unit: "pg/mL", ref: [9, 50], status: b.diagnostics.free_testosterone > 50 ? "ELEVATED" : "NORMAL" },
      { name: "Fasting Insulin", value: b.diagnostics.fasting_insulin, unit: "µIU/mL", ref: [2, 12], status: b.diagnostics.fasting_insulin > 12 ? "ELEVATED" : "NORMAL" },
      { name: "Fasting Glucose", value: b.diagnostics.fasting_glucose, unit: "mg/dL", ref: [70, 99], status: b.diagnostics.fasting_glucose > 99 ? "ELEVATED" : "NORMAL" },
      { name: "Vitamin D", value: b.diagnostics.vitamin_d, unit: "ng/mL", ref: [30, 100], status: b.diagnostics.vitamin_d < 30 ? "LOW" : "NORMAL" }
    ],
    differentials: [
      { name: "LH:FSH Ratio", note: `Calculated ratio is ${b.diagnostics.lh_fsh_ratio}` },
      { name: "HOMA-IR", note: `Insulin sensitivity metric is ${b.diagnostics.homa_ir} (${b.diagnostics.homa_ir > 1.9 ? "Resistant" : "Optimal"})` },
      { name: "Genomic Factors", note: `${b.diagnostics.has_fshr_mut ? "FSHR mutation present" : "No FSHR mutation found"}` }
    ],
    management: b.management.flatMap((m: any) => 
      m.items.map((item: string) => ({
        title: item.split(" — ")[0] || item,
        body: item,
        tag: m.area
      }))
    ),
    nutrition: {
      macros: [
        { label: "Protein", pct: 30, color: "rose-gold" },
        { label: "Healthy Fats", pct: b.phenotype.includes("A") ? 40 : 35, color: "amber" },
        { label: "Low-GI Carbs", pct: b.phenotype.includes("A") ? 30 : 35, color: "mint" }
      ],
      foods: [
        { emoji: "🥬", name: "Leafy greens" },
        { emoji: "🥑", name: "Avocado" },
        { emoji: "🐟", name: "Wild salmon" },
        { emoji: "🥚", name: "Eggs" },
        { emoji: "🥦", name: "Cruciferous" },
        { emoji: "🫒", name: "Olive oil" },
        { emoji: "🫐", name: "Berries" }
      ],
      supplements: b.management.find((m: any) => m.area === "Nutrition")?.items.map((item: string) => ({
        name: item.length > 68 ? item.slice(0, 65).replace(/\s+\S*$/, "") + "…" : item,
        dose: "Clinical Guidance"
      })) || []
    },
    week: [
      { day: "Mon", type: "Strength", color: "roseGold" },
      { day: "Tue", type: "Walk 30m", color: "mint" },
      { day: "Wed", type: "Yoga", color: "amber" },
      { day: "Thu", type: "HIIT 20m", color: "coral" },
      { day: "Fri", type: "Strength", color: "roseGold" },
      { day: "Sat", type: "Hike", color: "mint" },
      { day: "Sun", type: "Rest", color: "muted" }
    ],
    cyclePhase: b.cyclePhase,
    cycleDay: b.cycleDay,
    multiOmics: {
      lh: b.diagnostics.lh,
      fsh: b.diagnostics.fsh,
      freeTestosterone: b.diagnostics.free_testosterone,
      totalTestosterone: b.diagnostics.total_testosterone ?? undefined,
      estradiol: b.diagnostics.estradiol ?? undefined,
      amh: b.diagnostics.amh ?? undefined,
      dheas: b.diagnostics.dheas ?? undefined,
      shbg: b.diagnostics.shbg ?? undefined,
      fastingInsulin: b.diagnostics.fasting_insulin,
      fastingGlucose: b.diagnostics.fasting_glucose,
      homaIr: b.diagnostics.homa_ir,
      hba1c: b.diagnostics.hba1c ?? undefined,
      triglycerides: b.diagnostics.triglycerides ?? undefined,
      hdl: b.diagnostics.hdl ?? undefined,
      cortisol: b.diagnostics.cortisol ?? undefined,
      ohp17: b.diagnostics.ohp17 ?? undefined,
      hasGenomicData: Boolean(
        b.diagnostics.snp_genotypes ||
        b.diagnostics.has_fshr_mut ||
        b.diagnostics.has_ins_mut
      ),
      snps: b.diagnostics.snp_genotypes || (b.diagnostics.has_fshr_mut || b.diagnostics.has_ins_mut
        ? {
            ...(b.diagnostics.has_fshr_mut ? { FSHR: "rs6166 variant detected" } : {}),
            ...(b.diagnostics.has_ins_mut ? { INSR: "rs2059807 / INS variant detected" } : {}),
          }
        : undefined),
    },
    mlInsights: b.ml_insights ?? undefined,
  };
}

export function extractMultiOmicsFromReport(report?: Report | null): MultiOmicsInput {
  if (!report) return SAMPLE_MULTI_OMICS_INPUT;
  if (report.multiOmics) return report.multiOmics;
  const findVal = (name: string, fallback: number) =>
    report.hormones.find((h) => h.name.toLowerCase().includes(name.toLowerCase()))?.value ?? fallback;
  return {
    lh: findVal("LH", 14.2),
    fsh: findVal("FSH", 5.1),
    freeTestosterone: findVal("Free Testosterone", 50),
    amh: findVal("AMH", 4.5),
    shbg: findVal("SHBG", 28),
    fastingInsulin: findVal("Fasting Insulin", 14),
    fastingGlucose: findVal("Fasting Glucose", 92),
    hasGenomicData: false,
  };
}

// ── POST: Analyze Laboratory Numbers ──
export async function fetchAnalysis(payload: any): Promise<Report> {
  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Failed to analyze metrics");
  }
  
  const rawReport = await response.json();
  return mapBackendToReport(rawReport);
}

// ── POST: Upload PDF or Scanned Report ──
export async function uploadMedicalReport(file: File): Promise<Report> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: "POST",
    headers: authHeaders(),
    body: formData
  });

  if (!response.ok) {
    let errorMessage = "Document upload parsing failed";
    let errorCode = null;
    try {
      const errorJson = await response.json();
      if (errorJson.detail) {
        if (typeof errorJson.detail === "object") {
          errorMessage = errorJson.detail.message || errorMessage;
          errorCode = errorJson.detail.error_code || null;
        } else {
          errorMessage = errorJson.detail;
        }
      }
    } catch (_) {
      try {
        const errorText = await response.text();
        if (errorText) errorMessage = errorText;
      } catch (__) {}
    }

    // Clean up raw Pydantic/FastAPI validation tracebacks for user readability
    if (errorMessage.includes("validation errors") || errorMessage.includes("Input should be a valid")) {
      errorMessage = "We were unable to extract valid PCOS diagnostic indicators from this document. Please ensure you are uploading a clear and complete medical report that includes metrics like LH, FSH, Testosterone, and Glucose/Insulin levels.";
      errorCode = "INVALID_PCOS_REPORT";
    }
    
    const err = new Error(errorMessage);
    (err as any).code = errorCode;
    throw err;
  }

  const rawReport = await response.json();
  return mapBackendToReport(rawReport);
}

// ── POST: Dynamic Generative chat ──
export async function postChatMessage(query: string, history: Msg[], patientReport: Report): Promise<Msg> {
  const patientContext = {
    name: patientReport.patient.name,
    age: patientReport.patient.age,
    phenotype: patientReport.patient.phenotype,
    riskScore: patientReport.riskScore,
    cyclePhase: patientReport.cyclePhase,
    cycleDay: patientReport.cycleDay,
    hormones: patientReport.hormones.map(h => `${h.name}: ${h.value} ${h.unit} (${h.status})`).join(", "),
    rotterdam: patientReport.rotterdam.map(r => `${r.label}: ${r.met ? "Met" : "Not Met"}`).join(", "),
    contributors: patientReport.contributors.map(c => c.label).join(", "),
    differentials: patientReport.differentials.map(d => `${d.name} (${d.note})`).join(", "),
    management: patientReport.management.map(m => `[${m.tag}] ${m.title}: ${m.body}`).join("\n")
  };

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      message: query,
      history: history,
      patient_context: patientContext
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "AI communication failed");
  }

  return await response.json();
}
