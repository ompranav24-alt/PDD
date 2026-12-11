import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useState } from "react";

interface Props { score: number; size?: number }

function tierFor(score: number) {
  if (score <= 25) return { label: "Low Risk", color: "var(--mint)" };
  if (score <= 50) return { label: "Moderate Risk", color: "var(--amber)" };
  if (score <= 75) return { label: "High Risk", color: "var(--coral)" };
  return { label: "Very High Risk", color: "var(--destructive)" };
}

export function RadialGauge({ score, size = 260 }: Props) {
  const tier = tierFor(score);
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(0);
  const dash = useTransform(mv, (v) => `${(v / 100) * c} ${c}`);

  useEffect(() => {
    const controls = animate(mv, score, { duration: 1.6, ease: [0.34, 1.56, 0.64, 1] });
    const unsub = mv.on("change", (v) => setDisplay(Math.round(v)));
    return () => { controls.stop(); unsub(); };
  }, [score, mv]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--glass-border)" strokeWidth={12} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={tier.color} strokeWidth={12} fill="none" strokeLinecap="round"
          style={{ strokeDasharray: dash, filter: `drop-shadow(0 0 12px ${tier.color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Risk Score</span>
        <span className="font-display text-7xl font-semibold leading-none" style={{ color: tier.color }}>
          {display}
        </span>
        <span className="mt-2 rounded-pill border border-glass-border px-3 py-1 text-xs font-medium" style={{ color: tier.color }}>
          {tier.label}
        </span>
      </div>
    </div>
  );
}
