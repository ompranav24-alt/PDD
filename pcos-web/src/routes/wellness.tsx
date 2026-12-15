import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { Moon, ExternalLink, Send, Sparkles } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { useAppContext } from "@/store/AppContext";
import { postChatMessage } from "@/services/api";
import { toast } from "sonner";

export const Route = createFileRoute("/wellness")({
  head: () => ({ meta: [{ title: "Wellness — PCOSense" }] }),
  component: WellnessPage,
});

const tabs = ["Nutrition", "Activity", "Lifestyle"] as const;

function WellnessPage() {
  const { report: r, userToken, chatHistory, setChatHistory, addChatMessage } = useAppContext();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Nutrition");

  // Chat States
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Redirect if not logged in
    const token = userToken || (typeof window !== "undefined" && localStorage.getItem("userToken"));
    if (!token) {
      navigate({ to: "/login" });
    }
  }, [userToken, navigate]);

  // Scroll chat to bottom
  useEffect(() => {
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [chatHistory, chatLoading]);

  if (!userToken && (typeof window !== "undefined" && !localStorage.getItem("userToken"))) {
    return null;
  }

  if (!r) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-16 text-center">
        <Reveal>
          <div className="glass shadow-card rounded-3xl p-8 border border-glass-border">
            <h2 className="font-display text-2xl font-medium">Wellness Plan Locked</h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-md mx-auto">
              To calculate your cycle-synced nutrition macros, exercises, and lifestyle guidelines, please analyze your lab reports first.
            </p>
            <div className="mt-6">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-pill px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow cursor-pointer"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                Upload Lab Scan
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
    );
  }

  // Handle chat submission to FastAPI backend
  const handleSendChat = async (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    if (!text || chatLoading) return;

    const newMsg = { role: "user" as const, content: text };
    const nextHistory = [...chatHistory, newMsg];
    setChatHistory(nextHistory);
    if (!overrideText) setChatInput("");
    setChatLoading(true);

    try {
      // Call live backend postChatMessage function
      const reply = await postChatMessage(text, chatHistory, r);
      setChatHistory([...nextHistory, reply]);
    } catch (err: any) {
      setChatHistory([
        ...nextHistory,
        { role: "assistant", content: "I encountered a connectivity issue. Please ensure the backend server is active and try again." }
      ]);
      console.error(err);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Daily Rituals</p>
        <h1 className="mt-1 font-display text-4xl font-medium">Wellness Plan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Synchronize your activities, nutrition macros, and lifestyle goals with your current cycle state.</p>
      </Reveal>

      {/* Grid: Left side wellness logs, Right side persistent chat companion */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left column: Tabs and details cards */}
        <div className="lg:col-span-7 space-y-6">
          {/* Tab switches */}
          <Reveal delay={0.1}>
            <div className="glass flex rounded-pill p-1">
              {tabs.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="relative flex-1 rounded-pill py-3 text-xs font-semibold cursor-pointer transition"
                >
                  {tab === t && (
                    <motion.span
                      layoutId="wellness-pill"
                      className="absolute inset-0 rounded-pill"
                      style={{ background: "var(--gradient-rose-gold)" }}
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative flex items-center justify-center gap-1.5" style={{ color: tab === t ? "var(--primary-foreground)" : "var(--muted-foreground)" }}>
                    {t === "Nutrition" ? "🥗 Nutrition" : t === "Activity" ? "🏃 Activity" : "🌙 Lifestyle"}
                  </span>
                </button>
              ))}
            </div>
          </Reveal>

          {/* Tab Content Panels */}
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {tab === "Nutrition" && (
                <div className="space-y-6">
                  {/* Macros donut chart and detail list */}
                  <div className="glass shadow-card rounded-2xl p-6 border border-glass-border">
                    <h3 className="font-display text-lg mb-4">Macro target breakdown</h3>
                    <div className="flex flex-col sm:flex-row items-center gap-8">
                      <MacroDonut macros={r.nutrition.macros} />
                      <ul className="flex-1 space-y-3 text-sm w-full">
                        {r.nutrition.macros.map((m) => (
                          <li key={m.label} className="flex items-center justify-between border-b border-border/10 pb-2">
                            <span className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-pill" style={{ background: `var(--${m.color})` }} />
                              {m.label}
                            </span>
                            <span className="font-semibold text-foreground">{m.pct}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Prioritize foods list */}
                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prioritize Foods</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {r.nutrition.foods.map((f, i) => (
                        <div
                          key={f.name}
                          className="glass aspect-square flex flex-col items-center justify-center rounded-xl p-3 border border-glass-border shadow-sm transition hover:scale-[1.03]"
                        >
                          <span className="text-3xl">{f.emoji}</span>
                          <span className="mt-2 text-[10px] font-medium text-muted-foreground text-center">{f.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Supplement Stack */}
                  {r.nutrition.supplements.length > 0 && (
                    <div>
                      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Supplement stack</h3>
                      <div className="space-y-2">
                        {r.nutrition.supplements.map((s) => (
                          <SupplementRow key={s.name} {...s} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === "Activity" && (
                <div className="space-y-6">
                  {/* Calender Schedule */}
                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Weekly Training Schedule</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                      {r.week.map((d) => (
                        <div
                          key={d.day}
                          className="glass rounded-xl p-3 text-center border border-glass-border shadow-sm flex flex-col justify-between h-[110px]"
                        >
                          <p className="text-[10px] font-semibold uppercase text-muted-foreground">{d.day}</p>
                          <div
                            className="mx-auto mt-2 h-7 w-7 rounded-lg"
                            style={{ background: d.color === "muted" ? "var(--glass)" : `var(--gradient-${d.color})` }}
                          />
                          <p className="mt-2 text-[10px] font-medium text-foreground truncate">{d.type}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Training Info Box */}
                  <div className="glass shadow-card rounded-2xl p-6 border border-glass-border">
                    <h3 className="font-display text-lg">Cycle-synced training guide</h3>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                      You are in the <strong className="text-primary">{r.cyclePhase}</strong> phase of your cycle (Day {r.cycleDay}). 
                      {r.cyclePhase === "Follicular" || r.cyclePhase === "Ovulatory" 
                        ? " Your energy level signals are rising. This is the optimal window to schedule progressive resistance training and cardiorespiratory load." 
                        : " Progesterone levels indicate active cycle deceleration. Pivot to low-stress yoga, steady-state walking, and restorative recovery."}
                    </p>
                  </div>
                </div>
              )}

              {tab === "Lifestyle" && (
                <div className="space-y-6">
                  {/* Sleep tracking ring details */}
                  <div className="glass shadow-card flex flex-col sm:flex-row items-center gap-6 rounded-2xl p-6 border border-glass-border">
                    <SleepRing />
                    <div className="text-center sm:text-left">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">Last night sleep</p>
                      <p className="font-display text-4xl font-semibold mt-1">7h 24m</p>
                      <p className="text-xs font-semibold text-mint mt-1">Restorative sleep cortisol balanced</p>
                    </div>
                  </div>

                  {/* Stress rating scale */}
                  <div className="glass rounded-2xl p-6 border border-glass-border">
                    <h3 className="font-display text-lg mb-3">How are stress levels today?</h3>
                    <div className="flex justify-between gap-2 mt-4">
                      {["😌", "🙂", "😐", "😟", "😣"].map((e) => (
                        <button key={e} className="grid h-12 w-12 place-items-center rounded-pill bg-glass border border-glass-border text-2xl cursor-pointer hover:bg-glass/80 transition active:scale-90" aria-label={`Select stress level ${e}`}>
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Period integration link */}
                  <Link to="/track" className="glass shadow-card flex items-center justify-between rounded-2xl p-5 border border-glass-border cursor-pointer hover:bg-glass/40 transition">
                    <div className="flex items-center gap-3">
                      <Moon className="h-5 w-5 text-accent" />
                      <div>
                        <p className="font-medium text-sm">Sync cycle tracker</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Open Track &amp; Integrations to log or connect cycle dates</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right column: Persistent AI wellness chat assistant */}
        <div className="lg:col-span-5">
          <div className="glass shadow-card rounded-2xl border border-glass-border flex flex-col h-[520px] overflow-hidden">
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-border/20 px-5 py-4 bg-glass/20">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">PCOSense AI Companion</p>
                <h3 className="font-display text-lg">Wellness Advisor</h3>
              </div>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent">
                <Sparkles className="h-3 w-3 text-accent-foreground animate-pulse" />
              </span>
            </div>

            {/* Message window logs */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-background/20">
              {chatHistory.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs md:text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-glass border border-glass-border text-foreground rounded-bl-md"
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md bg-glass border border-glass-border px-4 py-3 shadow-sm">
                    <div className="flex gap-1.5">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "0ms" }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "150ms" }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Suggestion tags if history is fresh */}
            {chatHistory.length <= 1 && (
              <div className="flex flex-wrap gap-2 px-4 py-3 bg-background/30 border-t border-border/10">
                {["Suggest foods for today", "Exercise details", "Cycle phases", "Inositol dose"].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSendChat(s)}
                    className="rounded-pill border border-border/40 bg-glass px-2.5 py-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer hover:border-muted-foreground/60 transition"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input row */}
            <div className="flex items-center gap-2 border-t border-border/20 p-3 bg-glass/10">
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSendChat(); }}
                placeholder="Ask about your workout, meal plans..."
                className="flex-1 rounded-pill bg-glass px-4 py-3 text-xs md:text-sm outline-none border border-glass-border focus:border-primary/60 focus:bg-background/40 transition"
                disabled={chatLoading}
              />
              <button
                onClick={() => handleSendChat()}
                disabled={chatLoading || !chatInput.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40 cursor-pointer shadow hover:scale-105 active:scale-95 transition"
                aria-label="Send wellness message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

      </div>

      <div className="mt-8 glass rounded-2xl p-5 border border-glass-border flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Sustainable Wellbeing &amp; Reproductive Context</p>
          <p className="text-xs text-muted-foreground mt-1">
            Explore non-weight-centric habits (no streak penalties or &ldquo;good/bad&rdquo; food labels), mood check-ins, and fertility/contraception visit prompts.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/insights" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Goals &amp; Mood Check-In</Link>
          <Link to="/care" className="rounded-pill border border-glass-border bg-glass px-4 py-2 text-xs font-semibold">Fertility &amp; My Care</Link>
        </div>
      </div>
    </main>
  );
}

function MacroDonut({ macros }: { macros: { label: string; pct: number; color: string }[] }) {
  const size = 120;
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--glass)" strokeWidth={14} fill="none" />
      {macros.map((m, i) => {
        const seg = (m.pct / 100) * c;
        const offset = -acc;
        acc += seg + 4;
        return (
          <motion.circle
            key={m.label}
            cx={size / 2} cy={size / 2} r={r}
            stroke={`var(--${m.color})`}
            strokeWidth={14} fill="none" strokeLinecap="round"
            initial={{ strokeDasharray: `0 ${c}` }}
            whileInView={{ strokeDasharray: `${seg - 4} ${c}` }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 * i, duration: 0.9, ease: [0.34, 1.4, 0.64, 1] }}
            style={{ strokeDashoffset: offset }}
          />
        );
      })}
    </svg>
  );
}

function SleepRing() {
  const size = 90;
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--glass)" strokeWidth={8} fill="none" />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r}
        stroke="var(--mint)" strokeWidth={8} fill="none" strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${c}` }}
        whileInView={{ strokeDasharray: `${c * 0.92} ${c}` }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: [0.34, 1.4, 0.64, 1] }}
      />
    </svg>
  );
}

function SupplementRow({ name, dose }: { name: string; dose: string }) {
  const [on, setOn] = useState(true);
  return (
    <div className="glass flex items-center justify-between rounded-lg p-3 border border-glass-border">
      <div>
        <p className="text-sm font-medium">{name}</p>
        <p className="text-[11px] text-muted-foreground">{dose}</p>
      </div>
      <button
        onClick={() => setOn(!on)}
        className="relative h-6 w-11 rounded-pill transition-colors cursor-pointer"
        style={{ background: on ? "var(--gradient-rose-gold)" : "var(--glass)" }}
        aria-label={`Toggle ${name}`}
      >
        <motion.span
          className="absolute top-0.5 h-5 w-5 rounded-pill bg-background shadow"
          animate={{ left: on ? 22 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      </button>
    </div>
  );
}
