import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, BrainCircuit, CheckCircle2, GitBranch, HeartHandshake, Moon, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "@/store/AppContext";
import { useCompanion } from "@/store/CompanionContext";
import { URGENT_SUPPORT_BY_REGION } from "@/lib/companionData";
import { MetabolicPathwayExplorer } from "@/components/MetabolicPathwayExplorer";
import { MlModelInsightsCard } from "@/components/MlModelInsightsCard";
import { extractMlInsightsFromReport } from "@/lib/mlPredictor";
import { extractMultiOmicsFromReport } from "@/services/api";

export const Route = createFileRoute("/insights")({
  head: () => ({ meta: [{ title: "Insights — PCOSense / PMOS" }] }),
  component: InsightsPage,
});

function InsightsPage() {
  const { userToken, report } = useAppContext();
  const { state, updateState, enableSampleMode } = useCompanion();
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "pathways" | "ml">("overview");
  const [periodDays, setPeriodDays] = useState<7 | 30 | 90>(30);
  const [stressLevel, setStressLevel] = useState(2);
  const [moodNote, setMoodNote] = useState("");
  const [needsSupport, setNeedsSupport] = useState(false);
  const [sleepConsent, setSleepConsent] = useState(false);
  const [sleepError, setSleepError] = useState("");
  const [sleepHours, setSleepHours] = useState("7.5");
  const [restedFeeling, setRestedFeeling] = useState<"refreshed" | "okay" | "tired">("refreshed");

  const today = new Date().toISOString().split("T")[0];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - periodDays);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  const entriesInRange = state.journalEntries.filter((e) => e.date >= cutoffStr);
  const completenessPct = Math.min(100, Math.round((entriesInRange.length / Math.max(1, Math.min(periodDays, 14))) * 100));
  const avg = (fn: (e: typeof entriesInRange[number]) => number) =>
    entriesInRange.length ? (entriesInRange.reduce((acc, item) => acc + fn(item), 0) / entriesInRange.length).toFixed(1) : "—";

  const toggleGoalToday = (goalId: string) => {
    updateState((prev) => ({
      ...prev,
      wellbeingGoals: prev.wellbeingGoals.map((g) => {
        if (g.id !== goalId) return g;
        const exists = g.checkins.includes(today);
        return {
          ...g,
          checkins: exists ? g.checkins.filter((d) => d !== today) : [...g.checkins, today],
        };
      }),
    }));
    toast.success("Consistency noted — every gentle check-in counts, with zero streak penalties.");
  };

  const submitMoodCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      moodCheckins: [
        { id: `mc-${Date.now()}`, date: today, stressLevel, moodNote: moodNote.trim(), needsSupportFlag: needsSupport || stressLevel >= 4 },
        ...prev.moodCheckins,
      ],
    }));
    setMoodNote("");
    toast.success("Mood & stress check-in recorded");
  };

  const submitSleepLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sleepConsent) {
      const msg = "Please check the opt-in box above to enable sleep logging.";
      setSleepError(msg);
      toast.error(msg);
      return;
    }
    setSleepError("");
    updateState((prev) => ({
      ...prev,
      sleepLogs: [{ id: `sl-${Date.now()}`, date: today, hours: Number(sleepHours), restedFeeling }, ...prev.sleepLogs],
    }));
    toast.success("Sleep log recorded");
  };

  const regionSupport = URGENT_SUPPORT_BY_REGION[state.region] || URGENT_SUPPORT_BY_REGION["United States / Global"];

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/30 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Descriptive Patterns &amp; Wellbeing</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Insights</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Notice personal patterns over time with transparent data completeness and plain-language caveats. Correlations never prove causes, and this app never diagnoses PCOS/PMOS.
          </p>
        </div>
        {activeSubTab === "overview" && (
          <div className="flex items-center gap-2">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setPeriodDays(d)}
                className={`rounded-pill px-4 py-2 text-xs font-semibold border cursor-pointer ${periodDays === d ? "bg-primary text-primary-foreground border-primary" : "bg-glass border-glass-border text-muted-foreground"}`}
              >
                {d} Days
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("overview")}
          className={`inline-flex items-center gap-2 rounded-pill px-5 py-2.5 text-xs font-semibold border cursor-pointer transition-colors ${
            activeSubTab === "overview"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-glass border-glass-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" /> Descriptive Insights &amp; Wellbeing
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("pathways")}
          className={`inline-flex items-center gap-2 rounded-pill px-5 py-2.5 text-xs font-semibold border cursor-pointer transition-colors ${
            activeSubTab === "pathways"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-glass border-glass-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" /> Metabolic Pathways
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("ml")}
          className={`inline-flex items-center gap-2 rounded-pill px-5 py-2.5 text-xs font-semibold border cursor-pointer transition-colors ${
            activeSubTab === "ml"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-glass border-glass-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <BrainCircuit className="h-3.5 w-3.5" /> ML Model &amp; Dataset
        </button>
      </div>

      {activeSubTab === "pathways" ? (
        <MetabolicPathwayExplorer
          baseInput={extractMultiOmicsFromReport(report)}
          usingSampleData={!report}
        />
      ) : activeSubTab === "ml" ? (
        <MlModelInsightsCard insights={extractMlInsightsFromReport(report)} />
      ) : (
        <>

      {!userToken && !state.sampleMode && (
        <div className="glass rounded-2xl p-5 border border-primary/30 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">Viewing empty local insights. Sign in or load the Sample Profile to explore populated trend summaries.</p>
          <div className="flex gap-2">
            <button type="button" onClick={enableSampleMode} className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary cursor-pointer">
              <Sparkles className="inline h-3.5 w-3.5 mr-1" /> Load Sample Profile
            </button>
            <Link to="/login" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Sign In</Link>
          </div>
        </div>
      )}

      {/* Descriptive Trends + Completeness Caveat */}
      <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-medium">Descriptive Trend Summary ({periodDays}-Day Window)</h2>
          </div>
          <span className="rounded-pill bg-secondary px-3 py-1 text-xs font-semibold">
            Data Completeness: {completenessPct}% ({entriesInRange.length} entries)
          </span>
        </div>

        {entriesInRange.length < 4 && (
          <div className="rounded-xl border border-amber/40 bg-amber/10 p-4 flex items-start gap-3 text-xs">
            <AlertCircle className="h-4 w-4 text-amber shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">Incomplete Data Flag — Avoid Overstating Patterns</p>
              <p className="text-muted-foreground mt-0.5">
                Fewer than 4 journal logs exist in this {periodDays}-day window. Treat averages below as rough snapshots only; bring fuller notes to your clinician rather than drawing conclusions from sparse data.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Avg Energy (App Observation)", value: `${avg((e) => e.symptoms.energy)} / 5` },
            { label: "Avg Sleep Quality", value: `${avg((e) => e.symptoms.sleepQuality)} / 5` },
            { label: "Avg Mood", value: `${avg((e) => e.symptoms.mood)} / 5` },
            { label: "Irregular / Missed Flags", value: `${entriesInRange.filter((e) => e.missedOrIrregular).length}` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-glass/40 border border-glass-border p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              <p className="font-display text-2xl font-semibold mt-1">{stat.value}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Plain-language caveat: App-generated observations describe what you logged. Notice personal patterns over time without assuming correlation proves cause.
        </p>
      </section>

      {/* Non-weight-centric Wellbeing Goals */}
      <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium">User-Chosen Wellbeing Goals</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Non-weight-centric habits (movement minutes, regular meals, sleep, hydration, stress breaks). No streak penalties, no calorie pressure, and no &ldquo;good/bad&rdquo; food labels.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.wellbeingGoals.map((g) => {
            const doneToday = g.checkins.includes(today);
            return (
              <div key={g.id} className="rounded-xl bg-glass/40 border border-glass-border p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{g.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{g.targetNote}</p>
                  <p className="text-[11px] text-primary mt-2">{g.checkins.length} supportive check-ins logged</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleGoalToday(g.id)}
                  className={`rounded-pill py-2 px-4 text-xs font-semibold border cursor-pointer transition ${doneToday ? "bg-mint/20 border-mint text-mint" : "bg-glass border-glass-border hover:bg-glass/80"}`}
                >
                  <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" />
                  {doneToday ? "Checked in today — nice consistency" : "Check in for today"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mood/Stress Check-in + Sleep Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <form onSubmit={submitMoodCheckin} className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl font-medium">Mood &amp; Stress Check-In</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Gentle emotional reflection with support pathways—never clinical screening on its own.
          </p>
          <label className="block text-xs">
            Stress / Emotional Load Today ({stressLevel}/5)
            <input type="range" min="1" max="5" value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value))} className="w-full mt-1 accent-[color:var(--primary)]" />
          </label>
          <textarea rows={2} placeholder="What is affecting your stress or mood today?" value={moodNote} onChange={(e) => setMoodNote(e.target.value)} className="w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={needsSupport} onChange={(e) => setNeedsSupport(e.target.checked)} className="accent-[color:var(--primary)]" />
            Show mental health support &amp; helpline options right now
          </label>
          <button type="submit" className="rounded-pill px-5 py-2 text-xs font-semibold text-primary-foreground cursor-pointer" style={{ background: "var(--gradient-rose-gold)" }}>
            Save Check-In
          </button>

          {(needsSupport || stressLevel >= 4 || state.moodCheckins.some((m) => m.needsSupportFlag)) && (
            <div className="rounded-xl bg-primary/10 border border-primary/30 p-4 text-xs space-y-1">
              <p className="font-semibold text-primary">Support Pathways ({state.region})</p>
              <p>{regionSupport.crisisLine}</p>
              <p className="text-muted-foreground">If you feel unsafe or in crisis: {regionSupport.emergency}. This app does not monitor emergencies.</p>
            </div>
          )}
        </form>

        <form onSubmit={submitSleepLog} className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-accent" />
            <h2 className="font-display text-xl font-medium">Optional Sleep Check-In</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Sleep tracking requires explicit permission. Sleep logs support self-reflection and appointment notes—they cannot diagnose sleep apnea or metabolic conditions.
          </p>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={sleepConsent}
              onChange={(e) => {
                setSleepConsent(e.target.checked);
                if (e.target.checked) setSleepError("");
              }}
              className="h-4 w-4 accent-[color:var(--primary)]"
            />
            I explicitly opt in to logging my sleep hours here
          </label>
          {sleepError && <p className="text-xs text-destructive font-medium">{sleepError}</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">
              Hours slept
              <input type="number" step="0.5" min="1" max="16" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs text-foreground" />
            </label>
            <label className="text-xs text-muted-foreground">
              How rested did you feel?
              <select value={restedFeeling} onChange={(e) => setRestedFeeling(e.target.value as "refreshed" | "okay" | "tired")} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs text-foreground">
                <option value="refreshed">Refreshed</option>
                <option value="okay">Okay</option>
                <option value="tired">Tired</option>
              </select>
            </label>
          </div>
          <button type="submit" className="rounded-pill border border-glass-border bg-glass px-5 py-2 text-xs font-semibold hover:bg-glass/80 cursor-pointer">
            Log Sleep Entry
          </button>
          {state.sleepLogs.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Latest sleep log: {state.sleepLogs[0].date} — {state.sleepLogs[0].hours}h ({state.sleepLogs[0].restedFeeling})
            </p>
          )}
        </form>
      </div>
        </>
      )}
    </main>
  );
}
