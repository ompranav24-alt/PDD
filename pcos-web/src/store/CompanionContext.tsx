import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API_BASE_URL, useAppContext } from "@/store/AppContext";
import {
  buildSampleCompanionState,
  type CareAnnotation,
  type DiagnosisStatus,
  type FertilityGoal,
  type HealthRecordItem,
  type JournalEntry,
  type MedicationLog,
  type MoodCheckin,
  type SleepLogEntry,
  type UserGoalId,
  type WellbeingGoal,
} from "@/lib/companionData";

export interface AccessibilitySettings {
  highContrast: boolean;
  fontScale: "normal" | "lg" | "xl";
  plainLanguage: boolean;
  screenReaderHints: boolean;
}

export interface PrivacySettings {
  consents: {
    reproductiveData: boolean;
    privacyPreservingAnalytics: boolean;
    integrations: boolean;
    communitySharing: boolean;
    researchUse: boolean;
  };
  discreetNotifications: boolean;
  hideSensitiveContent: boolean;
  localOnlyMode: boolean;
  retentionPolicy: "90d" | "1y" | "forever";
  pinCode: string | null;
}

export interface IntegrationsSettings {
  appleHealth: boolean;
  healthConnect: boolean;
  calendarSync: boolean;
  clinicianPortal: boolean;
}

export interface CompanionState {
  onboardingCompleted: boolean;
  sampleMode: boolean;
  goals: UserGoalId[];
  preferredName: string;
  pronouns: string;
  ageRange: string;
  isAdolescentContext: boolean;
  diagnosisStatus: DiagnosisStatus;
  cycleHistoryNote: string;
  relevantConditions: string;
  careTeam: string;
  units: "metric" | "us";
  fertilityGoal: FertilityGoal;
  region: string;
  whatMattersMost: string;
  questionsToAsk: string[];
  visitChecklist: { id: string; label: string; done: boolean }[];
  journalEntries: JournalEntry[];
  medications: MedicationLog[];
  annotations: CareAnnotation[];
  healthRecords: HealthRecordItem[];
  wellbeingGoals: WellbeingGoal[];
  moodCheckins: MoodCheckin[];
  sleepLogs: SleepLogEntry[];
  accessibility: AccessibilitySettings;
  privacy: PrivacySettings;
  integrations: IntegrationsSettings;
  articleFeedback: Record<string, "helpful" | "needs_review">;
  blockedAuthors: string[];
  reportedPostIds: string[];
}

const DEFAULT_CHECKLIST = [
  { id: "vc1", label: "Confirm current medications & supplements", done: false },
  { id: "vc2", label: "Review bleeding dates & cycle gaps", done: false },
  { id: "vc3", label: "Write top priority ('What Matters Most to Me')", done: false },
];

const DEFAULT_WELLBEING_GOALS: WellbeingGoal[] = [
  { id: "wg-1", category: "movement", label: "Enjoyable Movement Minutes", targetNote: "Move in a way that feels supportive today", checkins: [] },
  { id: "wg-2", category: "meals", label: "Regular Nourishing Meals", targetNote: "Steady meals without rigid food rules", checkins: [] },
  { id: "wg-3", category: "sleep", label: "Consistent Sleep Routine", targetNote: "Calm wind-down when possible", checkins: [] },
  { id: "wg-4", category: "hydration", label: "Hydration Check-In", targetNote: "Keep water nearby today", checkins: [] },
  { id: "wg-5", category: "stress_breaks", label: "5-Minute Stress Break", targetNote: "Pause, breathe, or step outside", checkins: [] },
];

export function createDefaultCompanionState(): CompanionState {
  return {
    onboardingCompleted: false,
    sampleMode: false,
    goals: ["understand_symptoms", "track_cycles"],
    preferredName: "",
    pronouns: "",
    ageRange: "25–34",
    isAdolescentContext: false,
    diagnosisStatus: "exploring_symptoms",
    cycleHistoryNote: "",
    relevantConditions: "",
    careTeam: "",
    units: "metric",
    fertilityGoal: "not_focused",
    region: "United States / Global",
    whatMattersMost: "",
    questionsToAsk: [
      "What conditions besides PCOS/PMOS could explain my symptoms?",
      "Which lab or metabolic checks would be helpful at this stage?",
    ],
    visitChecklist: DEFAULT_CHECKLIST,
    journalEntries: [],
    medications: [],
    annotations: [],
    healthRecords: [],
    wellbeingGoals: DEFAULT_WELLBEING_GOALS,
    moodCheckins: [],
    sleepLogs: [],
    accessibility: {
      highContrast: false,
      fontScale: "normal",
      plainLanguage: false,
      screenReaderHints: true,
    },
    privacy: {
      // Explicit opt-in only: zero prechecked consents
      consents: {
        reproductiveData: false,
        privacyPreservingAnalytics: false,
        integrations: false,
        communitySharing: false,
        researchUse: false,
      },
      discreetNotifications: true,
      hideSensitiveContent: false,
      localOnlyMode: true,
      retentionPolicy: "1y",
      pinCode: null,
    },
    integrations: {
      appleHealth: false,
      healthConnect: false,
      calendarSync: false,
      clinicianPortal: false,
    },
    articleFeedback: {},
    blockedAuthors: [],
    reportedPostIds: [],
  };
}

interface CompanionContextValue {
  state: CompanionState;
  updateState: (updater: (prev: CompanionState) => CompanionState) => void;
  enableSampleMode: () => void;
  exitSampleMode: () => void;
  isPinLocked: boolean;
  unlockWithPin: (pin: string) => boolean;
  lockApp: () => void;
  exportAllDataJson: () => string;
  deleteAllCompanionData: () => Promise<void>;
  syncToServerIfAllowed: () => Promise<void>;
}

const CompanionContext = createContext<CompanionContextValue | undefined>(undefined);

export function CompanionProvider({ children }: { children: ReactNode }) {
  const { userProfile, userToken } = useAppContext();
  const [state, setState] = useState<CompanionState>(createDefaultCompanionState);
  const [isPinLocked, setIsPinLocked] = useState(false);

  const storageKey = userProfile?.email
    ? `pcosense_companion_${userProfile.email.toLowerCase()}`
    : "pcosense_companion_guest";

  // Load state from localStorage per user/guest
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CompanionState>;
        const merged: CompanionState = {
          ...createDefaultCompanionState(),
          ...parsed,
          accessibility: { ...createDefaultCompanionState().accessibility, ...(parsed.accessibility || {}) },
          privacy: {
            ...createDefaultCompanionState().privacy,
            ...(parsed.privacy || {}),
            consents: {
              ...createDefaultCompanionState().privacy.consents,
              ...(parsed.privacy?.consents || {}),
            },
          },
          integrations: { ...createDefaultCompanionState().integrations, ...(parsed.integrations || {}) },
        };
        setState(merged);
        if (merged.privacy.pinCode && sessionStorage.getItem("pcosense_pin_unlocked") !== "true") {
          setIsPinLocked(true);
        }
      } else {
        setState(createDefaultCompanionState());
      }
    } catch {
      setState(createDefaultCompanionState());
    }
  }, [storageKey]);

  // Apply accessibility classes to documentElement
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("high-contrast", state.accessibility.highContrast);
    root.classList.remove("text-scale-lg", "text-scale-xl");
    if (state.accessibility.fontScale === "lg") root.classList.add("text-scale-lg");
    if (state.accessibility.fontScale === "xl") root.classList.add("text-scale-xl");
  }, [state.accessibility.highContrast, state.accessibility.fontScale]);

  const persist = (next: CompanionState) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, JSON.stringify(next));
    }
  };

  const updateState = (updater: (prev: CompanionState) => CompanionState) => {
    setState((prev) => {
      const next = updater(prev);
      persist(next);
      return next;
    });
  };

  const enableSampleMode = () => {
    const sample = buildSampleCompanionState();
    updateState((prev) => ({
      ...prev,
      ...sample,
      sampleMode: true,
    }));
  };

  const exitSampleMode = () => {
    updateState(() => createDefaultCompanionState());
  };

  const unlockWithPin = (pin: string) => {
    if (!state.privacy.pinCode || pin === state.privacy.pinCode) {
      setIsPinLocked(false);
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem("pcosense_pin_unlocked", "true");
      }
      return true;
    }
    return false;
  };

  const lockApp = () => {
    if (state.privacy.pinCode) {
      setIsPinLocked(true);
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem("pcosense_pin_unlocked");
      }
    }
  };

  const syncToServerIfAllowed = async () => {
    if (!userToken || state.privacy.localOnlyMode || !state.privacy.consents.reproductiveData) return;
    try {
      await fetch(`${API_BASE_URL}/api/companion/state`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ state }),
      });
    } catch {
      // Local state remains intact even if backend is offline
    }
  };

  const exportAllDataJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      disclaimer: "User-controlled export from PCOSense. Does not diagnose PCOS/PMOS or prescribe treatment.",
      userProfile: userProfile || { name: state.preferredName || "Guest / Sample" },
      companionData: state,
    };
    return JSON.stringify(bundle, null, 2);
  };

  const deleteAllCompanionData = async () => {
    const fresh = createDefaultCompanionState();
    setState(fresh);
    if (typeof window !== "undefined") {
      localStorage.removeItem(storageKey);
    }
    if (userToken) {
      try {
        await fetch(`${API_BASE_URL}/api/companion/state`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${userToken}` },
        });
      } catch {
        // Ignore offline server delete error; local wipe succeeded
      }
    }
  };

  return (
    <CompanionContext.Provider
      value={{
        state,
        updateState,
        enableSampleMode,
        exitSampleMode,
        isPinLocked,
        unlockWithPin,
        lockApp,
        exportAllDataJson,
        deleteAllCompanionData,
        syncToServerIfAllowed,
      }}
    >
      {children}
    </CompanionContext.Provider>
  );
}

export function useCompanion() {
  const ctx = useContext(CompanionContext);
  if (!ctx) throw new Error("useCompanion must be used within CompanionProvider");
  return ctx;
}
