import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Accessibility, Download, EyeOff, KeyRound, Link2, ShieldCheck, Sparkles, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useCompanion } from "@/store/CompanionContext";
import { GOAL_OPTIONS, URGENT_SUPPORT_BY_REGION, type DiagnosisStatus, type UserGoalId } from "@/lib/companionData";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings & Privacy — PCOSense / PMOS" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const {
    state,
    updateState,
    enableSampleMode,
    exitSampleMode,
    lockApp,
    exportAllDataJson,
    deleteAllCompanionData,
  } = useCompanion();

  const [newPin, setNewPin] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggleGoal = (id: UserGoalId) => {
    updateState((prev) => {
      const exists = prev.goals.includes(id);
      return {
        ...prev,
        goals: exists ? prev.goals.filter((g) => g !== id) : [...prev.goals, id],
      };
    });
  };

  const handleExport = () => {
    const jsonStr = exportAllDataJson();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pcosense-personal-data-export.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported your data as JSON");
  };

  const handleSetPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      toast.error("Enter a 4-digit numeric PIN");
      return;
    }
    updateState((prev) => ({ ...prev, privacy: { ...prev.privacy, pinCode: newPin } }));
    setNewPin("");
    toast.success("4-digit Privacy PIN enabled");
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 space-y-10">
      <div className="border-b border-border/30 pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Personalization, Accessibility &amp; Data Control</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Settings &amp; Privacy</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Every personal field is optional, consents are never prechecked, and you can explore with a Sample Profile, lock with a PIN, export, or delete all data anytime.
          </p>
        </div>
        <div className="flex gap-2">
          {state.sampleMode ? (
            <button type="button" onClick={() => { exitSampleMode(); toast.success("Exited Sample Profile"); }} className="rounded-pill border border-amber/40 bg-amber/10 px-4 py-2 text-xs font-semibold text-amber cursor-pointer">
              Exit Sample Profile
            </button>
          ) : (
            <button type="button" onClick={() => { enableSampleMode(); toast.success("Sample Profile loaded"); }} className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary cursor-pointer">
              <Sparkles className="inline h-3.5 w-3.5 mr-1" /> Load Sample Profile
            </button>
          )}
        </div>
      </div>

      {/* 1. Goal-First Onboarding & Personalization */}
      <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-primary" />
          <h2 className="font-display text-2xl font-medium">Goal-First Onboarding &amp; Inclusive Profile</h2>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">1. Choose your goals (optional — skip or change anytime)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {GOAL_OPTIONS.map((g) => {
              const active = state.goals.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGoal(g.id)}
                  className={`rounded-xl p-3.5 text-left border cursor-pointer transition ${active ? "bg-primary/15 border-primary" : "bg-glass/40 border-glass-border"}`}
                >
                  <p className="text-sm font-semibold">{g.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{g.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="text-xs text-muted-foreground">
            Preferred Name (optional)
            <input type="text" placeholder="Your name" value={state.preferredName} onChange={(e) => updateState((p) => ({ ...p, preferredName: e.target.value }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground" />
          </label>
          <label className="text-xs text-muted-foreground">
            Pronouns (optional)
            <input type="text" placeholder="e.g. she/her, they/them" value={state.pronouns} onChange={(e) => updateState((p) => ({ ...p, pronouns: e.target.value }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground" />
          </label>
          <label className="text-xs text-muted-foreground">
            Age Range (helps tailor puberty/adult guidance)
            <select
              value={state.ageRange}
              onChange={(e) => {
                const val = e.target.value;
                updateState((p) => ({ ...p, ageRange: val, isAdolescentContext: val === "Under 18 (Adolescent / Caregiver)" }));
              }}
              className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground"
            >
              <option value="Under 18 (Adolescent / Caregiver)">Under 18 (Adolescent / Caregiver)</option>
              <option value="18–24">18–24</option>
              <option value="25–34">25–34</option>
              <option value="35–44">35–44</option>
              <option value="45+">45+</option>
            </select>
          </label>
          <label className="text-xs text-muted-foreground">
            Diagnosis Status (optional)
            <select value={state.diagnosisStatus} onChange={(e) => updateState((p) => ({ ...p, diagnosisStatus: e.target.value as DiagnosisStatus }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground">
              <option value="exploring_symptoms">Exploring symptoms / newly learning</option>
              <option value="newly_diagnosed">Newly diagnosed (PCOS / PMOS)</option>
              <option value="established_pcos_pmos">Managing established PCOS / PMOS</option>
              <option value="supporting_someone">Caregiver / supporting someone</option>
            </select>
          </label>
        </div>

        {state.isAdolescentContext && (
          <div className="rounded-xl bg-amber/10 border border-amber/30 p-3.5 text-xs">
            <strong>Adolescent &amp; Caregiver Mode Active:</strong> Because puberty naturally involves irregular cycles and changing hormones, this app avoids self-diagnosis flows and encourages clinician-guided evaluation.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="text-xs text-muted-foreground">
            Units (Customizable)
            <select value={state.units} onChange={(e) => updateState((p) => ({ ...p, units: e.target.value as "metric" | "us" }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground">
              <option value="metric">Metric (kg, cm, mmol/L)</option>
              <option value="us">US Conventional (mg/dL, pg/mL)</option>
            </select>
          </label>
          <label className="text-xs text-muted-foreground">
            Region (for emergency &amp; crisis contacts)
            <select value={state.region} onChange={(e) => updateState((p) => ({ ...p, region: e.target.value }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground">
              {Object.keys(URGENT_SUPPORT_BY_REGION).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">
            Care Team Note (optional)
            <input type="text" placeholder="e.g. Primary care, OB-GYN, Endo" value={state.careTeam} onChange={(e) => updateState((p) => ({ ...p, careTeam: e.target.value }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-sm text-foreground" />
          </label>
        </div>

        <button
          type="button"
          onClick={() => { updateState((p) => ({ ...p, onboardingCompleted: true })); toast.success("Personalization saved"); }}
          className="rounded-pill px-6 py-2 text-xs font-semibold text-primary-foreground cursor-pointer"
          style={{ background: "var(--gradient-rose-gold)" }}
        >
          Save Onboarding Preferences
        </button>
      </section>

      {/* 2. Accessibility & Privacy Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-medium">Accessibility</h2>
          </div>

          <label className="flex items-center justify-between rounded-xl bg-glass/40 border border-glass-border p-3.5 text-xs cursor-pointer">
            <span>High Contrast Mode</span>
            <input type="checkbox" checked={state.accessibility.highContrast} onChange={(e) => updateState((p) => ({ ...p, accessibility: { ...p.accessibility, highContrast: e.target.checked } }))} className="h-4 w-4 accent-[color:var(--primary)]" />
          </label>

          <label className="flex items-center justify-between rounded-xl bg-glass/40 border border-glass-border p-3.5 text-xs cursor-pointer">
            <span>Plain-Language Learning Summaries</span>
            <input type="checkbox" checked={state.accessibility.plainLanguage} onChange={(e) => updateState((p) => ({ ...p, accessibility: { ...p.accessibility, plainLanguage: e.target.checked } }))} className="h-4 w-4 accent-[color:var(--primary)]" />
          </label>

          <div className="rounded-xl bg-glass/40 border border-glass-border p-3.5 space-y-2 text-xs">
            <p className="font-medium">Scalable Text Size</p>
            <div className="flex gap-2">
              {(["normal", "lg", "xl"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updateState((p) => ({ ...p, accessibility: { ...p.accessibility, fontScale: sz } }))}
                  className={`rounded-pill px-3.5 py-1.5 border cursor-pointer ${state.accessibility.fontScale === sz ? "bg-primary text-primary-foreground border-primary" : "border-glass-border"}`}
                >
                  {sz === "normal" ? "Standard" : sz === "lg" ? "Large (112%)" : "Extra Large (125%)"}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-mint" />
            <h2 className="font-display text-2xl font-medium">Granular Consent &amp; Security</h2>
          </div>
          <p className="text-[11px] text-muted-foreground">
            All optional consents start unchecked. Sensitive health data is never sold or used for targeted ads.
          </p>

          {(
            [
              ["reproductiveData", "Optional sync of cycle/symptom logs to backend (off = device-only)"],
              ["privacyPreservingAnalytics", "Privacy-preserving product analytics (separated from identity)"],
              ["integrations", "Allow health & calendar integrations (granular field permissions)"],
              ["communitySharing", "View optional moderated peer community spaces"],
              ["researchUse", "De-identified research contribution (strictly opt-in)"],
            ] as [keyof typeof state.privacy.consents, string][]
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-xl bg-glass/40 border border-glass-border p-3 text-xs cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={state.privacy.consents[key]}
                onChange={(e) =>
                  updateState((p) => ({
                    ...p,
                    privacy: { ...p.privacy, consents: { ...p.privacy.consents, [key]: e.target.checked } },
                  }))
                }
                className="h-4 w-4 accent-[color:var(--primary)] shrink-0"
              />
            </label>
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-2 rounded-xl bg-glass/40 border border-glass-border p-3 text-xs cursor-pointer">
              <input type="checkbox" checked={state.privacy.discreetNotifications} onChange={(e) => updateState((p) => ({ ...p, privacy: { ...p.privacy, discreetNotifications: e.target.checked } }))} className="accent-[color:var(--primary)]" />
              Discreet notification text
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-glass/40 border border-glass-border p-3 text-xs cursor-pointer">
              <input type="checkbox" checked={state.privacy.hideSensitiveContent} onChange={(e) => updateState((p) => ({ ...p, privacy: { ...p.privacy, hideSensitiveContent: e.target.checked } }))} className="accent-[color:var(--primary)]" />
              <EyeOff className="h-3.5 w-3.5" /> Hide sensitive content (blur)
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-glass/40 border border-glass-border p-3 text-xs cursor-pointer sm:col-span-2">
              <input type="checkbox" checked={state.privacy.localOnlyMode} onChange={(e) => updateState((p) => ({ ...p, privacy: { ...p.privacy, localOnlyMode: e.target.checked } }))} className="accent-[color:var(--primary)]" />
              Local-Only Mode (keep journal &amp; care logs exclusively in this browser)
            </label>
          </div>
        </section>
      </div>

      {/* 3. PIN Lock, Integrations, Export & Delete */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl font-medium">App PIN Lock &amp; Data Controls</h2>
          </div>

          <form onSubmit={handleSetPin} className="flex flex-wrap gap-2 items-center">
            <input type="password" maxLength={4} placeholder="4-digit PIN" value={newPin} onChange={(e) => setNewPin(e.target.value)} className="w-32 rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs" />
            <button type="submit" className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary cursor-pointer">
              {state.privacy.pinCode ? "Update PIN" : "Enable PIN Lock"}
            </button>
            {state.privacy.pinCode && (
              <>
                <button type="button" onClick={lockApp} className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs cursor-pointer">
                  Lock Now
                </button>
                <button type="button" onClick={() => { updateState((p) => ({ ...p, privacy: { ...p.privacy, pinCode: null } })); toast.success("PIN removed"); }} className="text-xs text-muted-foreground hover:text-destructive cursor-pointer">
                  Remove PIN
                </button>
              </>
            )}
          </form>

          <label className="block text-xs text-muted-foreground">
            Data Retention Window
            <select value={state.privacy.retentionPolicy} onChange={(e) => updateState((p) => ({ ...p, privacy: { ...p.privacy, retentionPolicy: e.target.value as "90d" | "1y" | "forever" } }))} className="mt-1 w-full rounded-xl border border-glass-border bg-glass px-3 py-2 text-xs text-foreground">
              <option value="90d">90 Days</option>
              <option value="1y">1 Year</option>
              <option value="forever">Keep until I delete</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={handleExport} className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold hover:bg-glass/80 cursor-pointer">
              <Download className="inline h-3.5 w-3.5 mr-1" /> Export All Data (JSON)
            </button>
            {!confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-pill border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs font-semibold text-destructive cursor-pointer">
                <Trash2 className="inline h-3.5 w-3.5 mr-1" /> Delete All Companion Data
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await deleteAllCompanionData();
                  setConfirmDelete(false);
                  toast.success("All companion data deleted from device & server.");
                }}
                className="rounded-pill bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground cursor-pointer"
              >
                Confirm Permanent Delete
              </button>
            )}
          </div>
        </section>

        <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-accent" />
            <h2 className="font-display text-xl font-medium">Integrations (Granular Opt-In)</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Disabled unless you explicitly opt into integrations above and choose specific connections below. Each integration lists exact fields shared.
          </p>
          {(
            [
              ["appleHealth", "Apple Health (iOS)", "Fields: cycle start dates, sleep duration (read-only)"],
              ["healthConnect", "Health Connect (Android)", "Fields: cycle dates, sleep sessions (read-only)"],
              ["calendarSync", "Calendar Appointment Reminders", "Fields: appointment date/time with discreet title only"],
              ["clinicianPortal", "Clinician Portal Export Link", "Fields: user-approved one-page visit summary only; zero hidden access to personal logs"],
            ] as [keyof typeof state.integrations, string, string][]
          ).map(([key, title, fields]) => (
            <label key={key} className="flex items-start justify-between gap-3 rounded-xl bg-glass/40 border border-glass-border p-3 text-xs cursor-pointer">
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-[11px] text-muted-foreground">{fields}</p>
              </div>
              <input
                type="checkbox"
                disabled={!state.privacy.consents.integrations}
                checked={state.integrations[key]}
                onChange={(e) =>
                  updateState((p) => ({ ...p, integrations: { ...p.integrations, [key]: e.target.checked } }))
                }
                className="h-4 w-4 mt-1 accent-[color:var(--primary)]"
              />
            </label>
          ))}
        </section>
      </div>
    </main>
  );
}
