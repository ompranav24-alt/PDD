import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, Sparkles, HeartPulse, ShieldCheck, Quote } from "lucide-react";
import { z } from "zod";
import { useAppContext } from "@/store/AppContext";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — PCOSense" },
      { name: "description", content: "Sign in to your PCOSense account to access your personalized PCOS insights." },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(6, "At least 6 characters").max(72),
});

function LoginPage() {
  const navigate = useNavigate();
  const { login, userToken } = useAppContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  useEffect(() => {
    const token = userToken || (typeof window !== "undefined" && localStorage.getItem("userToken"));
    if (token) {
      navigate({ to: "/dashboard" });
    }
  }, [userToken, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const result = await login(parsed.data.email, parsed.data.password);
    setLoading(false);
    
    if (!result.success) {
      toast.error(result.error || "Email or password is incorrect");
      return;
    }
    
    toast.success("Welcome back ✨");
    navigate({ to: "/dashboard" });
  }

  return (
    <main className="relative min-h-[80vh] flex items-center justify-center overflow-hidden px-6 py-12">
      {/* Aurora background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-[20%] left-[20%] h-96 w-96 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }} />
        <div className="absolute top-[40%] right-[20%] h-80 w-80 rounded-full opacity-35 blur-3xl"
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
            <Sparkles className="h-3 w-3" /> PCOSense
          </span>
          <h1 className="font-display text-4xl leading-tight font-medium">
            Welcome <span className="text-gradient-rose">back</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Your cycle, hormones, and AI insights — right where you left them.
          </p>
        </motion.div>

        <motion.form
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.34, 1.56, 0.64, 1] }}
          className="glass shadow-card space-y-4 rounded-3xl p-8"
        >
          <Field
            icon={<Mail className="h-4 w-4" />}
            type="email"
            placeholder="you@email.com"
            label="Email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
          />
          <Field
            icon={<Lock className="h-4 w-4" />}
            type={showPw ? "text" : "password"}
            placeholder="••••••••"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            trailing={
              <button type="button" onClick={() => setShowPw((v) => !v)} className="text-muted-foreground" aria-label="Toggle password">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-between text-[11px]">
            <label className="inline-flex items-center gap-1.5 text-muted-foreground">
              <input type="checkbox" className="h-3.5 w-3.5 rounded border-border accent-[color:var(--primary)] bg-glass" />
              Remember me
            </label>
            <button
              type="button"
              className="font-medium text-primary hover:underline cursor-pointer"
              onClick={() => {
                setShowForgotHelp((v) => !v);
                toast.info("Password recovery options shown below");
              }}
            >
              Forgot password?
            </button>
          </div>

          {showForgotHelp && (
            <div className="rounded-xl bg-primary/10 border border-primary/25 p-3 text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-primary">Account Recovery</p>
              <p>
                Local accounts store salted hashes on your backend server (`users_db.json`). Create a new account via Sign up or ask your local workspace administrator to reset your entry, or explore immediately with Sample Profile on the home page.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-pill text-sm font-semibold text-primary-foreground shadow-card transition active:scale-[0.98] disabled:opacity-70 cursor-pointer"
            style={{ background: "var(--gradient-rose-gold)" }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign in <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>}
          </button>

          <div className="flex items-center justify-center gap-4 pt-2 border-t border-border/10 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-primary" /> HIPAA-aware</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span className="inline-flex items-center gap-1"><HeartPulse className="h-3 w-3 text-primary" /> Clinician-reviewed</span>
          </div>
        </motion.form>

        <p className="text-center text-sm text-muted-foreground">
          New to PCOSense?{" "}
          <Link to="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">
            Create an account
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
      <div className="group flex items-center gap-2 rounded-2xl border border-border/60 bg-background/60 px-3.5 py-3 transition focus-within:border-primary/60 focus-within:bg-background focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_15%,transparent)]">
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
