import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredToken, setStoredToken } from "../lib/api";

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  role: "user" | "admin";
  is_active: boolean;
  auth_provider: string;
  avatar_hue: number;
  awareness_score: number;
  theme_preference: "dark" | "light" | "system";
  notify_alerts: boolean;
  notify_scan_summary: boolean;
  chatbot_persona: "friendly" | "concise" | "technical";
  chatbot_context_aware: boolean;
  save_chat_history: boolean;
  mask_history_urls: boolean;
  created_at: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (fullName: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiRequest<UserProfile>("/api/auth/me");
      setUser(me);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const data = await apiRequest<{ access_token: string; user: UserProfile }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }
    );
    setStoredToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const register = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<UserProfile> => {
    const data = await apiRequest<{ access_token: string; user: UserProfile }>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, email, password }),
      }
    );
    setStoredToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network error on logout
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
