import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Report } from "../lib/mockData";

export type Msg = { role: "user" | "assistant"; content: string };

interface AppContextType {
  report: Report | null;
  setReport: (r: Report | null) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
  chatHistory: Msg[];
  setChatHistory: (history: Msg[]) => void;
  addChatMessage: (msg: Msg) => void;
  apiBaseUrl: string;
  lastPeriodDate: string;
  setLastPeriodDate: (d: string) => void;
  cycleLength: number;
  setCycleLength: (l: number) => void;
  isDoctorSharingEnabled: boolean;
  setIsDoctorSharingEnabled: (val: boolean) => void;
  userToken: string | null;
  userProfile: { name: string; email: string; joinedDate: string } | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

// Helper to calculate cycle day and phase
export function calculateCycleState(lastPeriodDateStr: string, averageLength: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lmp = new Date(lastPeriodDateStr);
  lmp.setHours(0, 0, 0, 0);

  const diffTime = today.getTime() - lmp.getTime();
  const daysSinceLMP = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (daysSinceLMP < 0) {
    return { cycleDay: 1, cyclePhase: "Menstrual" };
  }

  const cycleDay = (daysSinceLMP % averageLength) + 1;

  let cyclePhase = "Follicular";
  if (cycleDay <= 5) {
    cyclePhase = "Menstrual";
  } else if (cycleDay <= averageLength - 15) {
    cyclePhase = "Follicular";
  } else if (cycleDay === averageLength - 14) {
    cyclePhase = "Ovulatory";
  } else {
    cyclePhase = "Luteal";
  }

  return { cycleDay, cyclePhase };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [chatHistory, setChatHistory] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Hi — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜",
    },
  ]);

  const [lastPeriodDate, setLastPeriodDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  });
  const [cycleLength, setCycleLength] = useState<number>(28);
  const [isDoctorSharingEnabled, setIsDoctorSharingEnabled] = useState<boolean>(true);

  // Auth States
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; joinedDate: string } | null>(null);

  // Sync state with localStorage after mounting (to prevent SSR hydration mismatches)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedToken = localStorage.getItem("userToken");
      const storedProfile = localStorage.getItem("userProfile");
      const storedPeriod = localStorage.getItem("lastPeriodDate");
      const storedLength = localStorage.getItem("cycleLength");

      if (storedToken) setUserToken(storedToken);
      if (storedProfile) {
        try {
          const profile = JSON.parse(storedProfile);
          setUserProfile(profile);
          // Load user-specific active report
          const userReport = localStorage.getItem(`activeReport_${profile.email}`);
          if (userReport) {
            setReport(JSON.parse(userReport));
          }
        } catch (_) {}
      }
      if (storedPeriod) setLastPeriodDate(storedPeriod);
      if (storedLength) {
        const num = parseInt(storedLength, 10);
        if (!isNaN(num)) setCycleLength(num);
      }
    }
  }, []);

  useEffect(() => {
    if (userProfile?.name && chatHistory.length === 1 && chatHistory[0].content.includes("Hi —")) {
      setChatHistory([
        {
          role: "assistant",
          content: `Hi ${userProfile.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜`,
        },
      ]);
    }
  }, [userProfile]);

  const setAndStoreReport = (r: Report | null) => {
    setReport(r);
    if (typeof window !== "undefined" && userProfile?.email) {
      if (r) {
        localStorage.setItem(`activeReport_${userProfile.email}`, JSON.stringify(r));
      } else {
        localStorage.removeItem(`activeReport_${userProfile.email}`);
      }
    }
  };

  const addChatMessage = (msg: Msg) => {
    setChatHistory((prev) => [...prev, msg]);
  };

  // Auth functions
  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setUserToken(data.token);
        const profile = {
          name: data.user.name,
          email: data.user.email,
          joinedDate: data.user.joined_date,
        };
        setUserProfile(profile);

        if (typeof window !== "undefined") {
          localStorage.setItem("userToken", data.token);
          localStorage.setItem("userProfile", JSON.stringify(profile));
          // Load user-specific report
          const userReport = localStorage.getItem(`activeReport_${profile.email}`);
          if (userReport) {
            setReport(JSON.parse(userReport));
          } else {
            setReport(null);
          }
        }

        // Update greeting in chat history
        setChatHistory([
          {
            role: "assistant",
            content: `Hi ${data.user.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜`,
          },
        ]);

        return { success: true };
      } else {
        return { success: false, error: data.detail || "Login failed" };
      }
    } catch (err: any) {
      return { success: false, error: "Network error or backend is offline" };
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return { success: true };
      } else {
        return { success: false, error: data.detail || "Signup failed" };
      }
    } catch (err: any) {
      return { success: false, error: "Network error or backend is offline" };
    }
  };

  const logout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("userToken");
      localStorage.removeItem("userProfile");
    }
    setUserToken(null);
    setUserProfile(null);
    setReport(null);
    setChatHistory([
      {
        role: "assistant",
        content: "Hi — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜",
      },
    ]);
  };

  // Sync helper setting states to storage
  const setPeriodAndStore = (d: string) => {
    setLastPeriodDate(d);
    if (typeof window !== "undefined") {
      localStorage.setItem("lastPeriodDate", d);
    }
  };

  const setLengthAndStore = (l: number) => {
    setCycleLength(l);
    if (typeof window !== "undefined") {
      localStorage.setItem("cycleLength", String(l));
    }
  };

  // Compute active report dynamically overriding cycle details
  const computed = calculateCycleState(lastPeriodDate, cycleLength);

  // Override name if user is logged in
  const activeReport: Report | null = report
    ? {
        ...report,
        patient: {
          ...report.patient,
          name: userProfile ? userProfile.name : report.patient.name,
          phenotype: report.patient.phenotype || "A",
        },
        cycleDay: computed.cycleDay,
        cyclePhase: computed.cyclePhase,
      }
    : null;

  return (
    <AppContext.Provider
      value={{
        report: activeReport,
        setReport: setAndStoreReport,
        isLoading,
        setIsLoading,
        chatHistory,
        setChatHistory,
        addChatMessage,
        apiBaseUrl: API_BASE_URL,
        lastPeriodDate,
        setLastPeriodDate: setPeriodAndStore,
        cycleLength,
        setCycleLength: setLengthAndStore,
        isDoctorSharingEnabled,
        setIsDoctorSharingEnabled,
        userToken,
        userProfile,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}
