import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, post } from "../services/api";
import type { User } from "../types/api";

interface AuthCtx { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>;
  register: (body: Record<string, unknown>) => Promise<void>; logout: () => Promise<void>; refresh: () => Promise<void> }
const Ctx = createContext<AuthCtx>({ user: null, loading: true, login: async () => {}, register: async () => {}, logout: async () => {}, refresh: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    if (!localStorage.getItem("findback_token")) { setUser(null); setLoading(false); return; }
    try { const r = await api.get<User>("/api/auth/me"); setUser(r.data); }
    catch { localStorage.removeItem("findback_token"); setUser(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const login = async (email: string, password: string) => {
    const data = await post<{ access_token: string; user: User }>("/api/auth/login", { email, password });
    localStorage.setItem("findback_token", data.access_token); setUser(data.user); await refresh();
  };
  const register = async (body: Record<string, unknown>) => {
    const data = await post<{ access_token: string; user: User }>("/api/auth/register", body);
    localStorage.setItem("findback_token", data.access_token); setUser(data.user); await refresh();
  };
  const logout = async () => {
    try { await post("/api/auth/logout"); } catch { /* token discarded locally regardless */ }
    localStorage.removeItem("findback_token"); setUser(null);
  };
  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
