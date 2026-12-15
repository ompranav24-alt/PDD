import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ClipboardCheck, Download, FileText, HeartPulse, Info, Printer, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "@/store/AppContext";
import { useCompanion } from "@/store/CompanionContext";
import {
  FERTILITY_PATHWAYS,
  INVESTIGATION_EXPLAINERS,
  type FertilityGoal,
  type HealthRecordItem,
  type Provenance,
} from "@/lib/companionData";

export const Route = createFileRoute("/care")({
  head: () => ({ meta: [{ title: "My Care — PCOSense / PMOS" }] }),
  component: CarePage,
});

function CarePage() {
  const { userToken } = useAppContext();
  const { state, updateState, enableSampleMode } = useCompanion();

  const [newQuestion, setNewQuestion] = useState("");
  const [recKind, setRecKind] = useState<HealthRecordItem["kind"]>("test_result");
  const [recTitle, setRecTitle] = useState("");
  const [recDate, setRecDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [recDetail, setRecDetail] = useState("");
  const [recProv, setRecProv] = useState<Provenance>("user");
  const [recFollowUp, setRecFollowUp] = useState("");

  const fertilityPath = FERTILITY_PATHWAYS[state.fertilityGoal];

  const addQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    updateState((prev) => ({ ...prev, questionsToAsk: [...prev.questionsToAsk, newQuestion.trim()] }));
    setNewQuestion("");
    toast.success("Question added to your visit prep list");
  };

  const addRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recTitle.trim()) return;
    const item: HealthRecordItem = {
      id: `hr-${Date.now()}`,
      kind: recKind,
      title: recTitle.trim(),
      date: recDate,
      valueOrDetail: recDetail.trim(),
      provenance: recProv,
      followUpDate: recFollowUp || undefined,
    };
    updateState((prev) => ({ ...prev, healthRecords: [item, ...prev.healthRecords] }));
    setRecTitle("");
    setRecDetail("");
    setRecFollowUp("");
    toast.success("Added to your health record");
  };

  const downloadVisitSummary = () => {
    const lines = [
      "PCOSense / PMOS — One-Page Clinician Visit Summary (User-Controlled)",
      `Generated: ${new Date().toISOString().split("T")[0]}`,
      `Patient / Preferred Name: ${state.preferredName || "User"} ${state.pronouns ? `(${state.pronouns})` : ""}`,
      `Diagnosis Context: ${state.diagnosisStatus.replace(/_/g, " ")}`,
      `Fertility / Reproductive Goal: ${state.fertilityGoal.replace(/_/g, " ")}`,
      "",
      "1. WHAT MATTERS MOST TO ME (APPOINTMENT PRIORITY):",
      state.whatMattersMost || "(Not yet specified)",
      "",
      "2. QUESTIONS TO ASK MY CLINICIAN:",
      ...state.questionsToAsk.map((q, i) => `  ${i + 1}. ${q}`),
      "",
      "3. RECENT JOURNAL & CYCLE ENTRIES (USER-ENTERED):",
      ...state.journalEntries.slice(0, 5).map((j) => `  - ${j.date}: Flow=${j.bleedingFlow}, Energy=${j.symptoms.energy}/5, Mood=${j.symptoms.mood}/5${j.notes ? ` (${j.notes})` : ""}`),
      "",
      "4. MEDICATIONS & SUPPLEMENTS (USER-ENTERED):",
      ...state.medications.map((m) => `  - ${m.name} (${m.dose}), started ${m.startDate}`),
      "",
      "5. HEALTH RECORD ITEMS:",
      ...state.healthRecords.map((h) => `  - [${h.provenance}] ${h.date} ${h.title}: ${h.valueOrDetail}`),
      "",
      "Disclaimer: Educational visit preparation summary. Does not diagnose PCOS/PMOS or prescribe treatment.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pcosense-visit-summary.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported one-page visit summary");
  };

  const maskedClass = state.privacy.hideSensitiveContent ? "privacy-masked" : "";

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/30 pb-5 no-print">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Health Overview &amp; Visit Preparation</p>
          <h1 className="mt-1 font-display text-4xl font-medium">My Care</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Organize your health record, prioritize what matters most for short appointments, explore reproductive goal pathways, and export a one-page visit summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadVisitSummary} className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold hover:bg-glass/80 cursor-pointer">
            <Download className="inline h-3.5 w-3.5 mr-1" /> Export Summary
          </button>
          <button type="button" onClick={() => window.print()} className="rounded-pill px-5 py-2 text-xs font-semibold text-primary-foreground shadow-glow cursor-pointer" style={{ background: "var(--gradient-rose-gold)" }}>
            <Printer className="inline h-3.5 w-3.5 mr-1" /> Print / PDF One-Pager
          </button>
        </div>
      </div>

      {!userToken && !state.sampleMode && (
        <div className="glass rounded-2xl p-5 border border-primary/30 flex flex-wrap items-center justify-between gap-4 no-print">
          <p className="text-sm text-muted-foreground">Sign in or try the Sample Profile to test visit prep with example care records.</p>
          <div className="flex gap-2">
            <button type="button" onClick={enableSampleMode} className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary cursor-pointer">
              <Sparkles className="inline h-3.5 w-3.5 mr-1" /> Try Sample Profile
            </button>
            <Link to="/login" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Sign In</Link>
          </div>
        </div>
      )}

      {/* What Matters Most + Visit Prep Checklist */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 ${maskedClass}`}>
        <section className="lg:col-span-7 glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-medium">Visit Prep &amp; &ldquo;What Matters Most to Me&rdquo;</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-primary">Lead with your priority in a short appointment:</span>
            <textarea
              rows={3}
              placeholder="e.g. Most worried about daytime exhaustion and missed periods for 4 months; want to check iron, thyroid, and metabolic labs."
              value={state.whatMattersMost}
              onChange={(e) => updateState((prev) => ({ ...prev, whatMattersMost: e.target.value }))}
              className="w-full rounded-xl border border-glass-border bg-glass px-4 py-3 text-sm"
            />
          </label>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Visit Prep Checklist</p>
            {state.visitChecklist.map((item) => (
              <label key={item.id} className="flex items-center gap-3 rounded-xl bg-glass/40 border border-glass-border px-4 py-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    updateState((prev) => ({
                      ...prev,
                      visitChecklist: prev.visitChecklist.map((v) => (v.id === item.id ? { ...v, done: !v.done } : v)),
                    }))
                  }
                  className="h-4 w-4 accent-[color:var(--primary)]"
                />
                <span className={item.done ? "line-through text-muted-foreground" : ""}>{item.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Questions for My Clinician</p>
            <ul className="space-y-2">
              {state.questionsToAsk.map((q, idx) => (
                <li key={idx} className="rounded-xl bg-glass/40 border border-glass-border px-4 py-2.5 text-xs flex justify-between gap-2">
                  <span>{idx + 1}. {q}</span>
                  <button
                    type="button"
                    onClick={() => updateState((prev) => ({ ...prev, questionsToAsk: prev.questionsToAsk.filter((_, i) => i !== idx) }))}
                    className="text-muted-foreground hover:text-destructive cursor-pointer no-print"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={addQuestion} className="flex gap-2 pt-1 no-print">
              <input type="text" placeholder="Add a question for your next visit..." value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} className="flex-1 rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs" />
              <button type="submit" className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary cursor-pointer">
                <Plus className="inline h-3.5 w-3.5 mr-1" /> Add
              </button>
            </form>
          </div>
        </section>

        {/* Fertility & Reproductive Goals */}
        <section className="lg:col-span-5 glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-accent" />
            <h2 className="font-display text-2xl font-medium">Fertility &amp; Reproductive Goals</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Your goal shapes visit questions only—easy to change anytime.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["trying_to_conceive", "Trying to conceive"],
                ["avoiding_pregnancy", "Avoiding pregnancy"],
                ["undecided", "Undecided"],
                ["not_focused", "Not focused on fertility"],
              ] as [FertilityGoal, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, fertilityGoal: id }))}
                className={`rounded-xl px-3 py-2.5 text-xs font-semibold border text-left cursor-pointer ${state.fertilityGoal === id ? "bg-primary/20 border-primary text-primary" : "bg-glass border-glass-border text-muted-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-glass/50 border border-glass-border p-4 space-y-2">
            <h3 className="font-display text-lg font-medium">{fertilityPath.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{fertilityPath.summary}</p>
            <p className="text-[11px] font-semibold text-primary pt-1">Suggested Appointment Prompts:</p>
            <ul className="list-disc pl-4 space-y-1 text-xs">
              {fertilityPath.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <p className="text-[11px] text-amber bg-amber/10 border border-amber/30 rounded-lg p-2.5 mt-2">
              Safety Note: {fertilityPath.safetyNote}
            </p>
          </div>
        </section>
      </div>

      {/* User-controlled Health Record + Common Investigations */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 ${maskedClass}`}>
        <section className="lg:col-span-7 glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-medium">User-Controlled Health Record</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Track diagnoses, test dates/results, allergies, and care plans with explicit source labels (User-Entered vs Clinician-Confirmed).
          </p>

          <form onSubmit={addRecord} className="rounded-xl bg-glass/30 border border-glass-border p-4 space-y-3 no-print">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={recKind} onChange={(e) => setRecKind(e.target.value as HealthRecordItem["kind"])} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs">
                <option value="diagnosis">Diagnosis</option>
                <option value="test_result">Test Date / Result</option>
                <option value="allergy">Allergy</option>
                <option value="care_plan">Care Plan &amp; Follow-Up</option>
              </select>
              <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
              <select value={recProv} onChange={(e) => setRecProv(e.target.value as Provenance)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs">
                <option value="user">User-Entered</option>
                <option value="clinician_confirmed">Clinician-Confirmed</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" placeholder="Title (e.g. HbA1c, Allergy, Care Plan)" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" required />
              <input type="date" placeholder="Follow-up date" value={recFollowUp} onChange={(e) => setRecFollowUp(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" title="Optional follow-up date" />
            </div>
            <input type="text" placeholder="Result value, notes, or clinician context..." value={recDetail} onChange={(e) => setRecDetail(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
            <button type="submit" className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-1.5 text-xs font-semibold text-primary cursor-pointer">
              Add Health Record Item
            </button>
          </form>

          <div className="space-y-3">
            {state.healthRecords.length === 0 && (
              <p className="text-xs text-muted-foreground">No health record entries yet.</p>
            )}
            {state.healthRecords.map((item) => (
              <div key={item.id} className="rounded-xl bg-glass/40 border border-glass-border p-4 flex flex-wrap justify-between gap-2 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{item.title}</span>
                    <span className="rounded-pill bg-secondary px-2 py-0.5 text-[10px] uppercase">{item.kind.replace("_", " ")}</span>
                    <span className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${item.provenance === "clinician_confirmed" ? "bg-mint/20 text-mint" : "bg-primary/15 text-primary"}`}>
                      {item.provenance === "clinician_confirmed" ? "Clinician-Confirmed" : "User-Entered"}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1">{item.date} — {item.valueOrDetail}</p>
                  {item.followUpDate && <p className="text-primary mt-0.5">Follow-up target: {item.followUpDate}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => updateState((prev) => ({ ...prev, healthRecords: prev.healthRecords.filter((r) => r.id !== item.id) }))}
                  className="text-destructive hover:underline self-start no-print cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Common Investigations & Terms Explainers */}
        <section className="lg:col-span-5 glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-accent" />
            <h2 className="font-display text-2xl font-medium">Common Investigations Explained</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Your clinician interprets every lab and scan in context—isolated numbers in an app cannot diagnose PCOS/PMOS.
          </p>
          <div className="space-y-3">
            {INVESTIGATION_EXPLAINERS.map((ex) => (
              <div key={ex.term} className="rounded-xl bg-glass/40 border border-glass-border p-3.5 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-primary">{ex.term}</span>
                  <span className="text-[10px] uppercase text-muted-foreground">{ex.category}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{ex.explainer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
