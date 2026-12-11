// Mock data — exact translation of pcos-compass/src/lib/mockData.ts
export const mockReport = {
  patient: { name: 'Aanya', age: 27, phenotype: 'A' as const, lastReport: '2 days ago' },
  riskScore: 68,
  rotterdam: [
    { label: 'Oligo/Anovulation', met: true },
    { label: 'Hyperandrogenism', met: true },
    { label: 'Polycystic Ovaries (USG)', met: null as boolean | null },
  ],
  contributors: [
    { label: 'LH:FSH ratio 2.8', weight: 18 },
    { label: 'Free Testosterone ↑', weight: 16 },
    { label: 'HOMA-IR 3.4', weight: 14 },
    { label: 'AMH 7.1 ng/mL', weight: 12 },
    { label: 'DENND1A risk allele', weight: 8 },
  ],
  hormones: [
    { name: 'LH', value: 14.2, unit: 'IU/L', ref: [2, 10] as [number,number], status: 'ELEVATED' },
    { name: 'FSH', value: 5.1, unit: 'IU/L', ref: [3, 8] as [number,number], status: 'NORMAL' },
    { name: 'AMH', value: 7.1, unit: 'ng/mL', ref: [1, 4] as [number,number], status: 'ELEVATED' },
    { name: 'Free Testosterone', value: 4.8, unit: 'pg/mL', ref: [0.5, 4.0] as [number,number], status: 'ELEVATED' },
    { name: 'SHBG', value: 22, unit: 'nmol/L', ref: [30, 90] as [number,number], status: 'LOW' },
    { name: 'Fasting Insulin', value: 18, unit: 'µIU/mL', ref: [2, 12] as [number,number], status: 'ELEVATED' },
    { name: 'TSH', value: 2.1, unit: 'mIU/L', ref: [0.4, 4.0] as [number,number], status: 'NORMAL' },
    { name: 'Vitamin D', value: 18, unit: 'ng/mL', ref: [30, 80] as [number,number], status: 'LOW' },
  ],
  differentials: [
    { name: 'Hypothyroidism', note: 'TSH within range — low likelihood' },
    { name: 'Hyperprolactinemia', note: 'Prolactin pending' },
    { name: 'Non-Classical CAH', note: 'Consider 17-OHP if hirsutism progresses' },
    { name: "Cushing's Syndrome", note: 'No clinical features reported' },
  ],
  management: [
    { title: 'Metformin (500–1500 mg/day)', body: 'Consider given HOMA-IR 3.4 — improves insulin sensitivity & ovulation frequency.', tag: 'Insulin' },
    { title: 'Combined OCP', body: 'For cycle regulation & androgen suppression if pregnancy not planned in 6–12 months.', tag: 'Cycle' },
    { title: 'Spironolactone 50–100 mg', body: 'Adjunct anti-androgen if hirsutism/acne persist after 6 months of OCP.', tag: 'Androgen' },
    { title: 'Inositol (Myo + D-chiro 40:1)', body: '2–4 g daily — evidence for ovulation restoration & metabolic improvement.', tag: 'Supplement' },
  ],
  nutrition: {
    macros: [
      { label: 'Protein', pct: 30, color: 'roseGold' },
      { label: 'Healthy Fats', pct: 35, color: 'amber' },
      { label: 'Low-GI Carbs', pct: 35, color: 'mint' },
    ],
    foods: [
      { emoji: '🥬', name: 'Leafy greens' },
      { emoji: '🥑', name: 'Avocado' },
      { emoji: '🫐', name: 'Berries' },
      { emoji: '🥚', name: 'Eggs' },
      { emoji: '🐟', name: 'Wild salmon' },
      { emoji: '🌰', name: 'Walnuts' },
      { emoji: '🫘', name: 'Lentils' },
      { emoji: '🥦', name: 'Cruciferous' },
      { emoji: '🫒', name: 'Olive oil' },
    ],
    supplements: [
      { name: 'Inositol 40:1', dose: '2 g BID' },
      { name: 'Vitamin D3', dose: '2000 IU' },
      { name: 'Omega-3', dose: '1000 mg' },
      { name: 'Magnesium glycinate', dose: '300 mg PM' },
      { name: 'NAC', dose: '600 mg BID' },
    ],
  },
  week: [
    { day: 'Mon', type: 'Strength', color: 'roseGold' },
    { day: 'Tue', type: 'Walk 30m', color: 'mint' },
    { day: 'Wed', type: 'Yoga', color: 'amber' },
    { day: 'Thu', type: 'HIIT 20m', color: 'coral' },
    { day: 'Fri', type: 'Strength', color: 'roseGold' },
    { day: 'Sat', type: 'Hike', color: 'mint' },
    { day: 'Sun', type: 'Rest', color: 'muted' },
  ],
  cyclePhase: 'Follicular',
  cycleDay: 8,
};

export type Report = typeof mockReport;
