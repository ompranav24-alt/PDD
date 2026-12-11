import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Home, FlaskConical, FileText, Salad, User } from "lucide-react";

const tabs = [
  { to: "/", label: "Home", Icon: Home },
  { to: "/analyze", label: "Analyze", Icon: FlaskConical },
  { to: "/report", label: "Report", Icon: FileText },
  { to: "/wellness", label: "Wellness", Icon: Salad },
  { to: "/profile", label: "Profile", Icon: User },
] as const;

export function BottomTabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path === "/login" || path === "/signup") return null;
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-3 left-1/2 z-50 -translate-x-1/2"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="glass-strong shadow-card flex items-center gap-1 rounded-pill px-2 py-2">
        {tabs.map(({ to, label, Icon }) => {
          const active = to === "/" ? path === "/" : path.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              aria-label={label}
              className="relative flex min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-pill px-3 py-2 text-[10px] font-medium"
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-pill"
                  style={{ background: "var(--gradient-rose-gold)" }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Icon
                className="relative h-5 w-5"
                strokeWidth={active ? 2.4 : 1.8}
                style={{ color: active ? "var(--primary-foreground)" : "var(--muted-foreground)" }}
              />
              <span
                className="relative"
                style={{ color: active ? "var(--primary-foreground)" : "var(--muted-foreground)" }}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
