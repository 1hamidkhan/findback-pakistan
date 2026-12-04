import { useEffect, useState } from "react";
import { fetchHealth } from "../services/health";
export function useHealth(){ const [ok,setOk]=useState<boolean|null>(null); useEffect(()=>{ fetchHealth().then(()=>setOk(true)).catch(()=>setOk(false)); },[]); return ok; }
