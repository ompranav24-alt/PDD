import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Bell, Share2, Moon, Calendar, Sliders, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Reveal } from "@/components/Reveal";
import { useAppContext } from "@/store/AppContext";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile — PCOSense" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const {
    report,
    userToken,
    userProfile,
    logout,
    lastPeriodDate,
    setLastPeriodDate,
    cycleLength,
    setCycleLength,
    isDoctorSharingEnabled,
    setIsDoctorSharingEnabled
  } = useAppContext();

  const dynamicHistory = report
    ? [
        {
          date: "Latest Analysis",
          score: report.riskScore,
          tier: report.riskScore <= 25 ? "Low Risk" : report.riskScore <= 50 ? "Moderate Risk" : report.riskScore <= 75 ? "High Risk" : "Very High Risk",
          color: report.riskScore <= 25 ? "var(--mint)" : report.riskScore <= 50 ? "var(--amber)" : "var(--coral)",
        },
      ]
    : [];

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

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully ✨");
    navigate({ to: "/" });
  };

  const name = userProfile?.name || report?.patient?.name || "Patient";
  const email = userProfile?.email || "you@email.com";
  const joinedDate = userProfile?.joinedDate || "Just joined";

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Your Space</p>
        <h1 className="mt-1 font-display text-4xl font-medium">User Profile</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage cycle configuration settings, notification toggles, and diagnostic logs.</p>
      </Reveal>

      {/* Profile Layout Grid */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Account & Settings */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* User badge */}
          <Reveal delay={0.1}>
            <section className="glass shadow-card rounded-2xl p-6 border border-glass-border">
              <div className="flex items-center gap-5">
                <div
                  className="grid h-16 w-16 place-items-center rounded-pill font-display text-2xl text-primary-foreground font-semibold shadow"
                  style={{ background: "var(--gradient-rose-gold)" }}
                >
                  {name[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-display text-2xl font-medium text-foreground">{name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{email} · Member since {joinedDate}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-pill border border-destructive/20 hover:border-destructive/40 bg-destructive/10 text-destructive px-4 py-2 text-xs font-semibold cursor-pointer transition hover:bg-destructive/20 flex items-center gap-1.5"
                >
                  <LogOut className="h-3.5 w-3.5" /> Logout
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className="inline-block rounded-pill px-3 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm"
                  style={{ background: "var(--gradient-coral)" }}
                >
                  {report?.patient?.phenotype && report.patient.phenotype !== "None"
                    ? `Phenotype ${report.patient.phenotype} · Rotterdam Predictor`
                    : report
                      ? "Baseline Range · Rotterdam Predictor"
                      : "Not Analyzed Yet · Rotterdam Predictor"}
                </span>
              </div>
            </section>
          </Reveal>

          {/* Cycle configuration settings */}
          <Reveal delay={0.15}>
            <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/10 pb-2">Cycle Configuration</h3>
              
              {/* Date Input */}
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" /> Last Period Start Date
                </label>
                <input
                  type="date"
                  value={lastPeriodDate}
                  onChange={e => setLastPeriodDate(e.target.value)}
                  className="w-full rounded-xl border border-glass-border bg-glass px-4 py-3 text-sm text-foreground outline-none focus:border-primary/60 transition"
                />
                <p className="text-[10px] text-muted-foreground">Adjusting this date recalculates your current cycle phase and daily workouts.</p>
              </div>

              {/* Cycle Length Input */}
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <Sliders className="h-4 w-4 text-accent" /> Average Cycle Duration (Days)
                </label>
                <div className="flex gap-4 items-center">
                  <input
                    type="range"
                    min="21"
                    max="45"
                    value={cycleLength}
                    onChange={e => setCycleLength(Number(e.target.value))}
                    className="flex-1 accent-[color:var(--primary)] h-1 bg-glass rounded"
                  />
                  <input
                    type="number"
                    min="21"
                    max="45"
                    value={cycleLength}
                    onChange={e => setCycleLength(Number(e.target.value))}
                    className="w-16 text-center rounded-lg border border-glass-border bg-glass py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              </div>
            </section>
          </Reveal>

          {/* Settings panel toggles */}
          <Reveal delay={0.2}>
            <section className="glass rounded-2xl p-6 border border-glass-border space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/10 pb-2">General Settings</h3>
              
              <div className="space-y-2">
                {/* Notification row */}
                <div className="flex items-center justify-between rounded-lg bg-glass/20 p-3.5 border border-glass-border text-xs md:text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground"><Bell className="h-4 w-4 text-accent" /> Cycle push notifications</span>
                  <span className="font-semibold text-foreground">Enabled</span>
                </div>

                {/* Doctor Sharing Row */}
                <div className="flex items-center justify-between rounded-lg bg-glass/20 p-3.5 border border-glass-border text-xs md:text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground"><Share2 className="h-4 w-4 text-primary" /> HIPAA doctor sharing portal</span>
                  <button
                    onClick={() => setIsDoctorSharingEnabled(!isDoctorSharingEnabled)}
                    className="relative h-6 w-11 rounded-pill transition-colors cursor-pointer"
                    style={{ background: isDoctorSharingEnabled ? "var(--gradient-rose-gold)" : "var(--glass)" }}
                    aria-label="Toggle doctor sharing portal"
                  >
                    <motion.span
                      className="absolute top-0.5 h-5 w-5 rounded-pill bg-background shadow"
                      animate={{ left: isDoctorSharingEnabled ? 22 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
              </div>
            </section>
          </Reveal>

        </div>

        {/* Right column: Report Logs & Encouragement */}
        <div className="lg:col-span-5 space-y-6">
          {/* Diagnostic History */}
          <Reveal delay={0.25}>
            <section className="glass shadow-card rounded-2xl p-6 border border-glass-border">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/10 pb-2">Analysis History</h3>
              <div className="relative pl-5 mt-6 border-l border-glass-border space-y-6">
                {dynamicHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No lab analyses run in this session yet. Use Analyze to generate a score and populate your history.
                  </p>
                ) : (
                  dynamicHistory.map((h) => (
                    <div key={h.date} className="relative flex items-start gap-4">
                      <span className="absolute -left-[27px] top-1.5 h-3.5 w-3.5 rounded-pill shadow-sm border border-glass-border" style={{ background: h.color }} />
                      <div className="glass flex-1 rounded-xl p-4 border border-glass-border shadow-sm">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-muted-foreground">{h.date}</p>
                          <span className="font-display text-lg font-bold" style={{ color: h.color }}>{h.score}%</span>
                        </div>
                        <p className="text-[10px] text-foreground font-medium mt-1 uppercase tracking-wider">{h.tier}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </Reveal>

          {/* Inspirational Box */}
          <Reveal delay={0.3}>
            <section className="glass shadow-card rounded-2xl p-6 border border-glass-border text-center sm:text-left relative overflow-hidden">
              <div className="absolute inset-0 -z-10 opacity-20" style={{ background: "var(--gradient-rose-gold)", filter: "blur(40px)" }} />
              <p className="font-display text-2xl leading-tight">
                PCOS is <span className="text-gradient-rose font-medium">manageable</span>.
              </p>
              <p className="mt-3 text-xs md:text-sm text-muted-foreground leading-relaxed">
                With structured medical markers, calibrated circadian logs, and clinical guides, your cycle parameters align smoothly. You are fully capable.
              </p>
              <Link to="/learn" className="mt-4 inline-block text-xs font-semibold text-accent hover:underline">Find local medical resources →</Link>
            </section>
          </Reveal>

          <div className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">PCOS / PMOS Companion Controls</h3>
            <p className="text-xs text-muted-foreground">
              Manage onboarding goals, accessibility (high contrast, scalable text), PIN lock, consent toggles, data export/delete, and clinician visit prep.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/settings" className="rounded-pill bg-primary/15 border border-primary/30 px-4 py-2 text-xs font-semibold text-primary">Settings &amp; Privacy</Link>
              <Link to="/care" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">My Care &amp; Visit Prep</Link>
              <Link to="/track" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Cycle &amp; Symptom Journal</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
