import React, { createContext, useContext, useState, ReactNode } from 'react';
import { mockReport, Report } from './mockData';
import { setApiAuthToken } from '../services/api';

export type Msg = { role: 'user' | 'assistant'; content: string };

interface AppContextType {
  report: Report;
  setReport: (r: Report) => void;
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
  // Auth Extensions
  userToken: string | null;
  userProfile: { name: string; email: string; joinedDate: string } | null;
  currentScreen: 'Login' | 'Signup' | 'Main';
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  setCurrentScreen: (screen: 'Login' | 'Signup' | 'Main') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);


export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

// Helper to calculate cycle day and phase
export function calculateCycleState(lastPeriodDateStr: string, averageLength: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lmp = new Date(lastPeriodDateStr);
  lmp.setHours(0, 0, 0, 0);

  const diffTime = today.getTime() - lmp.getTime();
  const daysSinceLMP = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (daysSinceLMP < 0) {
    return { cycleDay: 1, cyclePhase: 'Menstrual' };
  }

  const cycleDay = (daysSinceLMP % averageLength) + 1;

  let cyclePhase = 'Follicular';
  if (cycleDay <= 5) {
    cyclePhase = 'Menstrual';
  } else if (cycleDay <= averageLength - 15) {
    cyclePhase = 'Follicular';
  } else if (cycleDay === averageLength - 14) {
    cyclePhase = 'Ovulatory';
  } else {
    cyclePhase = 'Luteal';
  }

  return { cycleDay, cyclePhase };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<Report>(mockReport);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [chatHistory, setChatHistory] = useState<Msg[]>([
    {
      role: 'assistant',
      content: `Hi ${mockReport.patient.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜`,
    },
  ]);

  const [lastPeriodDate, setLastPeriodDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [cycleLength, setCycleLength] = useState<number>(28);
  const [isDoctorSharingEnabled, setIsDoctorSharingEnabled] = useState<boolean>(true);

  // Auth States
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; joinedDate: string } | null>(null);
  const [currentScreen, setCurrentScreen] = useState<'Login' | 'Signup' | 'Main'>('Login');

  const addChatMessage = (msg: Msg) => {
    setChatHistory((prev) => [...prev, msg]);
  };

  // Auth functions
  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setApiAuthToken(data.token);
        setUserToken(data.token);
        setUserProfile({
          name: data.user.name,
          email: data.user.email,
          joinedDate: data.user.joined_date,
        });
        setCurrentScreen('Main');

        // Update greeting in chat history
        setChatHistory([
          {
            role: 'assistant',
            content: `Hi ${data.user.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜`,
          },
        ]);

        return { success: true };
      } else {
        return { success: false, error: data.detail || 'Login failed' };
      }
    } catch (err: any) {
      return { success: false, error: 'Network error or backend is offline' };
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return { success: true };
      } else {
        return { success: false, error: data.detail || 'Signup failed' };
      }
    } catch (err: any) {
      return { success: false, error: 'Network error or backend is offline' };
    }
  };

  const logout = () => {
    setApiAuthToken(null);
    setUserToken(null);
    setUserProfile(null);
    setCurrentScreen('Login');
  };

  // Compute active report dynamically overriding cycle details
  const computed = calculateCycleState(lastPeriodDate, cycleLength);

  // Override name if user is logged in
  const activeReport: Report = {
    ...report,
    patient: {
      ...report.patient,
      name: userProfile ? userProfile.name : report.patient.name,
    },
    cycleDay: computed.cycleDay,
    cyclePhase: computed.cyclePhase,
  };

  return (
    <AppContext.Provider
      value={{
        report: activeReport,
        setReport,
        isLoading,
        setIsLoading,
        chatHistory,
        setChatHistory,
        addChatMessage,
        apiBaseUrl: API_BASE_URL,
        lastPeriodDate,
        setLastPeriodDate,
        cycleLength,
        setCycleLength,
        isDoctorSharingEnabled,
        setIsDoctorSharingEnabled,
        userToken,
        userProfile,
        currentScreen,
        login,
        signup,
        logout,
        setCurrentScreen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
