// PCOSense — plum / rose-gold editorial design system
// Translated from OKLCH CSS variables in styles.css

export const Colors = {
  // Core backgrounds
  background: '#2B1940',      // oklch(0.18 0.05 320)
  card: '#3A2153',            // oklch(0.24 0.06 320)
  popover: '#321E4D',         // oklch(0.22 0.06 320)

  // Text
  foreground: '#FAF5E8',      // oklch(0.97 0.012 80)
  cardForeground: '#FAF5E8',
  mutedForeground: '#A08878', // oklch(0.75 0.025 60)

  // Brand
  primary: '#D4957A',         // oklch(0.78 0.13 25) — rose gold
  primaryForeground: '#2B1940',
  roseGold: '#D4957A',        // alias for primary
  secondary: '#4D2E66',       // oklch(0.32 0.08 325)
  secondaryForeground: '#FAF5E8',

  // Muted
  muted: '#3D2750',           // oklch(0.28 0.05 320)

  // Semantic accents
  accent: '#D45F7A',          // oklch(0.62 0.18 350) — rose
  accentForeground: '#FFFFFF',
  destructive: '#C85A35',     // oklch(0.58 0.22 25)
  destructiveForeground: '#FFFFFF',
  midnight: '#2A2060',        // oklch(0.22 0.06 260) — alias

  // Borders / inputs
  border: 'rgba(250,245,232,0.12)',
  input: 'rgba(250,245,232,0.15)',
  ring: '#D4957A',

  // Named palette
  plum: '#4D2E66',            // oklch(0.32 0.10 325)
  plumDeep: '#2B1940',        // oklch(0.18 0.05 320)
  rose: '#D45F7A',            // oklch(0.62 0.18 350)
  mint: '#6DC9A8',            // oklch(0.78 0.13 165)
  amber: '#D4AA5A',           // oklch(0.80 0.15 75)
  coral: '#C87050',           // oklch(0.70 0.18 30)

  // Glass
  glass: 'rgba(250,245,232,0.07)',
  glassStrong: 'rgba(43,25,64,0.60)',
  glassBorder: 'rgba(250,245,232,0.14)',

  // Transparent helpers
  transparent: 'transparent',
  overlay: 'rgba(43,25,64,0.80)',
  overlayLight: 'rgba(43,25,64,0.60)',
};

// Gradient color pairs (from, to) for LinearGradient
export const Gradients = {
  roseGold: ['#D4957A', '#D45F7A'] as [string, string],   // gradient-rose-gold
  mint:     ['#7DD4B2', '#4DAFAA'] as [string, string],   // gradient-mint
  amber:    ['#E0BE6A', '#C8843A'] as [string, string],   // gradient-amber
  coral:    ['#D07860', '#B04030'] as [string, string],   // gradient-coral
  // Mesh gradient approximation (used as background tint overlay)
  meshColors: ['#4D2E66', '#6A3068', '#3D2766', '#4D3030'] as string[],
};

// Risk tier colors
export function tierColor(score: number): string {
  if (score <= 25) return Colors.mint;
  if (score <= 50) return Colors.amber;
  if (score <= 75) return Colors.coral;
  return Colors.destructive;
}

export function tierLabel(score: number): string {
  if (score <= 25) return 'Low Risk';
  if (score <= 50) return 'Moderate Risk';
  if (score <= 75) return 'High Risk';
  return 'Very High Risk';
}
