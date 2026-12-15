export type UserGoalId =
  | "understand_symptoms"
  | "track_cycles"
  | "prepare_appointment"
  | "support_wellbeing"
  | "fertility_planning";

export type DiagnosisStatus =
  | "exploring_symptoms"
  | "newly_diagnosed"
  | "established_pcos_pmos"
  | "supporting_someone";

export type FertilityGoal =
  | "trying_to_conceive"
  | "avoiding_pregnancy"
  | "undecided"
  | "not_focused";

export type Provenance = "user" | "app_observation" | "clinician_confirmed";

export type BleedingFlow = "none" | "spotting" | "light" | "medium" | "heavy";

export interface SymptomDomainRatings {
  acneOilySkin: number; // 0 = none, 1..5
  unwantedHairGrowth: number;
  scalpHairChanges: number;
  pelvicDiscomfort: number;
  energy: number; // 1..5
  sleepQuality: number; // 1..5
  mood: number; // 1..5
  appetite: number; // 1..5
  sexualWellbeing: number; // 1..5
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  bleedingFlow: BleedingFlow;
  cycleLengthNote?: number;
  missedOrIrregular: boolean;
  symptoms: SymptomDomainRatings;
  triggers: string;
  localPhotoLabel?: string; // stored locally as reference label/metadata only
  notes: string;
  updatedAt: string;
  editHistory: { editedAt: string; summary: string }[];
}

export interface MedicationLog {
  id: string;
  name: string;
  dose: string;
  startDate: string;
  stopDate?: string;
  reminderTime?: string;
  discreetReminder: boolean;
  perceivedEffects: string;
  provenance: Provenance;
}

export interface CareAnnotation {
  id: string;
  date: string;
  type: "visit" | "lab" | "diagnosis" | "treatment_change";
  title: string;
  detail: string;
  provenance: Provenance;
}

export interface HealthRecordItem {
  id: string;
  kind: "diagnosis" | "test_result" | "allergy" | "care_plan";
  title: string;
  date: string;
  valueOrDetail: string;
  provenance: Provenance;
  followUpDate?: string;
}

export interface WellbeingGoal {
  id: string;
  category: "movement" | "meals" | "sleep" | "hydration" | "stress_breaks";
  label: string;
  targetNote: string;
  checkins: string[]; // dates completed (positive reinforcement only, no streak penalties)
}

export interface MoodCheckin {
  id: string;
  date: string;
  stressLevel: number; // 1..5
  moodNote: string;
  needsSupportFlag: boolean;
}

export interface SleepLogEntry {
  id: string;
  date: string;
  hours: number;
  restedFeeling: "refreshed" | "okay" | "tired";
}

export interface LearningArticle {
  id: string;
  topic: string;
  goals: UserGoalId[];
  title: string;
  summary: string;
  plainSummary: string;
  readingLevel: string;
  author: string;
  reviewer: string;
  evidenceDate: string;
  nextReviewDate: string;
  sources: string[];
}

export const GOAL_OPTIONS: { id: UserGoalId; label: string; desc: string }[] = [
  { id: "understand_symptoms", label: "Understand symptoms", desc: "Connect patterns across cycles, skin, energy, and mood." },
  { id: "track_cycles", label: "Track cycles", desc: "Log bleeding, cycle gaps, medications, and trend history." },
  { id: "prepare_appointment", label: "Prepare for an appointment", desc: "Build a focused one-page visit summary and question list." },
  { id: "support_wellbeing", label: "Support wellbeing", desc: "Gentle non-weight-centric habits for sleep, stress, and meals." },
  { id: "fertility_planning", label: "Fertility planning", desc: "Separate pathways for preconception or contraception care." },
];

export const LEARNING_LIBRARY: LearningArticle[] = [
  {
    id: "pcos-pmos-basics",
    topic: "PCOS / PMOS Basics",
    goals: ["understand_symptoms", "prepare_appointment"],
    title: "PCOS & PMOS Basics: Why Ovarian Appearance Alone Doesn't Tell the Whole Story",
    summary:
      "In 2026, international experts introduced 'polyendocrine metabolic ovarian syndrome' (PMOS) as an updated name alongside PCOS. Ovarian follicle appearance on ultrasound alone never confirms or rules out PCOS/PMOS—clinicians evaluate cycle patterns, androgen features, and look-alike conditions together.",
    plainSummary:
      "PCOS is also called PMOS by some doctors starting in 2026. An ultrasound picture by itself cannot confirm PCOS/PMOS. A doctor looks at your periods, hormone signs, and other possible causes.",
    readingLevel: "Plain language (Grade 7)",
    author: "PCOSense Clinical Education Team",
    reviewer: "Dr. Kavita Rao, MD (Endocrinology) & Lived-Experience Panel",
    evidenceDate: "2026-09-15",
    nextReviewDate: "2027-09-15",
    sources: [
      "2023 International Evidence-Based Guideline for PCOS (Human Reproduction)",
      "Monash University PCOS / PMOS Guideline Resources",
    ],
  },
  {
    id: "menstrual-fertility-contraception",
    topic: "Menstrual & Fertility Health",
    goals: ["track_cycles", "fertility_planning"],
    title: "Irregular Cycles, Fertility Planning, and Contraception Literacy",
    summary:
      "Irregular or infrequent periods do NOT prevent pregnancy or guarantee ovulation predictability. Whether you are trying to conceive, avoiding pregnancy, or undecided, discuss dedicated preconception planning or reliable contraception with your clinician.",
    plainSummary:
      "Having irregular periods does NOT mean you cannot get pregnant, and an app cannot predict ovulation or prevent pregnancy. Talk with your doctor about pregnancy planning or birth control options.",
    readingLevel: "Plain language (Grade 7)",
    author: "PCOSense Reproductive Health Editors",
    reviewer: "Dr. Meera Iyer, OB-GYN",
    evidenceDate: "2026-10-01",
    nextReviewDate: "2027-10-01",
    sources: ["2023 International Evidence-Based Guideline for PCOS", "FDA Consumer Overview of PCOS"],
  },
  {
    id: "metabolic-health-checks",
    topic: "Metabolic Health",
    goals: ["understand_symptoms", "prepare_appointment", "support_wellbeing"],
    title: "Metabolic Health Checks: Glucose, Lipids, Blood Pressure & Sleep",
    summary:
      "Insulin resistance, cholesterol changes, blood pressure, and sleep apnea can occur with PCOS/PMOS at any body size. International guidelines recommend clinician-led screening (such as OGTT/HbA1c, fasting lipids, blood pressure) rather than app-based diagnosis.",
    plainSummary:
      "PCOS/PMOS can affect blood sugar, cholesterol, blood pressure, and sleep at any body size. Your doctor can check these with routine clinic tests.",
    readingLevel: "Standard (Grade 8)",
    author: "PCOSense Metabolic Care Team",
    reviewer: "Dr. Kavita Rao, MD (Endocrinology)",
    evidenceDate: "2026-09-20",
    nextReviewDate: "2027-09-20",
    sources: ["2023 International Evidence-Based Guideline Overview (Monash University)"],
  },
  {
    id: "nourishing-lifestyle",
    topic: "Lifestyle & Wellbeing",
    goals: ["support_wellbeing"],
    title: "Enjoyable Movement, Nourishing Meals & Sleep Without Rigid Rules",
    summary:
      "Evidence supports sustainable, enjoyable movement, regular nourishing meals, and sleep routines—without a single 'PCOS diet', calorie pressure, 'good/bad' food labels, or appearance-focused targets. Health improvements happen independent of weight loss.",
    plainSummary:
      "There is no single 'PCOS diet' or food cure. Gentle regular movement, steady meals you enjoy, and consistent sleep support your wellbeing at any weight.",
    readingLevel: "Plain language (Grade 6)",
    author: "PCOSense Wellbeing & Nutrition Writers",
    reviewer: "Priya Menon, RD, CDE & Patient Advisory Panel",
    evidenceDate: "2026-10-10",
    nextReviewDate: "2027-10-10",
    sources: ["Monash PCOS/PMOS Lifestyle & Wellbeing Guidance"],
  },
  {
    id: "mental-health-stigma",
    topic: "Mental Health & Stigma",
    goals: ["support_wellbeing", "understand_symptoms"],
    title: "Mental Health, Body Image, Stigma & Sexual Wellbeing",
    summary:
      "Anxiety, low mood, body-image pressure, disordered eating risk, and sexual wellbeing concerns are common in PCOS/PMOS and deserve empathetic, clinician-supported care without shame.",
    plainSummary:
      "Stress, anxiety, low mood, and body-image worries are common with PCOS/PMOS. You deserve kind medical and emotional support without blame.",
    readingLevel: "Plain language (Grade 6)",
    author: "PCOSense Behavioral Health Editors",
    reviewer: "Dr. Nisha Verma, PhD (Clinical Health Psychology)",
    evidenceDate: "2026-10-15",
    nextReviewDate: "2027-10-15",
    sources: ["2023 International Evidence-Based Guideline — Emotional Wellbeing"],
  },
  {
    id: "treatment-literacy",
    topic: "Treatment Literacy",
    goals: ["prepare_appointment", "understand_symptoms"],
    title: "Treatment Literacy: Categories of Care & Questions to Ask",
    summary:
      "Medical care may include combined hormonal contraception, insulin sensitizers, anti-androgen therapies, dermatologic treatments, fertility ovulation induction, or behavioral support. This overview helps you prepare questions—never personalized medication advice.",
    plainSummary:
      "Treatments vary by your goals and may include hormone pills, insulin-helping medicines, skin/hair care, or fertility support. Ask your doctor which options fit your health.",
    readingLevel: "Standard (Grade 8)",
    author: "PCOSense Clinical Education Team",
    reviewer: "Dr. Kavita Rao, MD & Dr. Meera Iyer, OB-GYN",
    evidenceDate: "2026-11-01",
    nextReviewDate: "2027-11-01",
    sources: ["Monash PCOS/PMOS Clinical Guideline", "FDA Consumer Overview of PCOS"],
  },
  {
    id: "adolescent-care-context",
    topic: "Adolescents & Caregivers",
    goals: ["understand_symptoms", "prepare_appointment"],
    title: "Adolescents & Caregivers: Why Puberty Makes Assessment Complex",
    summary:
      "In the first years after periods begin, irregular cycles and mild acne are common parts of puberty. Pelvic ultrasound is generally avoided for diagnosing adolescents, and guidelines emphasize careful clinician follow-up rather than self-diagnosis.",
    plainSummary:
      "For teens, irregular periods and acne can be normal while the body grows. Teens should not self-diagnose from an app—a doctor evaluates changes gently over time.",
    readingLevel: "Plain language (Grade 7)",
    author: "PCOSense Adolescent Health Team",
    reviewer: "Dr. Ananya Sen, MD (Adolescent Medicine)",
    evidenceDate: "2026-11-10",
    nextReviewDate: "2027-11-10",
    sources: ["2023 International Evidence-Based Guideline — Adolescent Diagnostic Criteria"],
  },
];

export const MYTH_CHECKS: { myth: string; fact: string; source: string }[] = [
  {
    myth: "A single 'PCOS diet' or cutting all carbohydrates cures PCOS/PMOS.",
    fact: "No single diet cures PCOS/PMOS. Balanced, culturally adaptable meals without 'good/bad' food labels support sustainable energy.",
    source: "Monash PCOS/PMOS Guideline",
  },
  {
    myth: "Irregular cycles mean you cannot conceive and don't need contraception.",
    fact: "Irregular cycles do NOT prevent pregnancy. Ovulation can still happen unpredictably.",
    source: "2023 International Guideline",
  },
  {
    myth: "Multiple ovarian follicles ('cysts') on ultrasound confirm PCOS by themselves.",
    fact: "Ultrasound appearance alone does not tell the whole story and is not recommended for diagnosis in adolescents.",
    source: "2023 International Guideline",
  },
  {
    myth: "Success with PCOS/PMOS is measured only by weight loss.",
    fact: "Wellbeing, cycle clarity, symptom comfort, and metabolic health improve across all body sizes without weight-centric pressure.",
    source: "Monash Lifestyle Guidance",
  },
];

export const INVESTIGATION_EXPLAINERS: { term: string; category: string; explainer: string }[] = [
  {
    term: "LH : FSH Ratio",
    category: "Hormones",
    explainer: "Luteinizing and follicle-stimulating hormones signal ovarian follicles. Values vary across cycle days and medications—your clinician interprets them alongside clinical context.",
  },
  {
    term: "Free / Total Testosterone & SHBG",
    category: "Androgens",
    explainer: "Assesses biochemical androgen levels; reliable testing usually requires stopping hormonal contraception for a clinician-advised period beforehand.",
  },
  {
    term: "OGTT, HbA1c & Fasting Insulin (HOMA-IR)",
    category: "Metabolic",
    explainer: "Clinician-led checks for glucose tolerance and insulin sensitivity. Apps do not diagnose diabetes or metabolic syndrome from self-entered values.",
  },
  {
    term: "Pelvic Ultrasound (PCOM)",
    category: "Imaging",
    explainer: "Counts small follicles and ovarian volume. In adolescents (<8 years post-menarche), ultrasound is generally not used for PCOS/PMOS diagnosis.",
  },
  {
    term: "TSH, Prolactin & 17-OHP",
    category: "Differentials",
    explainer: "Rule-out tests clinicians order to exclude thyroid conditions, hyperprolactinemia, or non-classic adrenal hyperplasia that mimic PCOS/PMOS.",
  },
];

export const FERTILITY_PATHWAYS: Record<
  FertilityGoal,
  {
    title: string;
    summary: string;
    questions: string[];
    safetyNote: string;
  }
> = {
  trying_to_conceive: {
    title: "Preconception & Fertility-Care Preparation",
    summary: "Focus on preconception lab checks, folic acid/prenatal review, cycle pattern tracking for your doctor, and evidence-based ovulation support options.",
    questions: [
      "Which baseline blood pressure, glucose/HbA1c, and thyroid checks should we complete before conception?",
      "Are any of my current medications or supplements unsafe during pregnancy or trying to conceive?",
      "If ovulation is infrequent, when would you recommend first-line ovulation support?",
    ],
    safetyNote: "Tracking cycle dates helps prepare for your visit—it never guarantees ovulation timing or fertility outcomes.",
  },
  avoiding_pregnancy: {
    title: "Contraception & Cycle Support Discussion",
    summary: "Irregular or missed periods do NOT reliably prevent pregnancy. Prepare questions on contraception methods that match your cycle, skin, migraine/clotting history, and preferences.",
    questions: [
      "Which contraception options fit my medical history (e.g., migraine, blood pressure, clotting risk) and cycle goals?",
      "How will contraception affect my bleeding pattern and future lab interpretations?",
      "What backup plan should I know if I miss a dose?",
    ],
    safetyNote: "Never rely on cycle tracking or irregular periods in this app as contraception.",
  },
  undecided: {
    title: "Balanced Reproductive Options Overview",
    summary: "Keep your options open by discussing cycle predictability, endometrial protection if periods are very infrequent, and reversible care choices.",
    questions: [
      "If my periods are more than 35–90 days apart, how do we protect uterine lining health?",
      "What reversible options support symptoms without closing off future fertility plans?",
    ],
    safetyNote: "Irregular cycles do not prevent pregnancy; discuss contraception if pregnancy is not currently desired.",
  },
  not_focused: {
    title: "Symptom Comfort & Long-Term Health Focus",
    summary: "Center care visits on energy, skin/hair comfort, sleep, emotional wellbeing, and routine clinician-led metabolic screening.",
    questions: [
      "How often should we review blood pressure, glucose, and lipid checks for long-term health?",
      "Which options target my most bothersome symptoms right now?",
    ],
    safetyNote: "You can update your reproductive goal anytime in My Care or Settings.",
  },
};

export const URGENT_SUPPORT_BY_REGION: Record<
  string,
  { emergency: string; crisisLine: string; guidance: string }
> = {
  "United States / Global": {
    emergency: "Call 911 or visit the nearest emergency department",
    crisisLine: "988 Suicide & Crisis Lifeline (call or text 988)",
    guidance: "Seek urgent medical care for severe sudden pelvic pain, heavy bleeding soaking 1+ pad/hour for 2 hours, chest pain, or fainting.",
  },
  India: {
    emergency: "Call 112 (National Emergency) or visit nearest emergency care",
    crisisLine: "Tele-MANAS: 14416 or 1800-891-4416 (24/7 free mental health support)",
    guidance: "Seek urgent medical evaluation for sudden severe abdominal pain, heavy bleeding, or feeling unsafe.",
  },
  "United Kingdom": {
    emergency: "Call 999 for emergencies or NHS 111 for urgent medical advice",
    crisisLine: "Samaritans: 116 123 | Text SHOUT to 85258",
    guidance: "Contact NHS 111 or emergency care for severe pain, uncontrolled bleeding, or acute distress.",
  },
  Australia: {
    emergency: "Call 000 for emergencies or Healthdirect 1800 022 222",
    crisisLine: "Lifeline: 13 11 14",
    guidance: "Seek immediate medical care for severe pain, fainting, or heavy bleeding.",
  },
};

export const REPUTABLE_RESOURCES: { name: string; desc: string; url: string }[] = [
  {
    name: "2023 International Evidence-Based Guideline (Human Reproduction)",
    desc: "Global clinical consensus guideline on assessment and management of PCOS.",
    url: "https://academic.oup.com/humrep/article/38/9/1655/7241786",
  },
  {
    name: "Monash University PCOS / PMOS Guideline & Patient Resources",
    desc: "Evidence-based patient toolkits, AskPCOS guidance, and PMOS terminology updates.",
    url: "https://www.monash.edu/medicine/mchri/pcos",
  },
  {
    name: "FDA Consumer Overview of PCOS",
    desc: "Plain-language consumer guide to symptoms, diagnosis, and care discussions.",
    url: "https://www.fda.gov/consumers/womens-health-topics/polycystic-ovary-syndrome-pcos",
  },
];

export const COMMUNITY_SPACES: {
  id: string;
  name: string;
  topic: string;
  guidelines: string;
  samplePosts: { id: string; author: string; roleLabel: string; text: string }[];
}[] = [
  {
    id: "newly-diagnosed",
    name: "Newly Diagnosed & Exploring",
    topic: "Navigating first appointments & PCOS/PMOS terms",
    guidelines: "Respectful peer sharing only. No diagnosing others, no 'cure' claims, no weight shaming.",
    samplePosts: [
      {
        id: "post-1",
        author: "Riya M.",
        roleLabel: "Peer Experience (Not Medical Advice)",
        text: "Bringing a one-page 'What Matters Most to Me' list to my 15-minute clinic visit helped me actually cover my fatigue and sleep questions.",
      },
      {
        id: "post-2",
        author: "Hannah K.",
        roleLabel: "Peer Experience (Not Medical Advice)",
        text: "Hearing my doctor explain that ovarian appearance alone isn't the whole picture took so much stress off my first ultrasound.",
      },
    ],
  },
  {
    id: "wellbeing-habits",
    name: "Gentle Habits & Mental Wellbeing",
    topic: "Sustainable routines without streak pressure",
    guidelines: "Non-weight-centric space. Avoid calorie numbers or 'good/bad' food labels.",
    samplePosts: [
      {
        id: "post-3",
        author: "Samira T.",
        roleLabel: "Peer Experience (Not Medical Advice)",
        text: "Switching to 15-minute afternoon walks and a consistent wind-down routine felt way more doable than rigid workout schedules.",
      },
    ],
  },
];

export function buildSampleCompanionState() {
  const today = new Date();
  const fmt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split("T")[0];
  };

  return {
    onboardingCompleted: true,
    sampleMode: true,
    goals: ["understand_symptoms", "track_cycles", "prepare_appointment"] as UserGoalId[],
    preferredName: "Aanya (Sample)",
    pronouns: "she/her",
    ageRange: "25–34",
    isAdolescentContext: false,
    diagnosisStatus: "newly_diagnosed" as DiagnosisStatus,
    cycleHistoryNote: "Cycles usually 34–42 days; exploring metabolic & sleep patterns.",
    relevantConditions: "Mild insulin resistance noted by clinician",
    careTeam: "Dr. Kavita Rao (Endocrinology), Primary Care Clinic",
    units: "metric" as "metric" | "us",
    fertilityGoal: "undecided" as FertilityGoal,
    region: "United States / Global",
    whatMattersMost: "Managing daytime fatigue, irregular 38-day cycles, and clarifying lab follow-ups.",
    questionsToAsk: [
      "Should we repeat HbA1c or fasting lipids at my next visit?",
      "Could my daytime tiredness be related to sleep quality or iron/Vitamin D levels?",
    ],
    visitChecklist: [
      { id: "vc1", label: "Confirm medications & supplements list", done: true },
      { id: "vc2", label: "Review last 90 days of cycle dates & flow", done: true },
      { id: "vc3", label: "Bring top 2 questions ('What Matters Most')", done: false },
    ],
    journalEntries: [
      {
        id: "j-sample-1",
        date: fmt(-1),
        bleedingFlow: "none" as BleedingFlow,
        cycleLengthNote: 38,
        missedOrIrregular: true,
        symptoms: {
          acneOilySkin: 3,
          unwantedHairGrowth: 2,
          scalpHairChanges: 1,
          pelvicDiscomfort: 1,
          energy: 3,
          sleepQuality: 4,
          mood: 4,
          appetite: 3,
          sexualWellbeing: 4,
        },
        triggers: "Late work screen time",
        notes: "Afternoon walk helped energy; mild jawline breakouts.",
        updatedAt: new Date().toISOString(),
        editHistory: [],
      },
      {
        id: "j-sample-2",
        date: fmt(-6),
        bleedingFlow: "medium" as BleedingFlow,
        cycleLengthNote: 38,
        missedOrIrregular: false,
        symptoms: {
          acneOilySkin: 2,
          unwantedHairGrowth: 2,
          scalpHairChanges: 1,
          pelvicDiscomfort: 3,
          energy: 2,
          sleepQuality: 3,
          mood: 3,
          appetite: 3,
          sexualWellbeing: 3,
        },
        triggers: "Cycle day 2 cramps",
        notes: "Used heating pad and gentle stretching.",
        updatedAt: new Date().toISOString(),
        editHistory: [],
      },
    ] as JournalEntry[],
    medications: [
      {
        id: "m-sample-1",
        name: "Myo-Inositol (User-Entered)",
        dose: "2,000 mg twice daily (as started)",
        startDate: fmt(-45),
        reminderTime: "08:30",
        discreetReminder: true,
        perceivedEffects: "Steady afternoon energy; no stomach upset.",
        provenance: "user" as Provenance,
      },
    ] as MedicationLog[],
    annotations: [
      {
        id: "a-sample-1",
        date: fmt(-14),
        type: "visit" as const,
        title: "Endocrinology Follow-Up",
        detail: "Reviewed cycle timeline and scheduled repeat metabolic panel.",
        provenance: "clinician_confirmed" as Provenance,
      },
    ] as CareAnnotation[],
    healthRecords: [
      {
        id: "hr-1",
        kind: "diagnosis" as const,
        title: "PCOS / PMOS Clinical Evaluation",
        date: fmt(-60),
        valueOrDetail: "Confirmed by endocrinologist after excluding thyroid & prolactin causes.",
        provenance: "clinician_confirmed" as Provenance,
        followUpDate: fmt(30),
      },
      {
        id: "hr-2",
        kind: "test_result" as const,
        title: "Vitamin D (25-OH)",
        date: fmt(-20),
        valueOrDetail: "24 ng/mL (clinician advised discussing supplementation).",
        provenance: "user" as Provenance,
      },
      {
        id: "hr-3",
        kind: "allergy" as const,
        title: "No known drug allergies",
        date: fmt(-60),
        valueOrDetail: "User-entered allergy baseline.",
        provenance: "user" as Provenance,
      },
    ] as HealthRecordItem[],
    wellbeingGoals: [
      {
        id: "wg-1",
        category: "movement" as const,
        label: "Enjoyable Movement (20 min walk / stretch)",
        targetNote: "3–4 days/week, flexible with energy",
        checkins: [fmt(-3), fmt(-1)],
      },
      {
        id: "wg-2",
        category: "sleep" as const,
        label: "Consistent Sleep Wind-Down",
        targetNote: "7.5+ hrs target, screens off 30m before bed",
        checkins: [fmt(-2), fmt(-1)],
      },
      {
        id: "wg-3",
        category: "stress_breaks" as const,
        label: "5-Minute Stress Reset",
        targetNote: "Short breathing or step outside",
        checkins: [fmt(-1)],
      },
    ] as WellbeingGoal[],
    moodCheckins: [
      {
        id: "mc-1",
        date: fmt(-1),
        stressLevel: 2,
        moodNote: "Feeling calmer after organizing visit prep notes.",
        needsSupportFlag: false,
      },
    ] as MoodCheckin[],
    sleepLogs: [
      { id: "sl-1", date: fmt(-1), hours: 7.5, restedFeeling: "refreshed" as const },
    ] as SleepLogEntry[],
  };
}
