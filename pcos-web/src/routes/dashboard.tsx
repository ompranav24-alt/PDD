import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Upload, Sparkles, Moon, Droplets, Activity, Calendar, BookOpen, ClipboardCheck, ShieldCheck, TrendingUp } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { useAppContext } from "@/store/AppContext";
import { useCompanion } from "@/store/CompanionContext";
import { useEffect } from "react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — PCOSense" }] }),
  component: DashboardPage,
});

const phases = ["Menstrual", "Follicular", "Ovulatory", "Luteal"] as const;

function DashboardPage() {
  const { report, userToken, userProfile } = useAppContext();
  const { state } = useCompanion();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if token exists in localStorage if userToken state is temporarily null
    const token = userToken || (typeof window !== "undefined" && localStorage.getItem("userToken"));
    if (!token) {
      navigate({ to: "/login" });
    }
  }, [userToken, navigate]);

  if (!userToken && (typeof window !== "undefined" && !localStorage.getItem("userToken"))) {
    return null;
  }

  if (!report) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-16 text-center">
        <Reveal>
          <div className="glass shadow-card rounded-3xl p-8 md:p-12 relative overflow-hidden border border-glass-border">
            <div className="absolute inset-0 -z-10 opacity-20" style={{ background: "var(--gradient-rose-gold)", filter: "blur(60px)" }} />
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/10 border border-primary/20 mb-6">
              <Sparkles className="h-8 w-8 text-primary animate-pulse" />
            </div>
            <h2 className="font-display text-3xl font-medium leading-tight">Welcome to PCOSense, {userProfile?.name || "Patient"}!</h2>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
              To generate your personalized risk scoring, Rotterdam phenotype predictions, cycle-synced nutrition macros, and workout schedules, please upload your lab reports first.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-pill px-8 py-4 text-sm font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                <Upload className="h-4 w-4" /> Start Lab Analysis
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
          <Link to="/track" className="glass rounded-2xl p-4 border border-glass-border hover:border-primary/50 transition">
            <Calendar className="h-5 w-5 text-primary mb-2" />
            <p className="font-semibold text-sm">Today&apos;s Quick Log</p>
            <p className="text-xs text-muted-foreground mt-1">{state.journalEntries.length} cycle &amp; symptom entries logged</p>
          </Link>
          <Link to="/insights" className="glass rounded-2xl p-4 border border-glass-border hover:border-primary/50 transition">
            <TrendingUp className="h-5 w-5 text-mint mb-2" />
            <p className="font-semibold text-sm">Wellbeing Goals</p>
            <p className="text-xs text-muted-foreground mt-1">Non-weight-centric habits &amp; descriptive trends</p>
          </Link>
          <Link to="/care" className="glass rounded-2xl p-4 border border-glass-border hover:border-primary/50 transition">
            <ClipboardCheck className="h-5 w-5 text-accent mb-2" />
            <p className="font-semibold text-sm">Visit Prep &amp; My Care</p>
            <p className="text-xs text-muted-foreground mt-1">One-page clinician summary &amp; fertility pathways</p>
          </Link>
          <Link to="/learn" className="glass rounded-2xl p-4 border border-glass-border hover:border-primary/50 transition">
            <BookOpen className="h-5 w-5 text-amber mb-2" />
            <p className="font-semibold text-sm">PCOS / PMOS Library</p>
            <p className="text-xs text-muted-foreground mt-1">Reviewed explainers, myth checks &amp; urgent support</p>
          </Link>
        </div>
      </main>
    );
  }

  const { patient, cyclePhase, cycleDay, riskScore } = report;
  const phaseIdx = phases.indexOf(cyclePhase as (typeof phases)[number]);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      {/* Hero Header */}
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Clinical Dashboard</p>
            <h1 className="mt-1 font-display text-4xl font-medium leading-tight">
              Hello, <span className="text-gradient-rose">{patient.name}</span>
            </h1>
          </div>
          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-pill px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow self-start md:self-center transition hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "var(--gradient-rose-gold)" }}
          >
            <Upload className="h-4 w-4" />
            New Report Analysis
          </Link>
        </div>
      </Reveal>

      {/* Main Grid: Cycle and Summary */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Cycle Ring Visualizer */}
        <div className="lg:col-span-5 glass shadow-card flex flex-col items-center justify-center rounded-2xl p-8 text-center min-h-[350px]">
          <Reveal delay={0.1}>
            <h3 className="mb-6 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Current Cycle State</h3>
            <CycleRing phaseIdx={phaseIdx >= 0 ? phaseIdx : 0} day={cycleDay} phase={cyclePhase} />
          </Reveal>
        </div>

        {/* Right Side: Today Strip and Health Metrics */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <Reveal delay={0.2}>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Today's Focus</h2>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { Icon: Sparkles, label: "PCOS Risk", value: `${riskScore}/100`, tint: "var(--gradient-coral)" },
                { Icon: Droplets, label: "Inositol", value: "8:00 AM", tint: "var(--gradient-rose-gold)" },
                { Icon: Activity, label: "Synced Exercise", value: "30 min Yoga", tint: "var(--gradient-mint)" },
              ].map((t, i) => (
                <Reveal key={t.label} delay={0.25 + i * 0.05}>
                  <div className="glass shadow-card rounded-xl p-5 flex flex-col justify-between h-[140px]">
                    <div
                      className="grid h-10 w-10 place-items-center rounded-lg shadow-sm"
                      style={{ background: t.tint }}
                    >
                      <t.Icon className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-3">{t.label}</p>
                      <p className="font-display text-xl mt-1">{t.value}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal delay={0.3}>
            <div className="glass flex items-center gap-4 rounded-xl p-5 mt-2">
              <Moon className="h-6 w-6 text-accent shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Cortisol Balance</p>
                <p className="text-sm mt-0.5">
                  Sleep last night was <span className="text-foreground font-semibold">7h 24m</span> — optimal duration for blood sugar and recovery.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Insights Section */}
      <div className="mt-12">
        <Reveal delay={0.4}>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">AI Action Insights</h2>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: "Your Hormones This Week", body: "LH:FSH ratio is indicating high pituitary signal — typical for follicular phase. Continue metabolic monitoring.", tint: "var(--gradient-rose-gold)" },
            { title: "Targeted Nutrition Tip", body: "Pair starchy carbohydrates with healthy proteins and fats (like nuts or seeds) to smooth out insulin response.", tint: "var(--gradient-amber)" },
            { title: "Exercise Optimization", body: "You are on day 8 of your cycle — energy levels are rising. Schedule strength or resistance training now.", tint: "var(--gradient-mint)" },
          ].map((c, i) => (
            <motion.article
              key={c.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.45 + i * 0.08, ease: [0.34, 1.56, 0.64, 1] }}
              className="glass shadow-card relative overflow-hidden rounded-xl p-6 flex flex-col justify-between h-[180px]"
            >
              <div
                className="absolute inset-x-0 top-0 h-1.5"
                style={{ background: c.tint }}
              />
              <h3 className="font-display text-lg leading-tight mt-1">{c.title}</h3>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{c.body}</p>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Companion Today Strip */}
      <div className="mt-10 glass rounded-2xl p-6 border border-glass-border flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-primary font-semibold">PCOS / PMOS Companion</p>
          <p className="text-sm text-muted-foreground mt-1">
            Goal check-ins, descriptive trends, clinician visit prep, and granular privacy controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/track" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Track Today</Link>
          <Link to="/insights" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Insights &amp; Goals</Link>
          <Link to="/care" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">My Care</Link>
          <Link to="/settings" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold"><ShieldCheck className="inline h-3.5 w-3.5 mr-1" />Privacy</Link>
        </div>
      </div>
    </main>
  );
}

function CycleRing({ phaseIdx, day, phase }: { phaseIdx: number; day: number; phase: string }) {
  const size = 240;
  const r = size / 2 - 16;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: "var(--gradient-rose-gold)", filter: "blur(45px)", opacity: 0.25 }}
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg width={size} height={size} className="-rotate-90 relative">
        {phases.map((_, i) => {
          const seg = c / phases.length;
          const offset = -i * seg;
          const colors = ["var(--coral)", "var(--rose-gold)", "var(--accent)", "var(--midnight)"];
          return (
            <circle
              key={i}
              cx={size / 2} cy={size / 2} r={r}
              stroke={colors[i]}
              strokeWidth={i === phaseIdx ? 16 : 8}
              fill="none"
              strokeDasharray={`${seg - 6} ${c}`}
              strokeDashoffset={offset}
              opacity={i === phaseIdx ? 1 : 0.3}
              strokeLinecap="round"
              style={{ transition: "all .6s var(--ease-spring)" }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Day {day}</span>
        <span className="font-display text-3xl font-medium mt-1">{phase}</span>
        <span className="mt-1 text-xs text-muted-foreground">phase</span>
      </div>
    </div>
  );
}
