import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Sparkles, Dna, TestTube, Syringe, ShieldCheck, HeartPulse, ArrowRight } from "lucide-react";
import { useAppContext } from "@/store/AppContext";
import { useCompanion } from "@/store/CompanionContext";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "PCOSense — Decipher Your Cycle" }] }),
  component: LandingPage,
});

function LandingPage() {
  const { userToken } = useAppContext();
  const { enableSampleMode } = useCompanion();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Client-side GSAP Animations
    const runAnimations = async () => {
      const { default: gsap } = await import("gsap");
      
      // Hero stagger animations
      if (heroRef.current) {
        const elements = heroRef.current.querySelectorAll(".gsap-hero-anim");
        gsap.fromTo(
          elements,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 1.0, stagger: 0.15, ease: "power4.out" }
        );

        // Floating diagnostic report animation
        const reportCard = heroRef.current.querySelector(".gsap-floating-card");
        if (reportCard) {
          gsap.to(reportCard, {
            y: -12,
            duration: 3,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
          });
        }
      }

      // Feature scroll animations using IntersectionObserver to trigger GSAP
      if (featuresRef.current) {
        const cards = featuresRef.current.querySelectorAll(".gsap-feature-card");
        
        // Pre-set initial hidden state on client mount to support instant server render
        gsap.set(cards, { opacity: 0, y: 30, scale: 0.95 });

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                gsap.to(
                  cards,
                  { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.1, ease: "back.out(1.3)" }
                );
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.1 }
        );
        observer.observe(featuresRef.current);
      }
    };

    runAnimations();
  }, []);

  const reviews = [
    { name: "Aanya", age: 28, type: "Phenotype B", text: "Finally a tool that explained my labs in plain language and gave me a plan I could actually follow." },
    { name: "Priya", age: 31, type: "Phenotype A", text: "PCOSense correctly flagged my HOMA-IR resistance. Took the report to my doctor, and got metformin prescribed immediately!" },
    { name: "Meera", age: 25, type: "Phenotype D", text: "The cycle-synced nutrition advice has been a game-changer. My LH/FSH ratio has balanced significantly." },
    { name: "Sarah", age: 29, type: "Phenotype C", text: "I love that it is HIPAA-compliant and uses actual endocrinology science, not just vague advice." },
    { name: "Jessica", age: 33, type: "Phenotype B", text: "Having genomic SNP markers integrated alongside blood panels is lightyears ahead of standard trackers." }
  ];

  return (
    <main className="relative overflow-x-hidden min-h-screen">
      {/* Inline styles for Marquee infinite loop */}
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: flex;
          width: max-content;
          animation: marquee 25s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* Background glowing mesh lights */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[800px] overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] rounded-full opacity-35 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }} />
        <div className="absolute top-[10%] right-[-10%] h-[700px] w-[700px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }} />
      </div>

      {/* ── Section 1: Hero ── */}
      <section ref={heroRef} className="mx-auto max-w-6xl px-6 pt-16 md:pt-28 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="gsap-hero-anim inline-flex items-center gap-1.5 rounded-pill bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Next-Gen PCOS Decision Support
          </div>
          <h1 className="gsap-hero-anim font-display text-5xl md:text-6xl font-medium leading-[1.05] tracking-tight">
            Decipher your hormones with <span className="text-gradient-rose">Clinical AI</span>
          </h1>
          <p className="gsap-hero-anim text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl">
            PCOSense parses genomic SNPs, hormone panels, and blood work to construct your unique Rotterdam phenotype. Receive personalized risk scoring and clinician-ready report binders.
          </p>
          <div className="gsap-hero-anim flex flex-wrap gap-4 pt-2">
            {userToken ? (
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-2 rounded-pill px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                Go to Dashboard <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="group inline-flex items-center gap-2 rounded-pill px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: "var(--gradient-rose-gold)" }}
                >
                  Get Started Free <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-pill border border-border/60 bg-glass px-7 py-3.5 text-base font-semibold text-foreground transition hover:bg-glass/80"
                >
                  Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    enableSampleMode();
                    navigate({ to: "/track" });
                  }}
                  className="inline-flex items-center justify-center rounded-pill border border-primary/30 bg-primary/10 px-6 py-3.5 text-sm font-semibold text-primary transition hover:bg-primary/20 cursor-pointer"
                >
                  Try Sample Profile
                </button>
              </>
            )}
          </div>
          <p className="gsap-hero-anim text-xs text-muted-foreground">
            Supports both <strong>PCOS</strong> and the 2026 term <strong>PMOS</strong> (polyendocrine metabolic ovarian syndrome). Designed for personal tracking &amp; visit prep—never diagnoses PCOS or prescribes treatment.
          </p>
          <div className="gsap-hero-anim flex flex-wrap items-center gap-6 pt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" /> HIPAA-compliant aware</span>
            <span className="h-1.5 w-1.5 rounded-full bg-border" />
            <span className="flex items-center gap-1.5"><HeartPulse className="h-4 w-4 text-primary" /> Evidence-based endocrinology</span>
          </div>
        </div>

        {/* Hero Visual Card (Mock Dashboard) */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="gsap-floating-card gsap-hero-anim glass shadow-card rounded-2xl p-6 w-full max-w-[380px] border border-glass-border">
            <div className="flex items-center justify-between border-b border-border/20 pb-3">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Diagnostic Summary</span>
              <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
            </div>

            <div className="mt-4 flex items-center justify-center">
              <div className="relative h-36 w-36 flex flex-col items-center justify-center">
                <div className="absolute inset-0 rounded-full border-8 border-glass" />
                <div className="absolute inset-0 rounded-full border-8 border-transparent border-t-accent border-r-primary rotate-45" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Risk Score</span>
                <span className="font-display text-3xl font-semibold text-foreground">82%</span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-glass/40 px-3.5 py-2 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Dna className="h-3.5 w-3.5 text-primary" /> FSHR Mutation
                </span>
                <span className="font-semibold text-primary">Positive</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-glass/40 px-3.5 py-2 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <TestTube className="h-3.5 w-3.5 text-accent" /> LH:FSH Ratio
                </span>
                <span className="font-semibold text-accent">2.8 (High)</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-glass/40 px-3.5 py-2 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Syringe className="h-3.5 w-3.5 text-coral" /> Free Testosterone
                </span>
                <span className="font-semibold text-coral">82 pg/mL</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Features Grid ── */}
      <section id="features" ref={featuresRef} className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center max-w-xl mx-auto mb-16 space-y-3">
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Full Platform Ecosystem</p>
          <h2 className="font-display text-4xl font-medium">Engineered for endocrine tracking</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Integrating deep diagnostics extraction with behavioral routines to clarify your cycle phases.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { Icon: Dna, title: "Genomic Pathway Mapping", body: "Scan variants in FSHR, DENND1A, and INSR to isolate underlying pathways behind androgen and insulin receptors.", color: "var(--gradient-rose-gold)", to: userToken ? "/analyze" : "/learn" },
            { Icon: TestTube, title: "Blood & Hormone Analytics", body: "Upload lab PDFs or inputs to calculate Rotterdam metrics, HOMA-IR sensitivity, and progesterone balances.", color: "var(--gradient-amber)", to: userToken ? "/analyze" : "/learn" },
            { Icon: Syringe, title: "Cycle-Synced Wellness", body: "Get daily, automated exercise routines, micro-nutritional supplements, and foods coordinated with your current cycle day.", color: "var(--gradient-mint)", to: userToken ? "/wellness" : "/track" }
          ].map((feat) => (
            <button
              key={feat.title}
              type="button"
              onClick={() => {
                if (feat.to === "/track" && !userToken) enableSampleMode();
                navigate({ to: feat.to });
              }}
              className="gsap-feature-card glass shadow-card rounded-2xl p-6 flex flex-col justify-between h-[280px] border border-glass-border cursor-pointer transition-all duration-300 hover:scale-[1.03] hover:border-primary/50 hover:shadow-glow text-left"
            >
              className="gsap-feature-card glass shadow-card rounded-2xl p-6 flex flex-col justify-between h-[280px] border border-glass-border cursor-pointer transition-all duration-300 hover:scale-[1.03] hover:border-primary/50 hover:shadow-glow"
            >
              <div className="grid h-12 w-12 place-items-center rounded-xl" style={{ background: feat.color }}>
                <feat.Icon className="h-6 w-6 text-primary-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-xl leading-tight font-medium text-foreground">{feat.title}</h3>
                <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">{feat.body}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ── Section 3: Methodology ── */}
      <section id="methodology" className="mx-auto max-w-6xl px-6 py-16 border-t border-border/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">The Rotterdam Criteria</p>
            <h2 className="font-display text-4xl font-medium">Clinician-Grade Phenotyping</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Standard trackers only follow cycle dates. PCOSense utilizes the Rotterdam Consensus benchmarks to map your inputs into Phenotype A, B, C, or D. This ensures your medical folder is fully framed for your next gynecologist or endocrinologist visit.
            </p>
            <div className="space-y-4">
              {[
                { label: "Phenotype A (Classic)", desc: "Hyperandrogenism, Ovulatory dysfunction, and Polycystic ovaries." },
                { label: "Phenotype B (Non-USG Classic)", desc: "Hyperandrogenism and Ovulatory dysfunction." },
                { label: "Phenotype C (Ovulatory)", desc: "Hyperandrogenism and Polycystic ovaries." },
                { label: "Phenotype D (Non-Hyperandrogenic)", desc: "Ovulatory dysfunction and Polycystic ovaries." }
              ].map((p) => (
                <div key={p.label} className="border-l-2 border-primary pl-4 py-1">
                  <h4 className="text-xs font-semibold text-foreground">{p.label}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-6 glass shadow-card rounded-2xl p-6 border border-glass-border">
            <h3 className="font-display text-lg mb-4">Typical Diagnostic Dashboard</h3>
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center py-2 border-b border-border/20">
                <span className="text-muted-foreground">Oligo/Anovulation</span>
                <span className="text-mint font-semibold">Met</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/20">
                <span className="text-muted-foreground">Hyperandrogenism</span>
                <span className="text-mint font-semibold">Met</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground">Polycystic Ovaries (USG)</span>
                <span className="text-muted-foreground uppercase">Need scan</span>
              </div>
            </div>
            <div className="mt-6 p-4 rounded-xl bg-primary/10 border border-primary/20 text-xs text-primary leading-normal">
              📝 PCOSense AI generates detailed diagnostic checklists ready to download as PDF reports.
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 4: Reviews Marquee ── */}
      <section id="reviews" className="py-20 border-t border-border/10">
        <div className="text-center max-w-xl mx-auto mb-12 space-y-3 px-6">
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Community Feedback</p>
          <h2 className="font-display text-4xl font-medium">Loved by thousands of women</h2>
        </div>

        {/* Marquee Loop Wrapper */}
        <div className="w-full overflow-hidden flex py-4 bg-glass/20 border-y border-border/10">
          <div className="animate-marquee">
            {/* Render reviews twice for infinite scroll gapless flow */}
            {[...reviews, ...reviews].map((rev, idx) => (
              <div
                key={`${rev.name}-${idx}`}
                className="glass shadow-card mx-4 w-[280px] shrink-0 rounded-2xl p-5 border border-glass-border flex flex-col justify-between h-[170px]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{rev.name}, {rev.age}</span>
                    <span className="text-[10px] bg-primary/15 text-primary px-2.5 py-0.5 rounded-pill font-medium uppercase">{rev.type}</span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">"{rev.text}"</p>
                </div>
                <div className="flex items-center gap-1 mt-3">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-primary text-[10px]">★</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="glass shadow-card rounded-3xl p-8 md:p-12 text-center relative overflow-hidden border border-glass-border">
          <div className="absolute inset-0 -z-10 opacity-30" style={{ background: "var(--gradient-rose-gold)", filter: "blur(60px)" }} />
          <h2 className="font-display text-3xl md:text-4xl font-medium leading-tight">Start Clarifying Your Hormones Today</h2>
          <p className="mt-4 text-xs md:text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
            Take clinical control of your cycle phases. Receive immediate Rotterdam predictions, actionable food charts, and direct chat assistance.
          </p>
          <div className="mt-8">
            <Link
              to={userToken ? "/dashboard" : "/signup"}
              className="inline-flex items-center gap-2 rounded-pill px-8 py-4 text-sm font-semibold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
              style={{ background: "var(--gradient-rose-gold)" }}
            >
              {userToken ? "Go to Dashboard" : "Get Started Free"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
