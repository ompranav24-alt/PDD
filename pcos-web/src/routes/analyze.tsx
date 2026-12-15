import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Dna, TestTube, Syringe, Upload, Check, Sliders, FileText, AlertTriangle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { useAppContext } from "@/store/AppContext";
import { fetchAnalysis, uploadMedicalReport } from "@/services/api";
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
  const { setReport, userToken, userProfile } = useAppContext();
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
      const payload = {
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
        has_ins_mut: hasInsMut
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
