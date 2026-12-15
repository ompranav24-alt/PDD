import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles, User, LogOut, Menu, X } from "lucide-react";
import { AppProvider, useAppContext } from "@/store/AppContext";
import { CompanionProvider, useCompanion } from "@/store/CompanionContext";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass shadow-card max-w-md rounded-2xl p-8 text-center">
        <h1 className="font-display text-6xl">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page isn't part of your wellness journey yet.</p>
        <Link to="/" className="mt-6 inline-block rounded-pill bg-primary px-5 py-2 text-sm font-medium text-primary-foreground">
          Back home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass shadow-card max-w-md rounded-2xl p-8 text-center">
        <h1 className="font-display text-2xl">Something didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Take a breath — try again.</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 rounded-pill bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#2d1b4e" },
      { title: "PCOSense — AI Clinical Decision Support for PCOS" },
      { name: "description", content: "Web-first AI clinical decision support for PCOS. Analyze genomics, blood work, and hormones to deliver a personalized risk score and management plan." },
      { property: "og:title", content: "PCOSense — AI for PCOS" },
      { property: "og:description", content: "Personalized PCOS risk scoring & management — beautifully designed, clinician-ready." },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: `${import.meta.env.BASE_URL}favicon.png` },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=DM+Sans:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <CompanionProvider>
          <RootLayoutInner />
        </CompanionProvider>
      </AppProvider>
    </QueryClientProvider>
  );
}

function RootLayoutInner() {
  const { isPinLocked, unlockWithPin } = useCompanion();
  const [pinEntry, setPinEntry] = useState("");
  const [pinError, setPinError] = useState("");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Toaster position="bottom-left" richColors />
      <NavBar />
      <div className="flex-1">
        {isPinLocked ? (
          <main className="mx-auto max-w-md px-6 py-20 text-center">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!unlockWithPin(pinEntry)) {
                  setPinError("Incorrect PIN");
                } else {
                  setPinError("");
                  setPinEntry("");
                }
              }}
              className="glass shadow-card rounded-3xl p-8 border border-glass-border space-y-4"
            >
              <h1 className="font-display text-2xl font-medium">Privacy Lock Enabled</h1>
              <p className="text-xs text-muted-foreground">Enter your 4-digit PIN to view your PCOSense / PMOS logs.</p>
              <input
                type="password"
                maxLength={4}
                value={pinEntry}
                onChange={(e) => setPinEntry(e.target.value)}
                placeholder="4-digit PIN"
                className="w-40 mx-auto block text-center rounded-xl border border-glass-border bg-glass px-4 py-2 text-base tracking-[0.4em]"
              />
              {pinError && <p className="text-xs text-destructive">{pinError}</p>}
              <button type="submit" className="rounded-pill px-6 py-2 text-xs font-semibold text-primary-foreground cursor-pointer" style={{ background: "var(--gradient-rose-gold)" }}>
                Unlock
              </button>
            </form>
          </main>
        ) : (
          <Outlet />
        )}
      </div>
      <Footer />
    </div>
  );
}

function NavBar() {
  const { userToken, logout, report, userProfile } = useAppContext();
  const { state, exitSampleMode } = useCompanion();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLanding = pathname === "/" || pathname === "";
  const showAppNav = Boolean(userToken || state.sampleMode);

  return (
    <header className="sticky top-0 z-50 w-full glass border-b border-border/40 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        {/* Logo */}
        <Link to={userToken ? "/dashboard" : "/"} className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}icon.png`} alt="PCOSense Logo" className="h-8 w-8 rounded-lg object-contain" />
          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
            PCOSense
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-5">
          {showAppNav ? (
            <>
              <Link to="/" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold" activeOptions={{ exact: true }}>
                Home
              </Link>
              {userToken && (
                <Link to="/dashboard" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                  Dashboard
                </Link>
              )}
              <Link to="/track" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                Track
              </Link>
              <Link to="/insights" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                Insights
              </Link>
              <Link to="/learn" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                Learn
              </Link>
              <Link to="/care" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                My Care
              </Link>
              {userToken && (
                <>
                  <Link to="/analyze" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                    Analyze
                  </Link>
                  <Link to="/wellness" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                    Wellness
                  </Link>
                  <Link to="/report" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                    Report
                  </Link>
                </>
              )}
              <Link to="/settings" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors [&.active]:text-foreground [&.active]:font-semibold">
                Privacy
              </Link>
            </>
          ) : (
            <>
              {isLanding ? (
                <>
                  <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Features
                  </a>
                  <a href="#methodology" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Methodology
                  </a>
                  <a href="#reviews" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Reviews
                  </a>
                </>
              ) : (
                <>
                  <Link to="/" hash="features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Features
                  </Link>
                  <Link to="/" hash="methodology" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Methodology
                  </Link>
                  <Link to="/" hash="reviews" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Reviews
                  </Link>
                </>
              )}
              <Link to="/learn" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Learn (PCOS/PMOS)
              </Link>
            </>
          )}
        </nav>

        {/* Desktop CTAs / Profile info */}
        <div className="hidden lg:flex items-center gap-3">
          {userToken ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="flex items-center gap-2 rounded-pill bg-glass px-4 py-2 hover:bg-glass/80 transition border border-glass-border">
                <User className="h-4 w-4 text-primary animate-pulse" />
                <span className="text-sm font-medium text-foreground">{userProfile?.name || report?.patient?.name || "Profile"}</span>
              </Link>
              <button
                onClick={logout}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors border border-transparent hover:border-destructive/20 cursor-pointer"
                title="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              {state.sampleMode && (
                <button
                  type="button"
                  onClick={exitSampleMode}
                  className="rounded-pill border border-amber/40 bg-amber/10 px-3 py-1.5 text-xs font-semibold text-amber cursor-pointer"
                >
                  Exit Sample
                </button>
              )}
              <Link to="/login" className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors">
                Sign In
              </Link>
              <Link
                to="/signup"
                className="rounded-pill px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:scale-[1.02] active:scale-[0.98] shadow-glow"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile & Tablet menu toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex lg:hidden p-2 rounded-lg hover:bg-glass text-foreground transition cursor-pointer"
          aria-label="Toggle Menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile & Tablet Navigation Dropdown */}
      {isOpen && (
        <div className="lg:hidden border-t border-border/30 bg-background/95 backdrop-blur-md px-6 py-6 space-y-4 shadow-xl">
          {showAppNav ? (
            <>
              <Link
                to="/"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                activeOptions={{ exact: true }}
              >
                Home
              </Link>
              {userToken && (
                <Link
                  to="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                >
                  Dashboard
                </Link>
              )}
              <Link
                to="/track"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Track
              </Link>
              <Link
                to="/insights"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Insights
              </Link>
              <Link
                to="/learn"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Learn (PCOS/PMOS)
              </Link>
              <Link
                to="/care"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                My Care
              </Link>
              {userToken && (
                <>
                  <Link
                    to="/analyze"
                    onClick={() => setIsOpen(false)}
                    className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                  >
                    Analyze
                  </Link>
                  <Link
                    to="/wellness"
                    onClick={() => setIsOpen(false)}
                    className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                  >
                    Wellness
                  </Link>
                  <Link
                    to="/report"
                    onClick={() => setIsOpen(false)}
                    className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                  >
                    Report
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setIsOpen(false)}
                    className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
                  >
                    Profile
                  </Link>
                </>
              )}
              <Link
                to="/settings"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Settings &amp; Privacy
              </Link>
              {userToken ? (
                <div className="pt-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    Logged in as <strong className="text-primary">{userProfile?.name || report?.patient?.name || "Patient"}</strong>
                  </span>
                  <button
                    onClick={() => { logout(); setIsOpen(false); }}
                    className="flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Log Out
                  </button>
                </div>
              ) : (
                <div className="pt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => { exitSampleMode(); setIsOpen(false); }}
                    className="rounded-pill border border-amber/40 bg-amber/10 px-4 py-2 text-xs font-semibold text-amber cursor-pointer"
                  >
                    Exit Sample Profile
                  </button>
                  <Link to="/login" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-primary">
                    Sign In
                  </Link>
                </div>
              )}
            </>
          ) : (
            <>
              <Link
                to="/"
                hash="features"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Features
              </Link>
              <Link
                to="/"
                hash="methodology"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Methodology
              </Link>
              <Link
                to="/"
                hash="reviews"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Reviews
              </Link>
              <Link
                to="/learn"
                onClick={() => setIsOpen(false)}
                className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 border-b border-border/10"
              >
                Learn (PCOS/PMOS)
              </Link>
              <div className="pt-4 flex flex-col gap-3">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="flex justify-center items-center rounded-pill border border-border/60 bg-glass py-3 text-base font-semibold text-foreground"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setIsOpen(false)}
                  className="flex justify-center items-center rounded-pill py-3 text-base font-semibold text-primary-foreground shadow-glow"
                  style={{ background: "var(--gradient-rose-gold)" }}
                >
                  Get Started
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="w-full glass border-t border-border/30 bg-background/50 py-12 mt-20">
      <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}icon.png`} alt="PCOSense Logo" className="h-6 w-6 rounded object-contain" />
            <span className="font-display text-lg font-semibold text-foreground">PCOSense</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground max-w-sm leading-relaxed">
            AI-driven clinical decision support system for PCOS risk identification, hormone mapping, and cycle-synced lifestyle recommendation. Built for proactive self-care.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">App Features</h4>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li><Link to="/analyze" className="hover:text-primary transition-colors">Lab Analysis</Link></li>
            <li><Link to="/wellness" className="hover:text-primary transition-colors">Cycle Wellness</Link></li>
            <li><Link to="/report" className="hover:text-primary transition-colors">Clinician Reports</Link></li>
            <li><Link to="/track" className="hover:text-primary transition-colors">Cycle &amp; Symptom Journal</Link></li>
            <li><Link to="/insights" className="hover:text-primary transition-colors">Descriptive Insights</Link></li>
            <li><Link to="/care" className="hover:text-primary transition-colors">My Care &amp; Visit Prep</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">SaaS Platform</h4>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li><Link to="/login" className="hover:text-primary transition-colors">Sign In</Link></li>
            <li><Link to="/signup" className="hover:text-primary transition-colors">Create Account</Link></li>
            <li><Link to="/learn" className="hover:text-primary transition-colors">PCOS / PMOS Library</Link></li>
            <li><Link to="/settings" className="hover:text-primary transition-colors">Settings &amp; Privacy</Link></li>
            <li><span className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-pill uppercase tracking-wider font-semibold">Beta</span></li>
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 border-t border-border/10 mt-8 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-[10px] text-muted-foreground">
          © {new Date().getFullYear()} PCOSense. All rights reserved. Registered HIPAA compliance aware.
        </p>
        <p className="text-[9px] text-muted-foreground max-w-md text-center md:text-right leading-normal">
          Disclaimer: PCOSense delivers educational decision support. It is not an alternative to professional medical diagnosis, treatment, or advice. Always consult with a licensed clinician.
        </p>
      </div>
    </footer>
  );
}
