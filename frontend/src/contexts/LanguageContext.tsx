import React, { createContext, useContext, useState } from "react";
import { messages } from "../locales/messages"; import type { Lang } from "../locales/messages";
const Ctx=createContext<{lang:Lang;toggle:()=>void;t:(k:keyof typeof messages.en)=>string}>({lang:"en",toggle:()=>{},t:(k)=>k});
export function LanguageProvider({children}:{children:React.ReactNode}){
  const [lang,setLang]=useState<Lang>("en");
  const toggle=()=>{ const next=lang==="en"?"ur":"en"; setLang(next); document.documentElement.dir=next==="ur"?"rtl":"ltr"; document.documentElement.lang=next; };
  return <Ctx.Provider value={{lang,toggle,t:(k)=>messages[lang][k]}}>{children}</Ctx.Provider>;
}
export const useLanguage=()=>useContext(Ctx);
