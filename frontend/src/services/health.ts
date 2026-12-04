import axios from "axios";
const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export async function fetchHealth(){ const r=await axios.get(`${baseURL}/api/health`); return r.data; }
export async function fetchDbHealth(){ const r=await axios.get(`${baseURL}/api/health/db`); return r.data; }
