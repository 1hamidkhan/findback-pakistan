import React, { useState } from "react";
import { Link } from "react-router-dom";
import type { CaseItem, MatchItem } from "../types/api";
import { useLanguage } from "../contexts/LanguageContext";
import { IconAlert, IconArrow, IconCheck, IconEye, IconPin, IconSearch, IconUser } from "./icons";

export const inputCls = "fb-input";
export const labelCls = "block text-sm font-semibold text-navy-900 mb-1.5";
export const btnCls =
  "inline-flex items-center justify-center gap-2 bg-brand-600 text-white px-5 py-2.5 rounded-xl font-semibold shadow-card hover:bg-brand-700 active:scale-[.98] transition disabled:opacity-50 disabled:pointer-events-none";
export const btnNavy =
  "inline-flex items-center justify-center gap-2 bg-navy-900 text-white px-5 py-2.5 rounded-xl font-semibold shadow-card hover:bg-navy-800 active:scale-[.98] transition disabled:opacity-50 disabled:pointer-events-none";
export const btnAmber =
  "inline-flex items-center justify-center gap-2 bg-warning text-white px-5 py-2.5 rounded-xl font-semibold shadow-card hover:brightness-110 active:scale-[.98] transition disabled:opacity-50 disabled:pointer-events-none";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 bg-white border border-slate-300 text-navy-900 px-4 py-2.5 rounded-xl font-semibold shadow-card hover:border-navy-300 hover:bg-navy-50 active:scale-[.98] transition disabled:opacity-50 disabled:pointer-events-none";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 bg-error text-white px-5 py-2.5 rounded-xl font-semibold shadow-card hover:brightness-110 active:scale-[.98] transition disabled:opacity-50 disabled:pointer-events-none";
export const btnSm =
  "inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none";
export const cardCls = "fb-card";

export function Spinner({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`fb-skeleton ${className}`} aria-hidden="true" />;
}

export function LoadingState({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="fb-card p-8 mt-4 flex flex-col items-center gap-3 text-navy-800" role="status">
      <Spinner className="w-8 h-8 text-brand-600" />
      <p className="font-medium">{text}</p>
      <div className="w-full max-w-md grid gap-2" aria-hidden="true">
        <Skeleton className="h-4 w-3/4 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
      </div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="fb-card p-8 mt-4 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-navy-50 text-navy-500 flex items-center justify-center">
        <IconSearch className="w-7 h-7" />
      </div>
      <p className="font-bold text-navy-900 mt-3">{title}</p>
      {body && <p className="text-muted text-sm mt-1 max-w-md mx-auto">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 animate-fadeUp">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-navy-950">{title}</h1>
        {subtitle && <p className="text-muted mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {hint && !error && <span className="text-muted text-xs block mt-1">{hint}</span>}
      {error && <span className="text-error text-sm font-medium block mt-1">{error}</span>}
    </label>
  );
}

export function ErrorBox({ text }: { text: string }) {
  return text ? (
    <div role="alert" className="flex gap-2.5 bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-xl my-3 shadow-card animate-fadeUp">
      <IconAlert className="w-5 h-5 shrink-0 mt-0.5 text-error" />
      <p className="text-sm font-medium leading-relaxed">{text}</p>
    </div>
  ) : null;
}

export function SuccessBox({ text }: { text: string }) {
  return text ? (
    <div role="status" className="flex gap-2.5 bg-brand-50 border border-brand-200 text-brand-900 p-3.5 rounded-xl my-3 shadow-card animate-fadeUp">
      <IconCheck className="w-5 h-5 shrink-0 mt-0.5 text-brand-600" />
      <p className="text-sm font-medium leading-relaxed">{text}</p>
    </div>
  ) : null;
}

export function InfoBox({ text }: { text: string }) {
  return text ? (
    <div className="flex gap-2.5 bg-navy-50 border border-navy-100 text-navy-900 p-3.5 rounded-xl my-3 shadow-card">
      <p className="text-sm leading-relaxed">{text}</p>
    </div>
  ) : null;
}

/** Colour-coded status pill for case / match / verification statuses. */
export function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  let dot = "bg-slate-400";
  if (s.includes("verified") || s.includes("approved") || s === "matched") { cls = "bg-brand-50 text-brand-800 border-brand-200"; dot = "bg-brand-600"; }
  else if (s.includes("reject") || s.includes("suspend")) { cls = "bg-red-50 text-red-800 border-red-200"; dot = "bg-error"; }
  else if (s.includes("review") || s.includes("pending") || s.includes("candidate")) { cls = "bg-amber-50 text-amber-900 border-amber-200"; dot = "bg-warning"; }
  else if (s.includes("more information") || s.includes("reverification")) { cls = "bg-orange-50 text-orange-900 border-orange-200"; dot = "bg-warning"; }
  else if (s === "active" || s.includes("under review")) { cls = "bg-navy-50 text-navy-800 border-navy-200"; dot = "bg-royal-600"; }
  else if (s.includes("closed")) { cls = "bg-slate-100 text-slate-600 border-slate-200"; dot = "bg-slate-400"; }
  else if (s.includes("unread")) { cls = "bg-brand-50 text-brand-800 border-brand-200"; dot = "bg-brand-600"; }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function ScoreRing({ score, size = 76 }: { score: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, score));
  const r = 32;
  const c = 2 * Math.PI * r;
  const color = pct >= 75 ? "#0F9D8A" : pct >= 50 ? "#D97706" : "#64748B";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Similarity score ${pct.toFixed(0)} percent`}>
      <svg width={size} height={size} viewBox="0 0 80 80" className="-rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#E5EAF1" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset .7s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-extrabold text-navy-950 leading-none" style={{ fontSize: size * 0.26 }}>{pct.toFixed(0)}%</span>
        <span className="text-[9px] font-semibold text-muted uppercase tracking-wide">similar</span>
      </div>
    </div>
  );
}

export function ScoreBar({ label, similarity }: { label: string; similarity: number }) {
  const pct = Math.round(similarity * 100);
  const color = pct >= 75 ? "bg-brand-600" : pct >= 50 ? "bg-warning" : pct > 0 ? "bg-royal-400" : "bg-slate-300";
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-32 shrink-0 text-slate-700 capitalize">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
        <div className={`${color} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-11 text-end text-navy-900 font-bold tabular-nums">{pct}%</span>
    </div>
  );
}

function fieldLabel(f: string) { return f.replaceAll("_", " "); }

export function MatchCard({ m, actions }: { m: MatchItem; actions?: React.ReactNode }) {
  const { t } = useLanguage();
  const overall = Math.max(0, Math.min(100, m.final_score));
  const overallColor = overall >= 75 ? "bg-brand-600" : overall >= 50 ? "bg-warning" : "bg-muted";
  return (
    <article className="fb-card p-5 hover:shadow-lift transition animate-fadeUp">
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex flex-col items-center gap-2">
          <ScoreRing score={m.final_score} />
          <div className="w-[76px]" aria-hidden="true">
            <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
              <div className={`${overallColor} h-full rounded-full transition-all duration-500`} style={{ width: `${overall}%` }} />
            </div>
            <p className="text-[10px] font-semibold text-muted text-center mt-1">Overall {overall.toFixed(0)}%</p>
          </div>
        </div>
        <div className="flex-1 min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-navy-950">{m.missing_case_ref || "Missing"}</span>
            <span className="text-slate-400" aria-hidden="true">↔</span>
            <span className="font-bold text-navy-950">{m.found_case_ref || "Found"}</span>
            <StatusBadge status={m.status} />
          </div>
          <p className="text-xs text-muted mt-1">
            {t("score")} · Algorithm {m.algorithm_version} v{m.version} · {new Date(m.calculated_at).toLocaleDateString()}
          </p>
          <div className="grid gap-1.5 mt-3">
            {Object.entries(m.per_field_scores || {}).map(([k, v]) => (
              <ScoreBar key={k} label={fieldLabel(k)} similarity={v.similarity} />
            ))}
          </div>
          {(m.available_fields?.length > 0 || m.conflicting_fields?.length > 0 || m.missing_fields?.length > 0) && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {m.available_fields?.map((f) => (
                <span key={`a-${f}`} className="fb-chip bg-brand-50 text-brand-800 border-brand-200">
                  <IconCheck className="w-3.5 h-3.5" /> Matches: {fieldLabel(f)}
                </span>
              ))}
              {m.conflicting_fields?.map((f) => (
                <span key={`c-${f}`} className="fb-chip bg-red-50 text-red-800 border-red-200">
                  <IconAlert className="w-3.5 h-3.5" /> Conflict: {fieldLabel(f)}
                </span>
              ))}
              {m.missing_fields?.map((f) => (
                <span key={`m-${f}`} className="fb-chip bg-slate-100 text-slate-600 border-slate-200 font-medium">
                  Missing: {fieldLabel(f)}
                </span>
              ))}
            </div>
          )}
          <Link className="inline-flex items-center gap-1.5 text-brand-700 font-semibold mt-3 hover:text-brand-800 hover:gap-2.5 transition-all" to={`/matches/${m.id}`}>
            View details <IconArrow className="w-4 h-4 rtl:rotate-180" />
          </Link>
          {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </article>
  );
}

function initials(name: string | null | undefined): string | null {
  const n = (name || "").trim();
  if (!n) return null;
  const parts = n.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  const out = (first + last).toUpperCase();
  return out || null;
}

export function CaseCard({ c }: { c: CaseItem }) {
  const missing = c.case_type === "missing";
  const ini = initials(c.full_name);
  return (
    <article className="fb-card overflow-hidden hover:shadow-lift hover:-translate-y-0.5 transition animate-fadeUp">
      <div className={`h-1.5 ${missing ? "bg-navy-900" : "bg-brand-600"}`} aria-hidden="true" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="font-bold text-navy-950 tracking-tight">{c.case_id}</span>
          <StatusBadge status={c.status} />
        </div>
        <div className="flex items-center gap-3 mt-3">
          <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${missing ? "bg-navy-50 text-navy-700" : "bg-brand-50 text-brand-700"}`} aria-hidden="true">
            {ini || <IconUser className="w-5 h-5" />}
          </span>
          <div className="min-w-0">
            <p className="text-navy-900 font-semibold text-[17px] leading-snug truncate">{c.full_name || "Unknown name"}</p>
            <p className="text-sm text-muted">
              {[c.gender, c.estimated_age ? `Age ${c.estimated_age}` : null].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        {(c.city || c.province) && (
          <p className="text-sm text-muted mt-2 flex items-center gap-1">
            <IconPin className="w-4 h-4 text-navy-400 shrink-0" />
            {[c.city, c.district, c.province].filter(Boolean).join(", ")}
          </p>
        )}
        {c.clothing && <p className="text-sm text-muted mt-1.5 line-clamp-2">Clothing: {c.clothing}</p>}
        <Link className="inline-flex items-center gap-1.5 text-brand-700 font-semibold mt-3 hover:text-brand-800 hover:gap-2.5 transition-all" to={`/${c.case_type}/${c.id}`}>
          <IconEye className="w-4 h-4" /> View case
        </Link>
      </div>
    </article>
  );
}

export function Pagination({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const windowPages = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).filter((p) => p >= 1 && p <= pages);
  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 mt-6" aria-label="Pagination">
      <button className={btnGhost} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      {windowPages.map((p) => (
        <button key={p} onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined}
          className={`min-w-10 h-10 px-2 rounded-xl text-sm font-semibold tabular-nums transition ${p === page ? "bg-navy-900 text-white shadow-card" : "bg-white border border-slate-300 text-navy-900 hover:bg-navy-50"}`}>
          {p}
        </button>
      ))}
      <span className="text-muted text-sm font-medium tabular-nums px-1">Page {page} of {pages} · {total} results</span>
      <button className={btnGhost} disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  );
}

export function ConfirmDialog({ open, title, body, onConfirm, onCancel }: { open: boolean; title: string; body: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px] flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="bg-white rounded-2xl shadow-lift p-6 max-w-md w-full animate-scaleIn">
        <h3 className="font-bold text-lg text-navy-950">{title}</h3>
        <p className="text-slate-700 mt-2 leading-relaxed">{body}</p>
        <div className="flex gap-2 mt-5 justify-end">
          <button className={btnGhost} onClick={onCancel}>Cancel</button>
          <button className={btnCls} onClick={onConfirm}>Confirm</button>
        </div>
      </div>
    </div>
  );
}

export function useConfirm() {
  const [state, setState] = useState<{ title: string; body: string; action: () => void } | null>(null);
  const ask = (title: string, body: string, action: () => void) => setState({ title, body, action });
  const dialog = state ? (
    <ConfirmDialog open title={state.title} body={state.body}
      onCancel={() => setState(null)} onConfirm={() => { const a = state.action; setState(null); a(); }} />
  ) : null;
  return { ask, dialog };
}
