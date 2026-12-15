import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Calendar, Plus, Pill, Stethoscope, Edit3, Trash2, Clock, Sparkles, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "@/store/AppContext";
import { useCompanion } from "@/store/CompanionContext";
import type { BleedingFlow, CareAnnotation, JournalEntry, MedicationLog, Provenance, SymptomDomainRatings } from "@/lib/companionData";

export const Route = createFileRoute("/track")({
  head: () => ({ meta: [{ title: "Track — PCOSense / PMOS" }] }),
  component: TrackPage,
});

const DEFAULT_SYMPTOMS: SymptomDomainRatings = {
  acneOilySkin: 1,
  unwantedHairGrowth: 1,
  scalpHairChanges: 1,
  pelvicDiscomfort: 1,
  energy: 3,
  sleepQuality: 3,
  mood: 3,
  appetite: 3,
  sexualWellbeing: 3,
};

const SYMPTOM_LABELS: { key: keyof SymptomDomainRatings; label: string }[] = [
  { key: "acneOilySkin", label: "Acne / oily skin" },
  { key: "unwantedHairGrowth", label: "Unwanted hair growth" },
  { key: "scalpHairChanges", label: "Scalp hair changes" },
  { key: "pelvicDiscomfort", label: "Pelvic discomfort" },
  { key: "energy", label: "Energy level" },
  { key: "sleepQuality", label: "Sleep quality" },
  { key: "mood", label: "Mood" },
  { key: "appetite", label: "Appetite" },
  { key: "sexualWellbeing", label: "Sexual wellbeing" },
];

function TrackPage() {
  const { userToken } = useAppContext();
  const { state, updateState, enableSampleMode } = useCompanion();
  const [viewMode, setViewMode] = useState<"timeline" | "calendar">("timeline");

  // Journal entry form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bleedingFlow, setBleedingFlow] = useState<BleedingFlow>("none");
  const [cycleLengthNote, setCycleLengthNote] = useState("");
  const [missedOrIrregular, setMissedOrIrregular] = useState(false);
  const [symptoms, setSymptoms] = useState<SymptomDomainRatings>(DEFAULT_SYMPTOMS);
  const [triggers, setTriggers] = useState("");
  const [localPhotoLabel, setLocalPhotoLabel] = useState("");
  const [notes, setNotes] = useState("");

  // Medication form state
  const [medName, setMedName] = useState("");
  const [medDose, setMedDose] = useState("");
  const [medStart, setMedStart] = useState(() => new Date().toISOString().split("T")[0]);
  const [medStop, setMedStop] = useState("");
  const [medReminder, setMedReminder] = useState("08:30");
  const [medDiscreet, setMedDiscreet] = useState(true);
  const [medEffect, setMedEffect] = useState("");

  // Clinician visit / lab / treatment annotation form
  const [annDate, setAnnDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [annType, setAnnType] = useState<CareAnnotation["type"]>("visit");
  const [annTitle, setAnnTitle] = useState("");
  const [annDetail, setAnnDetail] = useState("");
  const [annProv, setAnnProv] = useState<Provenance>("user");

  if (!userToken && !state.sampleMode) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-16 text-center">
        <div className="glass shadow-card rounded-3xl p-8 border border-glass-border space-y-4">
          <Lock className="h-8 w-8 text-primary mx-auto" />
          <h1 className="font-display text-3xl font-medium">Cycle &amp; Symptom Journal</h1>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            Sign in to keep your personal journal private, or explore with a pre-filled Sample Profile before entering any sensitive health data.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/login" className="rounded-pill px-6 py-2.5 text-sm font-semibold text-primary-foreground" style={{ background: "var(--gradient-rose-gold)" }}>
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => { enableSampleMode(); toast.success("Sample Profile activated"); }}
              className="rounded-pill border border-glass-border bg-glass px-6 py-2.5 text-sm font-semibold hover:bg-glass/80 cursor-pointer"
            >
              <Sparkles className="inline h-4 w-4 mr-1 text-primary" /> Try Sample Profile
            </button>
          </div>
        </div>
      </main>
    );
  }

  const saveJournalEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    if (editingId) {
      updateState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((item) =>
          item.id === editingId
            ? {
                ...item,
                date,
                bleedingFlow,
                cycleLengthNote: cycleLengthNote ? Number(cycleLengthNote) : undefined,
                missedOrIrregular,
                symptoms,
                triggers,
                localPhotoLabel: localPhotoLabel.trim() || undefined,
                notes,
                updatedAt: nowIso,
                editHistory: [...item.editHistory, { editedAt: nowIso, summary: `Updated entry (${bleedingFlow})` }],
              }
            : item
        ),
      }));
      setEditingId(null);
      toast.success("Journal entry updated");
    } else {
      const entry: JournalEntry = {
        id: `j-${Date.now()}`,
        date,
        bleedingFlow,
        cycleLengthNote: cycleLengthNote ? Number(cycleLengthNote) : undefined,
        missedOrIrregular,
        symptoms,
        triggers,
        localPhotoLabel: localPhotoLabel.trim() || undefined,
        notes,
        updatedAt: nowIso,
        editHistory: [],
      };
      updateState((prev) => ({ ...prev, journalEntries: [entry, ...prev.journalEntries] }));
      toast.success("Entry saved to your journal");
    }
    setNotes("");
    setTriggers("");
    setLocalPhotoLabel("");
  };

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setBleedingFlow(entry.bleedingFlow);
    setCycleLengthNote(entry.cycleLengthNote ? String(entry.cycleLengthNote) : "");
    setMissedOrIrregular(entry.missedOrIrregular);
    setSymptoms(entry.symptoms);
    setTriggers(entry.triggers);
    setLocalPhotoLabel(entry.localPhotoLabel || "");
    setNotes(entry.notes);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteEntry = (id: string) => {
    updateState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((j) => j.id !== id),
    }));
    toast.success("Journal entry deleted");
  };

  const addMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    const item: MedicationLog = {
      id: `med-${Date.now()}`,
      name: medName.trim(),
      dose: medDose.trim() || "As directed by clinician",
      startDate: medStart,
      stopDate: medStop || undefined,
      reminderTime: medReminder || undefined,
      discreetReminder: medDiscreet,
      perceivedEffects: medEffect.trim(),
      provenance: "user",
    };
    updateState((prev) => ({ ...prev, medications: [item, ...prev.medications] }));
    setMedName("");
    setMedDose("");
    setMedStop("");
    setMedEffect("");
    toast.success("Medication / supplement logged (user-entered)");
  };

  const addAnnotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim()) return;
    const ann: CareAnnotation = {
      id: `ann-${Date.now()}`,
      date: annDate,
      type: annType,
      title: annTitle.trim(),
      detail: annDetail.trim(),
      provenance: annProv,
    };
    updateState((prev) => ({ ...prev, annotations: [ann, ...prev.annotations] }));
    setAnnTitle("");
    setAnnDetail("");
    toast.success("Care timeline annotation saved");
  };

  const maskedClass = state.privacy.hideSensitiveContent ? "privacy-masked" : "";

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/30 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Cycle &amp; Symptom Journal</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Track</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Every tracker is optional. Record cycle dates, flow, symptoms, medications, and clinician visits to spot personal patterns over time—never to self-diagnose.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            className={`rounded-pill px-4 py-2 text-xs font-semibold border cursor-pointer ${viewMode === "timeline" ? "bg-primary text-primary-foreground border-primary" : "bg-glass border-glass-border text-muted-foreground"}`}
          >
            Timeline View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`rounded-pill px-4 py-2 text-xs font-semibold border cursor-pointer ${viewMode === "calendar" ? "bg-primary text-primary-foreground border-primary" : "bg-glass border-glass-border text-muted-foreground"}`}
          >
            <Calendar className="inline h-3.5 w-3.5 mr-1" /> Calendar View
          </button>
        </div>
      </div>

      {/* Top Grid: Daily Cycle & Symptom Log + Medication / Visit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={saveJournalEntry} className="lg:col-span-7 glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium">
              {editingId ? "Edit Journal Entry" : "Log Cycle & Symptoms"}
            </h2>
            <span className="text-[10px] uppercase tracking-wider rounded-pill bg-primary/15 text-primary px-3 py-1 font-semibold">
              User-Entered · Optional
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs text-muted-foreground block mb-1">Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="text-xs text-muted-foreground block mb-1">Bleeding &amp; Flow</span>
              <select value={bleedingFlow} onChange={(e) => setBleedingFlow(e.target.value as BleedingFlow)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm">
                <option value="none">None</option>
                <option value="spotting">Spotting</option>
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="heavy">Heavy</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-muted-foreground block mb-1">Cycle Length (days, optional)</span>
              <input type="number" min="15" max="180" placeholder="e.g. 36" value={cycleLengthNote} onChange={(e) => setCycleLengthNote(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm" />
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <input type="checkbox" checked={missedOrIrregular} onChange={(e) => setMissedOrIrregular(e.target.checked)} className="h-4 w-4 accent-[color:var(--primary)]" />
            Mark as missed or irregular period (remember: irregular cycles do not prevent pregnancy)
          </label>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Optional Symptom &amp; Wellbeing Domains (1 = Low / Mild, 5 = High / Strong)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SYMPTOM_LABELS.map(({ key, label }) => (
                <div key={key} className="rounded-xl bg-glass/40 border border-glass-border p-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span>{label}</span>
                    <span className="font-semibold text-primary">{symptoms[key]}/5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={symptoms[key]}
                    onChange={(e) => setSymptoms((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                    className="w-full accent-[color:var(--primary)]"
                    aria-label={label}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs text-muted-foreground block mb-1">Context / Possible Triggers (optional)</span>
              <input type="text" placeholder="e.g. travel, shift work, exam week" value={triggers} onChange={(e) => setTriggers(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="text-xs text-muted-foreground block mb-1">Local-Only Photo Note (kept on device only)</span>
              <input type="text" placeholder="Optional private skin/lab label" value={localPhotoLabel} onChange={(e) => setLocalPhotoLabel(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm" />
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-muted-foreground block mb-1">User-Defined Notes</span>
            <textarea rows={2} placeholder="How you felt today, questions for your clinician..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm" />
          </label>

          <div className="flex gap-3">
            <button type="submit" className="rounded-pill px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow cursor-pointer" style={{ background: "var(--gradient-rose-gold)" }}>
              <Plus className="inline h-4 w-4 mr-1" /> {editingId ? "Save Changes" : "Save Entry"}
            </button>
            {editingId && (
              <button type="button" onClick={() => setEditingId(null)} className="rounded-pill border border-glass-border bg-glass px-5 py-2.5 text-sm">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Right column: Medication & Clinician Annotations */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={addMedication} className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
            <div className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-primary" />
              <h2 className="font-display text-xl font-medium">Medication &amp; Supplement Log</h2>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Record names and doses exactly as entered by you. This app never recommends dose changes.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" placeholder="Name (e.g. Metformin, Inositol)" value={medName} onChange={(e) => setMedName(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" required />
              <input type="text" placeholder="Dose as entered (e.g. 500 mg)" value={medDose} onChange={(e) => setMedDose(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
              <label className="text-[11px] text-muted-foreground">
                Start date
                <input type="date" value={medStart} onChange={(e) => setMedStart(e.target.value)} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-1.5 text-xs text-foreground" />
              </label>
              <label className="text-[11px] text-muted-foreground">
                Stop date (optional)
                <input type="date" value={medStop} onChange={(e) => setMedStop(e.target.value)} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-1.5 text-xs text-foreground" />
              </label>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={medDiscreet} onChange={(e) => setMedDiscreet(e.target.checked)} className="accent-[color:var(--primary)]" />
                Discreet reminder ({state.privacy.discreetNotifications ? "Daily Check-in" : "Medication Reminder"})
              </label>
              <input type="time" value={medReminder} onChange={(e) => setMedReminder(e.target.value)} className="rounded-lg border border-glass-border bg-glass px-2 py-1 text-xs" />
            </div>
            <input type="text" placeholder="Perceived effects / notes (optional)" value={medEffect} onChange={(e) => setMedEffect(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-pill border border-primary/40 bg-primary/15 py-2 text-xs font-semibold text-primary hover:bg-primary/25 cursor-pointer">
              Add Medication / Supplement
            </button>
          </form>

          <form onSubmit={addAnnotation} className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-accent" />
              <h2 className="font-display text-xl font-medium">Annotate Visits, Labs &amp; Changes</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={annDate} onChange={(e) => setAnnDate(e.target.value)} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
              <select value={annType} onChange={(e) => setAnnType(e.target.value as CareAnnotation["type"])} className="rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs">
                <option value="visit">Clinician Visit</option>
                <option value="lab">Lab Test</option>
                <option value="diagnosis">Diagnosis Update</option>
                <option value="treatment_change">Treatment Change</option>
              </select>
            </div>
            <input type="text" placeholder="Title (e.g. OB-GYN consultation)" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" required />
            <input type="text" placeholder="Details / clinician summary" value={annDetail} onChange={(e) => setAnnDetail(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
            <select value={annProv} onChange={(e) => setAnnProv(e.target.value as Provenance)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs">
              <option value="user">Source: User-Entered</option>
              <option value="clinician_confirmed">Source: Clinician-Confirmed</option>
            </select>
            <button type="submit" className="w-full rounded-pill border border-glass-border bg-glass py-2 text-xs font-semibold hover:bg-glass/80 cursor-pointer">
              Add Timeline Annotation
            </button>
          </form>
        </div>
      </div>

      {/* Entries Display (Timeline or Calendar) */}
      <section className={`glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5 ${maskedClass}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium">
            {viewMode === "calendar" ? "Cycle & Symptom Calendar Grid" : "Editable Journal & Care Timeline"}
          </h2>
          <span className="text-xs text-muted-foreground">{state.journalEntries.length} journal entries · {state.annotations.length} annotations · {state.medications.length} medications</span>
        </div>

        {viewMode === "calendar" ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {state.journalEntries.length === 0 && (
              <p className="col-span-full text-sm text-muted-foreground">No entries logged yet. Add an entry above to populate your calendar.</p>
            )}
            {state.journalEntries.map((entry) => (
              <div key={entry.id} className="rounded-xl bg-glass/50 border border-glass-border p-3 text-xs space-y-1">
                <p className="font-semibold text-primary">{entry.date}</p>
                <p>Flow: <span className="capitalize font-medium">{entry.bleedingFlow}</span></p>
                <p className="text-muted-foreground">Energy {entry.symptoms.energy}/5 · Mood {entry.symptoms.mood}/5</p>
                <button type="button" onClick={() => startEdit(entry)} className="text-[11px] text-primary underline cursor-pointer">Edit</button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {state.journalEntries.length === 0 && state.annotations.length === 0 && (
              <p className="text-sm text-muted-foreground">Your timeline is empty. Log a cycle/symptom entry or care visit above.</p>
            )}
            {state.journalEntries.map((entry) => (
              <div key={entry.id} className="rounded-xl bg-glass/40 border border-glass-border p-4 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-primary">{entry.date}</span>
                    <span className="rounded-pill bg-secondary px-2.5 py-0.5 text-[10px] uppercase font-semibold">Flow: {entry.bleedingFlow}</span>
                    {entry.missedOrIrregular && <span className="rounded-pill bg-amber/20 text-amber px-2.5 py-0.5 text-[10px] font-semibold">Irregular / Missed</span>}
                    {entry.editHistory.length > 0 && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Edited {entry.editHistory.length}x</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Energy {entry.symptoms.energy}/5 · Sleep {entry.symptoms.sleepQuality}/5 · Mood {entry.symptoms.mood}/5 · Acne {entry.symptoms.acneOilySkin}/5 · Pelvic {entry.symptoms.pelvicDiscomfort}/5
                  </p>
                  {entry.triggers && <p className="text-xs"><strong>Triggers:</strong> {entry.triggers}</p>}
                  {entry.notes && <p className="text-xs text-foreground/90">{entry.notes}</p>}
                  {entry.localPhotoLabel && <p className="text-[11px] text-muted-foreground">Local-only photo reference: {entry.localPhotoLabel}</p>}
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button type="button" onClick={() => startEdit(entry)} className="rounded-lg border border-glass-border px-3 py-1.5 text-xs hover:bg-glass cursor-pointer"><Edit3 className="inline h-3.5 w-3.5 mr-1" />Edit</button>
                  <button type="button" onClick={() => deleteEntry(entry.id)} className="rounded-lg border border-destructive/30 text-destructive px-3 py-1.5 text-xs hover:bg-destructive/10 cursor-pointer"><Trash2 className="inline h-3.5 w-3.5 mr-1" />Delete</button>
                </div>
              </div>
            ))}

            {state.annotations.map((ann) => (
              <div key={ann.id} className="rounded-xl bg-primary/5 border border-primary/25 p-4 flex justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-primary">{ann.date}</span>
                    <span className="uppercase font-semibold bg-primary/15 text-primary px-2 py-0.5 rounded">{ann.type.replace("_", " ")}</span>
                    <span className="text-[10px] border border-glass-border px-2 py-0.5 rounded-pill">
                      {ann.provenance === "clinician_confirmed" ? "Clinician-Confirmed" : "User-Entered"}
                    </span>
                  </div>
                  <p className="font-medium text-sm mt-1">{ann.title}</p>
                  {ann.detail && <p className="text-xs text-muted-foreground mt-0.5">{ann.detail}</p>}
                </div>
              </div>
            ))}

            {state.medications.length > 0 && (
              <div className="pt-2 border-t border-border/20 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active &amp; Past Medications / Supplements</h3>
                {state.medications.map((m) => (
                  <div key={m.id} className="rounded-xl bg-glass/30 border border-glass-border p-3 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold">{m.name}</span> — {m.dose} <span className="text-muted-foreground">(Started {m.startDate}{m.stopDate ? `, Stopped ${m.stopDate}` : ""})</span>
                      {m.perceivedEffects && <p className="text-muted-foreground mt-0.5">Perceived effects: {m.perceivedEffects}</p>}
                    </div>
                    <span className="text-[10px] rounded-pill bg-glass border border-glass-border px-2.5 py-0.5 self-start">User-Entered</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
