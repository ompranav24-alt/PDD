import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, User, Sparkles, Check } from "lucide-react";
import { z } from "zod";
import { useAppContext } from "@/store/AppContext";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account — PCOSense" },
      { name: "description", content: "Join PCOSense to get AI-powered, personalized PCOS risk insights and a clinician-ready plan." },
    ],
  }),
  component: SignupPage,
});

const schema = z.object({
  displayName: z.string().trim().min(1, "Add your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(6, "At least 6 characters").max(72),
});

const perks = ["AI risk scoring", "Cycle-aware nutrition", "Doctor-ready report"];

function SignupPage() {
  const navigate = useNavigate();
  const { signup, login, userToken } = useAppContext();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = userToken || (typeof window !== "undefined" && localStorage.getItem("userToken"));
    if (token) {
      navigate({ to: "/dashboard" });
    }
  }, [userToken, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ displayName, email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const result = await signup(parsed.data.displayName, parsed.data.email, parsed.data.password);
    
    if (!result.success) {
      setLoading(false);
      toast.error(result.error || "Signup failed");
      return;
    }
    
    // Auto-login upon successful registration
    const loginResult = await login(parsed.data.email, parsed.data.password);
    setLoading(false);
    
    if (loginResult.success) {
      toast.success("Welcome to PCOSense! ✨");
      navigate({ to: "/dashboard" });
    } else {
      toast.success("Account created! Please sign in. ✨");
      navigate({ to: "/login" });
    }
  }

  return (
    <main className="relative min-h-[80vh] flex items-center justify-center overflow-hidden px-6 py-12">
      {/* Aurora background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-[20%] right-[20%] h-96 w-96 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }} />
        <div className="absolute top-[50%] left-[20%] h-96 w-96 rounded-full opacity-35 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-md space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}
          className="flex flex-col items-center text-center gap-2"
        >
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary/10 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
            <Sparkles className="h-3 w-3" /> Get started
          </span>
          <h1 className="font-display text-4xl leading-tight font-medium">
            Begin your <span className="text-gradient-rose">PCOSense</span> journey
          </h1>
          <p className="text-sm text-muted-foreground">Clinical-grade clarity, designed for you.</p>

          <ul className="mt-3 flex flex-wrap gap-2 justify-center">
            {perks.map((p) => (
              <li key={p} className="inline-flex items-center gap-1 rounded-pill bg-secondary/60 px-2.5 py-1 text-[11px] text-secondary-foreground border border-glass-border">
                <Check className="h-3 w-3 text-primary animate-pulse" /> {p}
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.form
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.34, 1.56, 0.64, 1] }}
          className="glass shadow-card space-y-4 rounded-3xl p-8"
        >
          <Field icon={<User className="h-4 w-4" />} label="Name" type="text" placeholder="Your first name" value={displayName} onChange={setDisplayName} autoComplete="given-name" />
          <Field icon={<Mail className="h-4 w-4" />} label="Email" type="email" placeholder="you@email.com" value={email} onChange={setEmail} autoComplete="email" />
          <Field
            icon={<Lock className="h-4 w-4" />}
            label="Password"
            type={showPw ? "text" : "password"}
            placeholder="At least 6 characters"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            trailing={
              <button type="button" onClick={() => setShowPw((v) => !v)} className="text-muted-foreground" aria-label="Toggle password">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <button
            type="submit"
            disabled={loading}
            className="group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-pill text-sm font-semibold text-primary-foreground shadow-card transition active:scale-[0.98] disabled:opacity-70 cursor-pointer"
            style={{ background: "var(--gradient-rose-gold)" }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create account <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>}
          </button>

          <p className="text-center text-[10px] leading-relaxed text-muted-foreground/80 border-t border-border/10 pt-2">
            By continuing you agree to our care principles. PCOSense supports — never replaces — your clinician.
          </p>
        </motion.form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

function Field({
  icon, label, type, placeholder, value, onChange, autoComplete, trailing,
}: {
  icon: React.ReactNode;
  label: string;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 ml-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-background/60 px-3.5 py-3 transition focus-within:border-primary/60 focus-within:bg-background focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_15%,transparent)]">
        <span className="text-muted-foreground">{icon}</span>
        <input
          type={type}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
        />
        {trailing}
      </div>
    </label>
  );
}
