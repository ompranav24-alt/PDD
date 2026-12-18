import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Dna, TestTube, Syringe, Upload, Check, Sliders, FileText, AlertTriangle, GitBranch, ChevronDown } from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { Reveal } from "@/components/Reveal";
import { useAppContext } from "@/store/AppContext";
import { fetchAnalysis, uploadMedicalReport, extractMultiOmicsFromReport } from "@/services/api";
import { runPathwayEngine } from "@/lib/pathwayEngine";
import { predictPcosMlLocal, extractMlInsightsFromReport } from "@/lib/mlPredictor";
import { MlModelInsightsCard } from "@/components/MlModelInsightsCard";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/analyze")({
  head: () => ({ meta: [{ title: "Analyze — PCOSense" }] }),
  component: AnalyzePage,
});

const cards = [
  { id: "genomic", Icon: Dna, title: "Genomic File", hint: ".vcf / 23andMe raw", color: "var(--gradient-rose-gold)" },
  { id: "blood", Icon: TestTube, title: "Blood Report", hint: "PDF / image / values", color: "var(--gradient-amber)" },
  { id: "hormone", Icon: Syringe, title: "Hormone Panel", hint: "Estradiol / SHBG / FAI", color: "var(--gradient-mint)" },
] as const;

const stages = ["Reading File Data", "Extracting Markers", "Scoring Risk Metrics", "Generating Report Bundle"];

function AnalyzePage() {
  const { report, setReport, userToken, userProfile } = useAppContext();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"upload" | "manual">("upload");
  const [invalidReportError, setInvalidReportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stateful Manual Inputs
  const [patientName, setPatientName] = useState(userProfile?.name || "Patient");
  const [patientAge, setPatientAge] = useState(28);
  const [cycleDay, setCycleDay] = useState(14);
  const [cyclePhase, setCyclePhase] = useState("Follicular");
  const [lh, setLh] = useState(5.0);
  const [fsh, setFsh] = useState(5.0);
  const [freeTestosterone, setFreeTestosterone] = useState(30.0);
  const [fastingInsulin, setFastingInsulin] = useState(5.0);
  const [fastingGlucose, setFastingGlucose] = useState(80.0);
  const [vitaminD, setVitaminD] = useState(30.0);
  const [hasFshrMut, setHasFshrMut] = useState(false);
  const [hasInsMut, setHasInsMut] = useState(false);
  const [showExtendedOmics, setShowExtendedOmics] = useState(false);
  const [shbg, setShbg] = useState("");
  const [totalTestosterone, setTotalTestosterone] = useState("");
  const [hba1c, setHba1c] = useState("");
  const [triglycerides, setTriglycerides] = useState("");
  const [hdl, setHdl] = useState("");
  const [dheas, setDheas] = useState("");
  const [estradiol, setEstradiol] = useState("");
  const [hasThadaMut, setHasThadaMut] = useState(false);
  const [hasDennd1aMut, setHasDennd1aMut] = useState(false);
  const [hasLhcgrMut, setHasLhcgrMut] = useState(false);

  const pathwayPreview = useMemo(() => {
    if (activeTab === "upload" && report) {
      return runPathwayEngine(extractMultiOmicsFromReport(report));
    }
    const snpGenotypes: Record<string, string> = {};
    if (hasInsMut) snpGenotypes.INSR = "CT (Risk)";
    if (hasFshrMut) snpGenotypes.FSHR = "AG (Risk)";
    if (hasThadaMut) snpGenotypes.THADA = "AC (Risk)";
    if (hasDennd1aMut) snpGenotypes.DENND1A = "AG (Risk)";
    if (hasLhcgrMut) snpGenotypes.LHCGR = "CT (Risk)";
    return runPathwayEngine({
      lh: Number(lh) || 5.0,
      fsh: Number(fsh) || 5.0,
      freeTestosterone: Number(freeTestosterone) || 30.0,
      fastingInsulin: Number(fastingInsulin) || 5.0,
      fastingGlucose: Number(fastingGlucose) || 80.0,
      shbg: shbg ? Number(shbg) : undefined,
      totalTestosterone: totalTestosterone ? Number(totalTestosterone) : undefined,
      hba1c: hba1c ? Number(hba1c) : undefined,
      triglycerides: triglycerides ? Number(triglycerides) : undefined,
      hdl: hdl ? Number(hdl) : undefined,
      dheas: dheas ? Number(dheas) : undefined,
      estradiol: estradiol ? Number(estradiol) : undefined,
      hasFshrMut,
      hasInsMut,
      snpGenotypes: Object.keys(snpGenotypes).length > 0 ? snpGenotypes : undefined,
    });
  }, [
    activeTab, report, lh, fsh, freeTestosterone, fastingInsulin, fastingGlucose,
    shbg, totalTestosterone, hba1c, triglycerides, hdl, dheas, estradiol,
    hasFshrMut, hasInsMut, hasThadaMut, hasDennd1aMut, hasLhcgrMut,
  ]);

  const mlPreview = useMemo(() => {
    if (activeTab === "upload" && report) {
      return extractMlInsightsFromReport(report);
    }
    return predictPcosMlLocal({
      patientAge: Number(patientAge) || 28,
      lh: Number(lh) || 5.0,
      fsh: Number(fsh) || 5.0,
      freeTestosterone: Number(freeTestosterone) || 30.0,
      fastingInsulin: Number(fastingInsulin) || 5.0,
      fastingGlucose: Number(fastingGlucose) || 80.0,
      vitaminD: Number(vitaminD) || 30.0,
      cycleDay: Number(cycleDay) || 14,
      hasFshrMut,
      hasInsMut,
    });
  }, [
    activeTab, report, patientAge, lh, fsh, freeTestosterone,
    fastingInsulin, fastingGlucose, vitaminD, cycleDay, hasFshrMut, hasInsMut,
  ]);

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

  // Handle PDF/Image upload to backend
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    // Trigger visual analysis loader checklist
    setProgress(0);
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (i < stages.length) {
        setProgress(i);
      }
    }, 750);

    try {
      const liveReport = await uploadMedicalReport(file);
      setReport(liveReport);
      toast.success("Medical report analyzed successfully ✨");
      
      setTimeout(() => {
        clearInterval(t);
        setProgress(null);
        navigate({ to: "/report" });
      }, 1800);
    } catch (err: any) {
      clearInterval(t);
      setProgress(null);
      if (err.code === "INVALID_PCOS_REPORT") {
        setInvalidReportError(err.message);
      } else {
        toast.error(err.message || "Failed to analyze document. Verify backend is running with GEMINI_API_KEY.");
      }
      console.error(err);
    }
  };

  const startManualAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProgress(0);
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (i < stages.length) {
        setProgress(i);
      }
    }, 700);

    try {
      const snpGenotypes: Record<string, string> = {};
      if (hasInsMut) snpGenotypes.INSR = "CT (Risk)";
      if (hasFshrMut) snpGenotypes.FSHR = "AG (Risk)";
      if (hasThadaMut) snpGenotypes.THADA = "AC (Risk)";
      if (hasDennd1aMut) snpGenotypes.DENND1A = "AG (Risk)";
      if (hasLhcgrMut) snpGenotypes.LHCGR = "CT (Risk)";

      const payload: Record<string, unknown> = {
        patient_name: patientName,
        patient_age: Number(patientAge),
        cycle_day: Number(cycleDay),
        cycle_phase: cyclePhase,
        lh: Number(lh),
        fsh: Number(fsh),
        free_testosterone: Number(freeTestosterone),
        fasting_insulin: Number(fastingInsulin),
        fasting_glucose: Number(fastingGlucose),
        vitamin_d: Number(vitaminD),
        has_fshr_mut: hasFshrMut,
        has_ins_mut: hasInsMut,
        ...(shbg ? { shbg: Number(shbg) } : {}),
        ...(totalTestosterone ? { total_testosterone: Number(totalTestosterone) } : {}),
        ...(hba1c ? { hba1c: Number(hba1c) } : {}),
        ...(triglycerides ? { triglycerides: Number(triglycerides) } : {}),
        ...(hdl ? { hdl: Number(hdl) } : {}),
        ...(dheas ? { dheas: Number(dheas) } : {}),
        ...(estradiol ? { estradiol: Number(estradiol) } : {}),
        ...(Object.keys(snpGenotypes).length > 0 ? { snp_genotypes: snpGenotypes } : {}),
      };

      const liveReport = await fetchAnalysis(payload);
      setReport(liveReport);
      toast.success("Lab metrics analyzed successfully ✨");

      setTimeout(() => {
        clearInterval(t);
        setProgress(null);
        navigate({ to: "/report" });
      }, 2000);
    } catch (err: any) {
      clearInterval(t);
      setProgress(null);
      toast.error(err.message || "Failed to contact calculation engine.");
      console.error(err);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Step 1</p>
        <h1 className="mt-1 font-display text-4xl font-medium">Analyze Lab Metrics</h1>
        <p className="mt-2 text-sm text-muted-foreground">Upload a medical lab scan or enter your values manually to calculate your PCOS risk score.</p>
      </Reveal>

      {/* Tabs */}
      <Reveal delay={0.1}>
        <div className="glass max-w-md mt-8 flex rounded-pill p-1">
          <button
            onClick={() => setActiveTab("upload")}
            className="relative flex-1 rounded-pill py-3 text-xs font-semibold cursor-pointer transition flex items-center justify-center gap-1.5"
          >
            {activeTab === "upload" && (
              <motion.span
                layoutId="analyze-tab-pill"
                className="absolute inset-0 rounded-pill"
                style={{ background: "var(--gradient-rose-gold)" }}
                transition={{ type: "spring", stiffness: 450, damping: 30 }}
              />
            )}
            <span className="relative flex items-center gap-1.5" style={{ color: activeTab === "upload" ? "var(--primary-foreground)" : "var(--muted-foreground)" }}>
              <FileText className="h-3.5 w-3.5" /> Upload Document
            </span>
          </button>
          <button
            onClick={() => setActiveTab("manual")}
            className="relative flex-1 rounded-pill py-3 text-xs font-semibold cursor-pointer transition flex items-center justify-center gap-1.5"
          >
            {activeTab === "manual" && (
              <motion.span
                layoutId="analyze-tab-pill"
                className="absolute inset-0 rounded-pill"
                style={{ background: "var(--gradient-rose-gold)" }}
                transition={{ type: "spring", stiffness: 450, damping: 30 }}
              />
            )}
            <span className="relative flex items-center gap-1.5" style={{ color: activeTab === "manual" ? "var(--primary-foreground)" : "var(--muted-foreground)" }}>
              <Sliders className="h-3.5 w-3.5" /> Manual Lab Entry
            </span>
          </button>
        </div>
      </Reveal>

      {/* Tab Panels */}
      <div className="mt-10">
        <AnimatePresence mode="wait">
          {activeTab === "upload" ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Side: Upload Box */}
              <div className="lg:col-span-6">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-glass-border bg-glass/40 text-center cursor-pointer transition hover:bg-glass/60 hover:border-primary/50"
                >
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    className="mb-4 grid h-14 w-14 place-items-center rounded-pill shadow-lg"
                    style={{ background: "var(--gradient-rose-gold)" }}
                  >
                    <Upload className="h-6 w-6 text-primary-foreground" />
                  </motion.div>
                  <p className="font-display text-xl">Upload Medical Scan</p>
                  <p className="text-xs text-muted-foreground mt-2 max-w-xs px-4">
                    Drag and drop your hormone blood labs or PDF scans here. We'll extract values automatically using Gemini.
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="application/pdf,image/*,.txt,.csv,.json,.vcf"
                    hidden
                  />
                </div>
              </div>

              {/* Right Side: Information Cards */}
              <div className="lg:col-span-6 space-y-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Supported Data Sources</h2>
                <div className="space-y-3">
                  {cards.map((c, i) => (
                    <motion.button
                      key={c.id}
                      onClick={() => setOpen(open === c.id ? null : c.id)}
                      whileTap={{ scale: 0.99 }}
                      className="glass shadow-card w-full overflow-hidden rounded-xl p-5 text-left border border-glass-border cursor-pointer transition hover:bg-glass/80"
                    >
                      <div className="flex items-center gap-4">
                        <div className="grid h-11 w-11 place-items-center rounded-md shrink-0" style={{ background: c.color }}>
                          <c.Icon className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-display text-lg leading-tight">{c.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{c.hint}</p>
                        </div>
                      </div>
                      <AnimatePresence>
                        {open === c.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <p className="mt-4 text-xs md:text-sm text-muted-foreground leading-relaxed">
                              {c.id === "genomic" && "We scan SNPs in FSHR, LHCGR, DENND1A, THADA, YAP1, CYP11A1, AMH & INSR — mapped to insulin, androgen and folliculogenesis pathways."}
                              {c.id === "blood" && "Fasting glucose, HbA1c, insulin, HOMA-IR, LH, FSH, AMH, testosterone, DHEA-S, prolactin, TSH, Vit D — flagged by severity."}
                              {c.id === "hormone" && "Estradiol, Day-21 progesterone, SHBG and FAI mapped to Rotterdam phenotype A/B/C/D."}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="manual"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <form onSubmit={startManualAnalysis} className="glass shadow-card rounded-2xl border border-glass-border p-6 md:p-8 space-y-6">
                <h3 className="font-display text-2xl border-b border-border/10 pb-3">Input Lab Values Manually</h3>
                
                {/* Patient basics */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <label className="block col-span-1 md:col-span-2">
                    <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Patient Name</span>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={e => setPatientName(e.target.value)}
                      className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Age</span>
                    <input
                      type="number"
                      required
                      min="1"
                      max="120"
                      value={patientAge}
                      onChange={e => setPatientAge(Number(e.target.value))}
                      className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Cycle Day</span>
                    <input
                      type="number"
                      required
                      min="1"
                      max="45"
                      value={cycleDay}
                      onChange={e => setCycleDay(Number(e.target.value))}
                      className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                    />
                  </label>
                </div>

                {/* Hormones */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-primary">Hormone Panel</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">LH (mIU/mL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={lh}
                        onChange={e => setLh(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">FSH (mIU/mL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={fsh}
                        onChange={e => setFsh(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Free Testosterone (pg/mL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={freeTestosterone}
                        onChange={e => setFreeTestosterone(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Cycle Phase</span>
                      <select
                        value={cyclePhase}
                        onChange={e => setCyclePhase(e.target.value)}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      >
                        <option value="Menstrual">Menstrual</option>
                        <option value="Follicular">Follicular</option>
                        <option value="Ovulatory">Ovulatory</option>
                        <option value="Luteal">Luteal</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Metabolic & Blood work */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">Metabolic Panel</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Fasting Insulin (µIU/mL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={fastingInsulin}
                        onChange={e => setFastingInsulin(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Fasting Glucose (mg/dL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={fastingGlucose}
                        onChange={e => setFastingGlucose(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-muted-foreground font-medium mb-1.5 ml-1 block">Vitamin D (ng/mL)</span>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={vitaminD}
                        onChange={e => setVitaminD(Number(e.target.value))}
                        className="w-full rounded-xl border border-glass-border bg-glass px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/60 transition"
                      />
                    </label>
                  </div>
                </div>

                {/* Genomics */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-mint">Genomic Markers</h4>
                  <div className="flex flex-wrap gap-6 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-xs md:text-sm text-muted-foreground hover:text-foreground transition">
                      <input
                        type="checkbox"
                        checked={hasFshrMut}
                        onChange={e => setHasFshrMut(e.target.checked)}
                        className="h-4 w-4 rounded border-glass-border bg-glass accent-[color:var(--primary)]"
                      />
                      FSHR gene mutation variant detected
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs md:text-sm text-muted-foreground hover:text-foreground transition">
                      <input
                        type="checkbox"
                        checked={hasInsMut}
                        onChange={e => setHasInsMut(e.target.checked)}
                        className="h-4 w-4 rounded border-glass-border bg-glass accent-[color:var(--primary)]"
                      />
                      INS gene mutation variant detected
                    </label>
                  </div>
                </div>

                {/* Extended Multi-Omics & SNP Overlay (Optional) */}
                <div className="border-t border-border/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowExtendedOmics((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-xl border border-glass-border bg-glass px-4 py-3 text-left text-xs font-semibold text-foreground cursor-pointer hover:bg-glass/80"
                  >
                    <span className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-primary" />
                      Extended Multi-Omics &amp; SNP Overlay (Optional — SHBG, HbA1c, Lipids, DHEA-S, SNPs)
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showExtendedOmics ? "rotate-180" : ""}`} />
                  </button>
                  {showExtendedOmics && (
                    <div className="mt-4 space-y-4 rounded-xl border border-glass-border/60 bg-background/40 p-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">SHBG (nmol/L)</span>
                          <input type="number" step="0.1" placeholder="e.g. 24" value={shbg} onChange={(e) => setShbg(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">Total Testosterone (ng/dL)</span>
                          <input type="number" step="0.1" placeholder="e.g. 64" value={totalTestosterone} onChange={(e) => setTotalTestosterone(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">HbA1c (%)</span>
                          <input type="number" step="0.1" placeholder="e.g. 5.8" value={hba1c} onChange={(e) => setHba1c(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">Estradiol (pg/mL)</span>
                          <input type="number" step="0.1" placeholder="e.g. 48" value={estradiol} onChange={(e) => setEstradiol(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">Triglycerides (mg/dL)</span>
                          <input type="number" step="1" placeholder="e.g. 165" value={triglycerides} onChange={(e) => setTriglycerides(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">HDL (mg/dL)</span>
                          <input type="number" step="1" placeholder="e.g. 42" value={hdl} onChange={(e) => setHdl(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-muted-foreground mb-1 block">DHEA-S (µg/dL)</span>
                          <input type="number" step="1" placeholder="e.g. 240" value={dheas} onChange={(e) => setDheas(e.target.value)} className="w-full bg-glass border border-glass-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-primary" />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-4 pt-1">
                        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                          <input type="checkbox" checked={hasThadaMut} onChange={(e) => setHasThadaMut(e.target.checked)} className="accent-primary" />
                          THADA (rs13429458)
                        </label>
                        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                          <input type="checkbox" checked={hasDennd1aMut} onChange={(e) => setHasDennd1aMut(e.target.checked)} className="accent-primary" />
                          DENND1A (rs2479106)
                        </label>
                        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                          <input type="checkbox" checked={hasLhcgrMut} onChange={(e) => setHasLhcgrMut(e.target.checked)} className="accent-primary" />
                          LHCGR (rs13405728)
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full rounded-pill py-4 text-sm font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                    style={{ background: "var(--gradient-rose-gold)" }}
                  >
                    Run Diagnostics Analysis
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pathway Dysregulation Summary Preview Card */}
        <section className="mt-8 rounded-2xl border border-[#362146] bg-[#23142E]/90 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#F48FB1]">Step 2 Output Preview · Multi-Omics Engine</p>
              <h2 className="font-display text-xl font-medium text-foreground mt-0.5">Pathway Dysregulation Summary</h2>
            </div>
            <span className="rounded-pill border border-[#362146] bg-[#1A0E22] px-3 py-1 text-[11px] text-muted-foreground">
              HOMA-IR {pathwayPreview.derived_metrics.homa_ir} · LH:FSH {pathwayPreview.derived_metrics.lh_fsh_ratio} ·{" "}
              {pathwayPreview.has_genomic_data ? "SNP Overlay Active" : "Biochemical Mode"}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pathwayPreview.pathway_scores.map((ps) => {
              const badgeColor =
                ps.status === "Dysregulated"
                  ? "text-[#F48FB1] border-[#F48FB1]/40 bg-[#F48FB1]/10"
                  : ps.status === "Borderline"
                  ? "text-[#FFB74D] border-[#FFB74D]/40 bg-[#FFB74D]/10"
                  : "text-[#4DB6AC] border-[#4DB6AC]/40 bg-[#4DB6AC]/10";
              return (
                <div key={ps.id} className="rounded-xl border border-[#362146] bg-[#1A0E22] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground truncate">{ps.shortName}</p>
                    <span className={`rounded-pill border px-2 py-0.5 text-[10px] font-semibold ${badgeColor}`}>
                      {ps.status}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-2xl font-medium">{ps.score}%</span>
                    <span className="text-[11px] text-muted-foreground">dysregulation</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#2B1938] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${ps.score}%`,
                        backgroundColor:
                          ps.status === "Dysregulated" ? "#F48FB1" : ps.status === "Borderline" ? "#FFB74D" : "#4DB6AC",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {pathwayPreview.bottlenecks.length > 0 && (
            <p className="text-xs text-muted-foreground">
              <strong className="text-[#FFB74D]">Primary Bottleneck:</strong> {pathwayPreview.bottlenecks[0].title} —{" "}
              {pathwayPreview.bottlenecks[0].mechanism}
            </p>
          )}
        </section>

        {/* Trained ML Clinical Dataset Prediction Preview */}
        <section className="mt-6">
          <MlModelInsightsCard insights={mlPreview} compact />
        </section>
      </div>

      {/* Progress Overlay */}
      <AnimatePresence>
        {progress !== null && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-background/85 backdrop-blur-md"
          >
            <div className="glass shadow-card w-[88%] max-w-sm rounded-2xl p-8 border border-glass-border">
              <h3 className="font-display text-2xl mb-2">Analyzing Labs…</h3>
              <p className="text-xs text-muted-foreground mb-6">Running clinical prediction calculators in real-time.</p>
              <div className="space-y-4">
                {stages.map((s, i) => {
                  const done = i < progress;
                  const active = i === progress;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <motion.div
                        animate={active ? { scale: [1, 1.15, 1] } : {}}
                        transition={{ duration: 0.8, repeat: Infinity }}
                        className="grid h-8 w-8 place-items-center rounded-pill"
                        style={{
                          background: done || active ? "var(--gradient-rose-gold)" : "var(--glass)",
                          opacity: done || active ? 1 : 0.5,
                        }}
                      >
                        {done ? <Check className="h-4 w-4 text-primary-foreground" /> : <span className="text-xs text-primary-foreground font-semibold">{i + 1}</span>}
                      </motion.div>
                      <span className={`text-sm ${done || active ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AlertDialog open={invalidReportError !== null} onOpenChange={(open) => { if (!open) setInvalidReportError(null); }}>
        <AlertDialogContent className="glass border-glass-border rounded-3xl max-w-md p-6 text-center md:text-left">
          <AlertDialogHeader>
            <div className="mx-auto md:mx-0 grid h-12 w-12 place-items-center rounded-full bg-destructive/10 border border-destructive/20 mb-3 text-destructive">
              <AlertTriangle className="h-6 w-6 animate-pulse" />
            </div>
            <AlertDialogTitle className="font-display text-2xl text-foreground">Invalid Document</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground text-sm leading-relaxed mt-2">
              {invalidReportError}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 flex justify-end">
            <AlertDialogAction
              onClick={() => setInvalidReportError(null)}
              className="rounded-pill px-6 py-2.5 text-xs font-semibold text-primary-foreground shadow-glow cursor-pointer transition hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: "var(--gradient-rose-gold)" }}
            >
              Okay, Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
