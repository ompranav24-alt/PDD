/**
 * Metabolic & Steroidogenic Pathway Analysis Engine for PCOSense / PMOS.
 * Models 4 interconnected KEGG/Reactome-inspired pathways:
 *  1. Insulin Signaling & PI3K/AKT Pathway
 *  2. Ovarian Steroidogenesis Pathway (Theca & Granulosa Cell Crosstalk)
 *  3. Hepatic SHBG Synthesis & Lipid Metabolism
 *  4. Adrenal Androgen Biosynthesis (HPA-Axis)
 */

export type PathwayStatus = "Optimal" | "Borderline" | "Dysregulated";
export type NodeState = "elevated" | "bottleneck" | "homeostatic";

export type PathwayId =
  | "insulin_pi3k_akt"
  | "ovarian_steroidogenesis"
  | "hepatic_shbg_lipids"
  | "adrenal_hpa_axis";

export interface MultiOmicsInput {
  // Core Hormone & Metabolic Labs
  lh: number;
  fsh: number;
  freeTestosterone: number; // pg/mL
  totalTestosterone?: number; // ng/dL
  estradiol?: number; // pg/mL
  amh?: number; // ng/mL
  dheas?: number; // ug/dL
  shbg?: number; // nmol/L
  fai?: number; // %
  fastingInsulin: number; // uIU/mL
  fastingGlucose: number; // mg/dL
  homaIr?: number;
  hba1c?: number; // %
  triglycerides?: number; // mg/dL
  hdl?: number; // mg/dL
  cortisol?: number; // ug/dL
  ohp17?: number; // ng/dL
  // Genomic SNPs (.vcf / 23andMe)
  hasGenomicData?: boolean;
  snps?: {
    INSR?: string; // rs2059807
    THADA?: string; // rs13429458
    DENND1A?: string; // rs2479106
    LHCGR?: string; // rs13405728
    FSHR?: string; // rs6166
  };
}

export interface PathwayScore {
  id: PathwayId;
  name: string;
  shortName: string;
  score: number; // 0-100 dysregulation
  status: PathwayStatus;
  summary: string;
  keyDrivers: string[];
}

export interface PathwayNode {
  id: string;
  pathway: PathwayId;
  label: string;
  kind: "hormone" | "metabolite" | "enzyme" | "gene" | "process";
  state: NodeState;
  color: "#F48FB1" | "#FFB74D" | "#4DB6AC";
  x: number;
  y: number;
  measuredValue: string;
  referenceRange: string;
  snpImpact: string;
  explanation: string;
}

export interface PathwayEdge {
  id: string;
  from: string;
  to: string;
  pathway: PathwayId;
  relation: "activates" | "inhibits" | "converts" | "modulates";
  activePerturbation: boolean;
}

export interface PathwayAnalysisResult {
  pathway_scores: PathwayScore[];
  nodes: PathwayNode[];
  edges: PathwayEdge[];
  bottlenecks: {
    id: string;
    pathway: string;
    title: string;
    severity: "High" | "Moderate" | "Low";
    detail: string;
  }[];
  clinical_narrative: string;
  derived_metrics: {
    homaIr: number;
    lhFshRatio: number;
    shbg: number;
    fai: number;
    tgHdlRatio: number;
    adrenalVsOvarianDominance: "Ovarian-Dominant" | "Adrenal-Dominant" | "Mixed" | "Balanced";
  };
  has_genomic_data: boolean;
}

export const SAMPLE_MULTI_OMICS_INPUT: MultiOmicsInput = {
  lh: 14.3,
  fsh: 5.1,
  freeTestosterone: 82.0,
  totalTestosterone: 68.0,
  estradiol: 54.0,
  amh: 7.1,
  dheas: 295.0,
  shbg: 22.0,
  fastingInsulin: 18.6,
  fastingGlucose: 98.0,
  hba1c: 5.7,
  triglycerides: 162.0,
  hdl: 42.0,
  cortisol: 15.2,
  ohp17: 92.0,
  hasGenomicData: true,
  snps: {
    INSR: "AG (rs2059807 risk allele)",
    THADA: "AA (rs13429458)",
    DENND1A: "AG (rs2479106 risk allele)",
    LHCGR: "TT (rs13405728)",
    FSHR: "AG (rs6166 variant)",
  },
};

const NODE_COLOR: Record<NodeState, "#F48FB1" | "#FFB74D" | "#4DB6AC"> = {
  elevated: "#F48FB1",
  bottleneck: "#FFB74D",
  homeostatic: "#4DB6AC",
};

function statusFromScore(score: number): PathwayStatus {
  if (score >= 55) return "Dysregulated";
  if (score >= 28) return "Borderline";
  return "Optimal";
}

function isRiskVariant(val?: string): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  return v.includes("risk") || v.includes("variant") || v.includes("positive") || v.includes("detected") || v.includes("alt") || v.includes("het") || v.includes("hom");
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function runPathwayEngine(input: MultiOmicsInput): PathwayAnalysisResult {
  const fshSafe = Math.max(0.5, input.fsh);
  const lhFshRatio = Number((input.lh / fshSafe).toFixed(2));
  const homaIr = Number((input.homaIr ?? (input.fastingInsulin * input.fastingGlucose) / 450).toFixed(2));

  // Estimate SHBG and Total Testosterone if not explicitly supplied
  const shbg = Number((input.shbg ?? Math.max(14, Math.min(85, 58 - Math.max(0, homaIr - 1.2) * 10))).toFixed(1));
  const totalTestosterone = Number((input.totalTestosterone ?? Math.min(115, input.freeTestosterone * 0.85)).toFixed(1));
  // FAI = (Total T [ng/dL] * 0.0347 / SHBG [nmol/L]) * 100
  const fai = Number((input.fai ?? ((totalTestosterone * 0.0347) / Math.max(10, shbg)) * 100).toFixed(2));
  const triglycerides = input.triglycerides ?? (homaIr > 2.0 ? 158 : 102);
  const hdl = input.hdl ?? (homaIr > 2.0 ? 44 : 58);
  const tgHdlRatio = Number((triglycerides / Math.max(20, hdl)).toFixed(2));
  const estradiol = input.estradiol ?? 48;
  const dheas = input.dheas ?? 210;
  const hba1c = input.hba1c ?? Number((4.7 + input.fastingGlucose * 0.009).toFixed(1));

  const hasGenomic = Boolean(input.hasGenomicData && input.snps && Object.keys(input.snps).length > 0);
  const snpMsg = (gene: keyof NonNullable<MultiOmicsInput["snps"]>, fallbackNote: string) =>
    hasGenomic && input.snps?.[gene]
      ? `Detected ${gene}: ${input.snps[gene]} — ${fallbackNote}`
      : "Genomic data not provided — upload .vcf to unlock SNP overlays";

  const insrRisk = hasGenomic && isRiskVariant(input.snps?.INSR);
  const thadaRisk = hasGenomic && isRiskVariant(input.snps?.THADA);
  const dennd1aRisk = hasGenomic && isRiskVariant(input.snps?.DENND1A);
  const lhcgrRisk = hasGenomic && isRiskVariant(input.snps?.LHCGR);
  const fshrRisk = hasGenomic && isRiskVariant(input.snps?.FSHR);

  // ── 1. Insulin Signaling & PI3K/AKT Pathway ──
  const insulinHigh = input.fastingInsulin > 12;
  const glucoseHigh = input.fastingGlucose > 99 || hba1c >= 5.7;
  const homaHigh = homaIr > 1.9;
  const irs1Dys = homaHigh || insrRisk;
  const glut4Impaired = homaIr > 2.2 || glucoseHigh;

  const p1Score = clamp(
    (homaHigh ? Math.min(45, (homaIr - 1.5) * 18) : 6) +
      (insulinHigh ? Math.min(25, (input.fastingInsulin - 10) * 2) : 4) +
      (glucoseHigh ? 15 : 0) +
      (insrRisk ? 10 : 0) +
      (thadaRisk ? 8 : 0)
  );

  // ── 2. Ovarian Steroidogenesis Pathway ──
  const lhHigh = lhFshRatio > 1.8 || input.lh > 12.5;
  const cyp17a1Upreg = input.freeTestosterone > 50 || totalTestosterone > 55 || (lhHigh && insulinHigh) || dennd1aRisk;
  const cyp19a1Bottleneck = input.freeTestosterone > 55 && estradiol < 70;

  const p2Score = clamp(
    (lhFshRatio > 1.8 ? Math.min(32, (lhFshRatio - 1.2) * 18) : 5) +
      (input.freeTestosterone > 50 ? Math.min(35, (input.freeTestosterone - 45) * 0.8) : 5) +
      (cyp19a1Bottleneck ? 14 : 0) +
      (dennd1aRisk ? 10 : 0) +
      (lhcgrRisk ? 8 : 0) +
      (fshrRisk ? 6 : 0)
  );

  // ── 3. Hepatic SHBG Synthesis & Lipid Metabolism ──
  const shbgLow = shbg < 30;
  const faiHigh = fai > 4.5;
  const lipidDys = tgHdlRatio > 2.5;

  const p3Score = clamp(
    (shbgLow ? Math.min(40, (35 - shbg) * 2.1) : 6) +
      (faiHigh ? Math.min(30, (fai - 4.0) * 6) : 4) +
      (lipidDys ? Math.min(25, (tgHdlRatio - 2.0) * 10) : 4)
  );

  // ── 4. Adrenal Androgen Biosynthesis (HPA-Axis) ──
  const dheasHigh = dheas > 340;
  const cortisolHigh = (input.cortisol ?? 14) > 20;
  const ohpElevated = (input.ohp17 ?? 80) > 200;

  const p4Score = clamp(
    (dheasHigh ? Math.min(55, (dheas - 280) * 0.35) : 10) +
      (cortisolHigh ? 20 : 4) +
      (ohpElevated ? 25 : 0)
  );

  const adrenalVsOvarianDominance =
    dheasHigh && !cyp17a1Upreg
      ? "Adrenal-Dominant"
      : !dheasHigh && cyp17a1Upreg
        ? "Ovarian-Dominant"
        : dheasHigh && cyp17a1Upreg
          ? "Mixed"
          : "Balanced";

  const pathway_scores: PathwayScore[] = [
    {
      id: "insulin_pi3k_akt",
      name: "Insulin Signaling & PI3K/AKT",
      shortName: "Insulin / PI3K-AKT",
      score: p1Score,
      status: statusFromScore(p1Score),
      summary: irs1Dys
        ? "Serine hyperphosphorylation of IRS-1 impairs GLUT4 translocation, driving compensatory hyperinsulinemia."
        : "Insulin receptor and PI3K/AKT glucose uptake signaling appear homeostatic.",
      keyDrivers: [
        `HOMA-IR ${homaIr}`,
        `Fasting Insulin ${input.fastingInsulin} µIU/mL`,
        insrRisk ? "INSR variant" : "No INSR risk flag",
      ],
    },
    {
      id: "ovarian_steroidogenesis",
      name: "Ovarian Steroidogenesis (Theca–Granulosa)",
      shortName: "Ovarian Steroidogenesis",
      score: p2Score,
      status: statusFromScore(p2Score),
      summary: cyp17a1Upreg
        ? "Synergistic LH and insulin signaling upregulates theca CYP17A1, amplifying androgen output while granulosa CYP19A1 aromatase lags."
        : "Theca–granulosa steroidogenic conversion appears balanced.",
      keyDrivers: [
        `LH:FSH ${lhFshRatio}`,
        `Free T ${input.freeTestosterone} pg/mL`,
        dennd1aRisk ? "DENND1A variant" : "Baseline ovarian genetics",
      ],
    },
    {
      id: "hepatic_shbg_lipids",
      name: "Hepatic SHBG Synthesis & Lipid Metabolism",
      shortName: "Hepatic SHBG & Lipids",
      score: p3Score,
      status: statusFromScore(p3Score),
      summary: shbgLow || faiHigh
        ? "Hyperinsulinemia suppresses hepatic HNF4A transcription, lowering SHBG and raising bioavailable Free Androgen Index."
        : "Hepatic SHBG synthesis and TG:HDL lipid balance are within normative ranges.",
      keyDrivers: [`SHBG ${shbg} nmol/L`, `FAI ${fai}%`, `TG:HDL ${tgHdlRatio}`],
    },
    {
      id: "adrenal_hpa_axis",
      name: "Adrenal Androgen Biosynthesis (HPA-Axis)",
      shortName: "Adrenal HPA-Axis",
      score: p4Score,
      status: statusFromScore(p4Score),
      summary: dheasHigh
        ? "Elevated DHEA-S suggests adrenal zona reticularis contribution alongside or independent of ovarian androgen synthesis."
        : `Adrenal markers are within baseline limits (${adrenalVsOvarianDominance} pattern).`,
      keyDrivers: [`DHEA-S ${dheas} µg/dL`, adrenalVsOvarianDominance],
    },
  ];

  // Build Interactive Nodes
  const mkNode = (
    id: string,
    pathway: PathwayId,
    label: string,
    kind: PathwayNode["kind"],
    state: NodeState,
    x: number,
    y: number,
    measuredValue: string,
    referenceRange: string,
    snpImpact: string,
    explanation: string
  ): PathwayNode => ({
    id,
    pathway,
    label,
    kind,
    state,
    color: NODE_COLOR[state],
    x,
    y,
    measuredValue,
    referenceRange,
    snpImpact,
    explanation,
  });

  const nodes: PathwayNode[] = [
    // Pathway 1: Insulin Signaling & PI3K/AKT (top-left cluster)
    mkNode(
      "insr_gene",
      "insulin_pi3k_akt",
      "INSR / THADA",
      "gene",
      insrRisk || thadaRisk ? "bottleneck" : "homeostatic",
      70,
      65,
      hasGenomic ? `${input.snps?.INSR || "WT"} / ${input.snps?.THADA || "WT"}` : "Not uploaded",
      "Reference WT",
      snpMsg("INSR", "Modulates insulin receptor tyrosine kinase sensitivity."),
      "INSR and THADA variants alter insulin receptor affinity and beta-cell secretory demand."
    ),
    mkNode(
      "fasting_insulin",
      "insulin_pi3k_akt",
      "Fasting Insulin",
      "hormone",
      insulinHigh ? "elevated" : "homeostatic",
      220,
      65,
      `${input.fastingInsulin} µIU/mL`,
      "2.0 – 12.0 µIU/mL",
      snpMsg("THADA", "Can amplify compensatory insulin secretion."),
      insulinHigh
        ? `Elevated Fasting Insulin (${input.fastingInsulin} µIU/mL) stimulates ovarian theca CYP17A1 activity and suppresses hepatic SHBG.`
        : `Fasting Insulin (${input.fastingInsulin} µIU/mL) is within the reference range.`
    ),
    mkNode(
      "irs1_pi3k",
      "insulin_pi3k_akt",
      "IRS-1 / PI3K-AKT",
      "enzyme",
      irs1Dys ? "bottleneck" : "homeostatic",
      220,
      165,
      `HOMA-IR ${homaIr}`,
      "HOMA-IR < 1.9",
      snpMsg("INSR", "Reduced receptor autophosphorylation increases IRS-1 serine phosphorylation."),
      irs1Dys
        ? "Serine hyperphosphorylation of IRS-1 creates an enzymatic bottleneck in PI3K/AKT signaling."
        : "PI3K/AKT insulin signal transduction is proceeding normally."
    ),
    mkNode(
      "glut4_glucose",
      "insulin_pi3k_akt",
      "GLUT4 & Glucose",
      "metabolite",
      glut4Impaired ? "elevated" : "homeostatic",
      70,
      165,
      `${input.fastingGlucose} mg/dL (A1c ${hba1c}%)`,
      "70 – 99 mg/dL (<5.7%)",
      "Downstream metabolic effector",
      glut4Impaired
        ? "Impaired GLUT4 vesicle translocation slows peripheral glucose clearance."
        : "GLUT4-mediated glucose uptake is within normal metabolic limits."
    ),

    // Pathway 2: Ovarian Steroidogenesis (top-right cluster)
    mkNode(
      "lh_fsh",
      "ovarian_steroidogenesis",
      "LH : FSH Signal",
      "hormone",
      lhHigh ? "elevated" : "homeostatic",
      430,
      65,
      `LH ${input.lh} / FSH ${input.fsh} (${lhFshRatio})`,
      "Ratio ~1.0 – 1.8",
      snpMsg("LHCGR", "Alters pituitary LH receptor responsiveness in theca cells."),
      lhHigh
        ? `Elevated LH:FSH ratio (${lhFshRatio}) overdrives theca cell androgen synthesis relative to FSH-driven follicle maturation.`
        : `LH:FSH ratio (${lhFshRatio}) is balanced.`
    ),
    mkNode(
      "dennd1a_gene",
      "ovarian_steroidogenesis",
      "DENND1A / LHCGR",
      "gene",
      dennd1aRisk || lhcgrRisk || fshrRisk ? "bottleneck" : "homeostatic",
      600,
      65,
      hasGenomic ? `${input.snps?.DENND1A || "WT"}` : "Not uploaded",
      "Reference WT",
      snpMsg("DENND1A", "Upregulates theca steroidogenic gene transcription (CYP17A1)."),
      "DENND1A and LHCGR/FSHR variants sensitize ovarian theca cells to androgen overproduction."
    ),
    mkNode(
      "cyp17a1",
      "ovarian_steroidogenesis",
      "Theca CYP17A1",
      "enzyme",
      cyp17a1Upreg ? "elevated" : "homeostatic",
      430,
      165,
      `Free T ${input.freeTestosterone} pg/mL`,
      "< 50 pg/mL",
      snpMsg("DENND1A", "Directly enhances CYP17A1 17α-hydroxylase/17,20-lyase expression."),
      cyp17a1Upreg
        ? `Elevated insulin (${input.fastingInsulin} µIU/mL) and LH drive CYP17A1, converting pregnenolone/progesterone into excess androstenedione and testosterone.`
        : "Theca CYP17A1 androgen conversion is within normal bounds."
    ),
    mkNode(
      "cyp19a1",
      "ovarian_steroidogenesis",
      "Granulosa CYP19A1",
      "enzyme",
      cyp19a1Bottleneck ? "bottleneck" : "homeostatic",
      600,
      165,
      `Estradiol ${estradiol} pg/mL`,
      "30 – 150 pg/mL (Follicular)",
      snpMsg("FSHR", "Affects FSH-stimulated aromatase induction in granulosa cells."),
      cyp19a1Bottleneck
        ? "Granulosa aromatase (CYP19A1) bottleneck limits conversion of excess androgens into estradiol, contributing to follicular arrest."
        : "Granulosa aromatase conversion to estradiol appears adequate."
    ),

    // Pathway 3: Hepatic SHBG Synthesis & Lipid Metabolism (bottom-left cluster)
    mkNode(
      "hnf4a",
      "hepatic_shbg_lipids",
      "Hepatic HNF4A",
      "enzyme",
      shbgLow ? "bottleneck" : "homeostatic",
      70,
      295,
      shbgLow ? "Suppressed" : "Active",
      "Normal transcription",
      "Insulin-regulated hepatic transcription factor",
      shbgLow
        ? "Hyperinsulinemia suppresses hepatic HNF4A promoter activity, reducing SHBG gene expression."
        : "Hepatic HNF4A transcription supports healthy SHBG output."
    ),
    mkNode(
      "shbg_fai",
      "hepatic_shbg_lipids",
      "SHBG & FAI",
      "hormone",
      shbgLow || faiHigh ? "elevated" : "homeostatic",
      220,
      295,
      `SHBG ${shbg} nmol/L · FAI ${fai}%`,
      "SHBG > 30 · FAI < 4.5%",
      "Bioavailable androgen index",
      shbgLow || faiHigh
        ? `Low SHBG (${shbg} nmol/L) leaves more testosterone unbound, elevating Free Androgen Index to ${fai}%.`
        : `SHBG (${shbg} nmol/L) and FAI (${fai}%) are within normative ranges.`
    ),
    mkNode(
      "tg_hdl",
      "hepatic_shbg_lipids",
      "TG : HDL Lipids",
      "metabolite",
      lipidDys ? "elevated" : "homeostatic",
      220,
      385,
      `TG ${triglycerides} / HDL ${hdl} (${tgHdlRatio})`,
      "TG:HDL < 2.5",
      "Hepatic VLDL & insulin resistance marker",
      lipidDys
        ? `Elevated TG:HDL ratio (${tgHdlRatio}) reflects hepatic insulin resistance and VLDL overproduction.`
        : `TG:HDL ratio (${tgHdlRatio}) indicates balanced lipid metabolism.`
    ),

    // Pathway 4: Adrenal Androgen Biosynthesis (bottom-right cluster)
    mkNode(
      "hpa_acth",
      "adrenal_hpa_axis",
      "HPA-Axis / Cortisol",
      "hormone",
      cortisolHigh ? "elevated" : "homeostatic",
      430,
      295,
      `Cortisol ${input.cortisol ?? 14.0} µg/dL`,
      "6.0 – 20.0 µg/dL",
      "Adrenal stress & ACTH drive",
      cortisolHigh
        ? "Elevated cortisol/ACTH signaling can stimulate adrenal zona reticularis androgen output."
        : "HPA-axis cortisol tone is within baseline range."
    ),
    mkNode(
      "dheas_node",
      "adrenal_hpa_axis",
      "Adrenal DHEA-S",
      "metabolite",
      dheasHigh ? "elevated" : ohpElevated ? "bottleneck" : "homeostatic",
      600,
      295,
      `DHEA-S ${dheas} µg/dL`,
      "< 340 µg/dL",
      "Differentiates adrenal vs ovarian hyperandrogenism",
      dheasHigh
        ? `Elevated DHEA-S (${dheas} µg/dL) highlights an adrenal androgen component alongside ovarian steroidogenesis.`
        : `DHEA-S (${dheas} µg/dL) supports an ${adrenalVsOvarianDominance.toLowerCase()} androgen profile.`
    ),
  ];

  const edges: PathwayEdge[] = [
    { id: "e1", from: "insr_gene", to: "irs1_pi3k", pathway: "insulin_pi3k_akt", relation: "modulates", activePerturbation: insrRisk || irs1Dys },
    { id: "e2", from: "fasting_insulin", to: "irs1_pi3k", pathway: "insulin_pi3k_akt", relation: "activates", activePerturbation: insulinHigh },
    { id: "e3", from: "irs1_pi3k", to: "glut4_glucose", pathway: "insulin_pi3k_akt", relation: "activates", activePerturbation: glut4Impaired },
    // Cross-pathway: Insulin -> Ovarian CYP17A1 & Hepatic HNF4A
    { id: "e4", from: "fasting_insulin", to: "cyp17a1", pathway: "ovarian_steroidogenesis", relation: "activates", activePerturbation: insulinHigh && cyp17a1Upreg },
    { id: "e5", from: "fasting_insulin", to: "hnf4a", pathway: "hepatic_shbg_lipids", relation: "inhibits", activePerturbation: insulinHigh && shbgLow },
    // Ovarian Steroidogenesis
    { id: "e6", from: "lh_fsh", to: "cyp17a1", pathway: "ovarian_steroidogenesis", relation: "activates", activePerturbation: lhHigh },
    { id: "e7", from: "dennd1a_gene", to: "cyp17a1", pathway: "ovarian_steroidogenesis", relation: "modulates", activePerturbation: dennd1aRisk || lhcgrRisk },
    { id: "e8", from: "cyp17a1", to: "cyp19a1", pathway: "ovarian_steroidogenesis", relation: "converts", activePerturbation: cyp19a1Bottleneck },
    // Hepatic SHBG & Lipids
    { id: "e9", from: "hnf4a", to: "shbg_fai", pathway: "hepatic_shbg_lipids", relation: "activates", activePerturbation: shbgLow || faiHigh },
    { id: "e10", from: "irs1_pi3k", to: "tg_hdl", pathway: "hepatic_shbg_lipids", relation: "modulates", activePerturbation: lipidDys },
    // Adrenal HPA-Axis
    { id: "e11", from: "hpa_acth", to: "dheas_node", pathway: "adrenal_hpa_axis", relation: "activates", activePerturbation: dheasHigh || cortisolHigh },
  ];

  const bottlenecks: PathwayAnalysisResult["bottlenecks"] = [];
  if (irs1Dys) {
    bottlenecks.push({
      id: "bn-irs1",
      pathway: "Insulin Signaling & PI3K/AKT",
      title: "IRS-1 Serine Hyperphosphorylation & GLUT4 Impairment",
      severity: homaIr > 2.5 ? "High" : "Moderate",
      detail: `HOMA-IR (${homaIr}) indicates impaired PI3K/AKT glucose uptake, prompting compensatory hyperinsulinemia.`,
    });
  }
  if (cyp17a1Upreg || cyp19a1Bottleneck) {
    bottlenecks.push({
      id: "bn-ovarian",
      pathway: "Ovarian Steroidogenesis",
      title: cyp19a1Bottleneck ? "CYP17A1 Hyperactivity & CYP19A1 Aromatase Bottleneck" : "Theca CYP17A1 Upregulation",
      severity: input.freeTestosterone > 65 ? "High" : "Moderate",
      detail: `LH:FSH (${lhFshRatio}) and insulin drive excessive androgen synthesis relative to granulosa aromatization.`,
    });
  }
  if (shbgLow || faiHigh) {
    bottlenecks.push({
      id: "bn-shbg",
      pathway: "Hepatic SHBG & Lipids",
      title: "HNF4A-Mediated SHBG Suppression",
      severity: shbg < 22 ? "High" : "Moderate",
      detail: `SHBG (${shbg} nmol/L) increases free bioavailable testosterone (FAI ${fai}%).`,
    });
  }
  if (dheasHigh) {
    bottlenecks.push({
      id: "bn-adrenal",
      pathway: "Adrenal HPA-Axis",
      title: "Elevated Adrenal DHEA-S Output",
      severity: "Moderate",
      detail: `DHEA-S (${dheas} µg/dL) indicates adrenal-source hyperandrogenism to discuss with your clinician.`,
    });
  }

  const clinical_narrative = [
    `Pathway modeling identifies an ${adrenalVsOvarianDominance} profile (HOMA-IR ${homaIr}, LH:FSH ${lhFshRatio}, SHBG ${shbg} nmol/L, FAI ${fai}%).`,
    bottlenecks.length > 0
      ? `Primary pathway perturbations involve ${bottlenecks.map((b) => b.title).join("; ")}.`
      : "All modeled metabolic and steroidogenic nodes fall within baseline homeostatic bounds.",
    hasGenomic
      ? "Uploaded genomic SNP markers are overlaid on receptor and enzyme nodes."
      : "Genomic data not provided — upload .vcf to unlock SNP overlays.",
    "Educational pathway visualization only; discuss findings with a licensed clinician.",
  ].join(" ");

  return {
    pathway_scores,
    nodes,
    edges,
    bottlenecks,
    clinical_narrative,
    derived_metrics: {
      homaIr,
      lhFshRatio,
      shbg,
      fai,
      tgHdlRatio,
      adrenalVsOvarianDominance,
    },
    has_genomic_data: hasGenomic,
  };
}
