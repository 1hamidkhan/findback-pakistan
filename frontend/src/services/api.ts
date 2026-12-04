import axios from "axios";
export const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export const api = axios.create({ baseURL });
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("findback_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use((r) => r, (err) => {
  if (err?.response?.status === 401 && !location.pathname.startsWith("/login")) {
    localStorage.removeItem("findback_token");
    location.href = "/login";
  }
  return Promise.reject(err);
});
export function errorText(e: unknown): string {
  const err = e as { response?: { data?: { detail?: unknown } }; message?: string };
  const d = err?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x: { msg?: string }) => x.msg || JSON.stringify(x)).join("; ");
  return err?.message || "Request failed. Is the backend running?";
}
export const get = async <T,>(url: string, params?: Record<string, unknown>) => (await api.get<T>(url, { params })).data;
export const post = async <T,>(url: string, body?: unknown) => (await api.post<T>(url, body)).data;
export const put = async <T,>(url: string, body?: unknown) => (await api.put<T>(url, body)).data;
export const patch = async <T,>(url: string, body?: unknown) => (await api.patch<T>(url, body)).data;
export const del = async <T,>(url: string) => (await api.delete<T>(url)).data;
