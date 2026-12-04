import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { get, post, put, errorText } from "../services/api";
import type { CaseItem, Paged } from "../types/api";
import { CaseCard, Pagination, ErrorBox, SuccessBox, Field, inputCls, btnCls, btnGhost, useConfirm, PageHeader, EmptyState, LoadingState, StatusBadge } from "../components/ui";
import CaseForm from "../components/CaseForm";
import PhotoUpload from "../components/PhotoUpload";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { IconHandHeart, IconLink, IconPhone, IconPin, IconSearch, IconShield, IconUserSearch, IconX } from "../components/icons";

const TEAL = "#0F9D8A";
const NAVY = "#102A43";

function ReportHeader({ kind, title, subtitle }: { kind: "missing" | "found"; title: string; subtitle: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 animate-fadeUp">
      <div className="flex items-start gap-3.5 min-w-0">
        <span className="w-12 h-12 rounded-2xl text-white shadow-lift flex items-center justify-center shrink-0"
          style={{ background: kind === "missing" ? `linear-gradient(135deg, ${NAVY}, #2563EB)` : `linear-gradient(135deg, ${TEAL}, #2563EB)` }}>
          {kind === "missing" ? <IconUserSearch className="w-6 h-6" /> : <IconHandHeart className="w-6 h-6" />}
        </span>
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#102A43]">{title}</h1>
          <p className="text-[#64748B] mt-1 max-w-2xl">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-medium shadow-card" style={{ backgroundColor: "#ECFDF5", borderColor: "#A7F3D0", color: "#065F46" }}>
        <IconShield className="w-[18px] h-[18px] shrink-0" />
        <span>Contacts stay private · Verified manually, no OTP</span>
      </div>
    </div>
  );
}

export function ReportMissingPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <ReportHeader kind="missing" title="Missing Person Registration" subtitle="Tell us everything you know — unknown details can be marked Unknown. Matching starts automatically on submission." />
      <div className="mt-5"><CaseForm kind="missing" /></div>
    </div>
  );
}
export function ReportFoundPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <ReportHeader kind="found" title="Found Person Registration" subtitle="You can report a found person even if their name is unknown. Your contact details stay private." />
      <div className="mt-5"><CaseForm kind="found" /></div>
    </div>
  );
}

const FILTER_LABELS: Record<string, string> = {
  q: "Search", case_number: "Case Number", father_name: "Father Name", gender: "Gender",
  province: "Province", district: "District", tehsil: "Tehsil", city: "City", village: "Village",
  age_min: "Age min", age_max: "Age max", status: "Status", date_from: "Date from", date_to: "Date to", sort: "Sort",
};

export function SearchPage({ kind }: { kind: "missing" | "found" }) {
  const { t } = useLanguage();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<CaseItem> | null>(null);
  const [error, setError] = useState("");
  const load = async (p = page, f = filters) => {
    try {
      const params: Record<string, unknown> = { page: p, page_size: 12 };
      Object.entries(f).forEach(([k, v]) => { if (v) params[k] = v; });
      setData(await get<Paged<CaseItem>>(`/api/search/${kind}`, params)); setError("");
    } catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(1, {}); }, [kind]);
  const set = (k: string, v: string) => setFilters((s) => ({ ...s, [k]: v }));
  const clear = () => { setFilters({}); setPage(1); load(1, {}); };
  const removeFilter = (k: string) => {
    const next = { ...filters, [k]: k === "sort" ? "newest" : "" };
    setFilters(next); setPage(1); load(1, next);
  };
  const activeFilters = Object.entries(filters).filter(([k, v]) => v && !(k === "sort" && v === "newest"));
  return (
    <div className="animate-fadeUp">
      <PageHeader
        title={kind === "missing" ? t("searchMissing") : t("searchFound")}
        subtitle="Public results never show contact numbers or private addresses."
      />
      <ErrorBox text={error} />
      <form className="fb-card p-5 mt-5" onSubmit={(e) => { e.preventDefault(); setPage(1); load(1); }}>
        <div className="flex items-center gap-2.5 mb-4">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-card" style={{ backgroundColor: kind === "missing" ? NAVY : TEAL }}>
            {kind === "missing" ? <IconUserSearch className="w-5 h-5" /> : <IconHandHeart className="w-5 h-5" />}
          </span>
          <h2 className="font-bold text-[#102A43]">Search filters</h2>
          {data && <span className="ms-auto text-sm font-semibold" style={{ color: TEAL }}>{data.total} result{data.total === 1 ? "" : "s"}</span>}
        </div>
        <div className="grid md:grid-cols-4 gap-3.5">
          <Field label="Search text"><input dir="auto" className={inputCls} value={filters.q || ""} onChange={(e) => set("q", e.target.value)} placeholder="Name, case ID, city…" /></Field>
          <Field label="Case Number"><input className={inputCls} value={filters.case_number || ""} onChange={(e) => set("case_number", e.target.value)} placeholder="FB-M-2026-000001" /></Field>
          <Field label={t("fatherName")}><input dir="auto" className={inputCls} value={filters.father_name || ""} onChange={(e) => set("father_name", e.target.value)} /></Field>
          <Field label="Gender"><select className={inputCls} value={filters.gender || ""} onChange={(e) => set("gender", e.target.value)}>
            <option value="">Any</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></Field>
          <Field label={t("province")}><input className={inputCls} value={filters.province || ""} onChange={(e) => set("province", e.target.value)} /></Field>
          <Field label={t("district")}><input className={inputCls} value={filters.district || ""} onChange={(e) => set("district", e.target.value)} /></Field>
          <Field label="Tehsil"><input className={inputCls} value={filters.tehsil || ""} onChange={(e) => set("tehsil", e.target.value)} /></Field>
          <Field label={t("city")}><input className={inputCls} value={filters.city || ""} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label="Village"><input className={inputCls} value={filters.village || ""} onChange={(e) => set("village", e.target.value)} /></Field>
          <Field label="Age min"><input type="number" className={inputCls} value={filters.age_min || ""} onChange={(e) => set("age_min", e.target.value)} /></Field>
          <Field label="Age max"><input type="number" className={inputCls} value={filters.age_max || ""} onChange={(e) => set("age_max", e.target.value)} /></Field>
          <Field label={t("status")}><select className={inputCls} value={filters.status || ""} onChange={(e) => set("status", e.target.value)}>
            <option value="">Any</option><option value="active">Active</option><option value="matched">Matched</option><option value="closed">Closed</option></select></Field>
          <Field label="Date from"><input type="date" className={inputCls} value={filters.date_from || ""} onChange={(e) => set("date_from", e.target.value)} /></Field>
          <Field label="Date to"><input type="date" className={inputCls} value={filters.date_to || ""} onChange={(e) => set("date_to", e.target.value)} /></Field>
          <Field label="Sort"><select className={inputCls} value={filters.sort || "newest"} onChange={(e) => set("sort", e.target.value)}>
            <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option></select></Field>
          <div className="flex items-end gap-2">
            <button className={btnCls + " flex-1"}><IconSearch className="w-4 h-4" /> {t("search")}</button>
            <button type="button" className={btnGhost} onClick={clear}>Clear</button>
          </div>
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">Active filters</span>
            {activeFilters.map(([k, v]) => (
              <button key={k} type="button" onClick={() => removeFilter(k)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border px-2.5 py-1 transition hover:bg-red-50 hover:border-red-200 hover:text-red-800"
                style={{ backgroundColor: "#EEF6FF", borderColor: "#BFDBFE", color: NAVY }}
                aria-label={`Remove ${FILTER_LABELS[k] || k} filter`}>
                {FILTER_LABELS[k] || k}: <span dir="auto">{v}</span>
                <IconX className="w-3.5 h-3.5" />
              </button>
            ))}
            <button type="button" onClick={clear} className="text-xs font-semibold hover:underline" style={{ color: "#2563EB" }}>Clear all</button>
          </div>
        )}
      </form>
      {!data
        ? <LoadingState text={t("loading")} />
        : data.items.length === 0
          ? <EmptyState title="No cases found" body="No cases match these filters. Try widening the search — a different spelling or a broader location often helps." />
          : (
            <>
              <p className="text-sm text-[#64748B] mt-5 font-medium">{data.total} result{data.total === 1 ? "" : "s"} found</p>
              <div className="grid md:grid-cols-3 gap-4 mt-3">{data.items.map((c) => <CaseCard key={c.id} c={c} />)}</div>
            </>
          )}
      {data && <Pagination page={page} total={data.total} pageSize={12} onPage={(p) => { setPage(p); load(p); }} />}
    </div>
  );
}

export function CaseDetailsPage({ kind }: { kind: "missing" | "found" }) {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { ask, dialog } = useConfirm();
  const [c, setC] = useState<CaseItem | null>(null);
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const [editCity, setEditCity] = useState(""); const [editClothing, setEditClothing] = useState("");
  const load = async () => {
    try { const data = await get<CaseItem>(`/api/${kind}/${id}`); setC(data); setEditCity(data.city || ""); setEditClothing(data.clothing || ""); }
    catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(); }, [id]);
  if (!c) return <div><ErrorBox text={error} />{!error && <LoadingState text="Loading case…" />}</div>;
  const isOwner = !!c.contacts;
  const groups: { title: string; rows: [string, unknown][] }[] = [
    { title: "Personal", rows: [
      ["Full Name", c.full_name || "Unknown"], ["Father Name", c.father_name || "—"], ["Mother Name", c.mother_name || "—"],
      ["Gender", c.gender], ["Estimated Age", c.estimated_age ?? "—"],
      [kind === "missing" ? "Missing Date" : "Found Date", c.event_date || "—"],
      ["Other Known Names", c.nicknames], ["Nationality", c.nationality], ["Marital Status", c.marital_status],
    ]},
    { title: "Location", rows: [
      ["Province", c.province], ["District", c.district], ["Tehsil", c.tehsil], ["City", c.city],
      ["Town", c.town], ["Village", c.village], ["Union Council", c.union_council],
      ...(kind === "missing"
        ? ([["Last-Seen Location", c.last_seen_location]] as [string, unknown][])
        : ([["General Care Location", c.general_care_location]] as [string, unknown][])),
      ["Location Detail", c.location_detail],
    ]},
    { title: "Description", rows: [
      ["Hair Colour", c.hair_colour], ["Hair Description", c.hair_description], ["Eye Colour", c.eye_colour],
      ["Skin Tone", c.skin_tone], ["Identification Marks", c.identifying_marks], ["Clothing", c.clothing],
      ["Other Physical", c.other_physical], ["Description", c.description], ["Circumstances", c.circumstances],
      ...(kind === "found"
        ? ([["Safety Status", c.current_safety_status], ["Care Arrangement", c.care_arrangement], ["Finder Type", c.finder_type]] as [string, unknown][])
        : []),
    ]},
  ];
  const saveEdit = async () => {
    try { await put(`/api/${kind}/${id}`, { city: editCity, clothing: editClothing, summary: "Updated from case page" }); setOk("Case updated. Matching re-run."); await load(); }
    catch (e) { setError(errorText(e)); }
  };
  const requestClosure = async () => {
    try { await post(`/api/${kind}/${id}/request-closure`, { reason: "Requested from case page" }); setOk("Closure requested for administrator review."); await load(); }
    catch (e) { setError(errorText(e)); }
  };
  return (
    <div className="max-w-4xl mx-auto animate-fadeUp">
      {dialog}
      <button className="font-semibold hover:underline" style={{ color: "#2563EB" }} onClick={() => navigate(-1)}>← Back</button>
      <div className="fb-card overflow-hidden mt-3">
        <div className="h-2" style={{ background: kind === "missing" ? `linear-gradient(90deg, ${NAVY}, #2563EB)` : `linear-gradient(90deg, ${TEAL}, #2563EB)` }} aria-hidden="true" />
        <div className="p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="w-12 h-12 rounded-2xl text-white shadow-lift flex items-center justify-center shrink-0"
                style={{ background: kind === "missing" ? `linear-gradient(135deg, ${NAVY}, #2563EB)` : `linear-gradient(135deg, ${TEAL}, #2563EB)` }}>
                {kind === "missing" ? <IconUserSearch className="w-6 h-6" /> : <IconHandHeart className="w-6 h-6" />}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider rounded-full px-2.5 py-1 text-white" style={{ backgroundColor: kind === "missing" ? NAVY : TEAL }}>
                    {kind === "missing" ? "Missing Person" : "Found Person"}
                  </span>
                  <span className="text-xs font-bold tracking-wide text-[#64748B]">{c.case_id}</span>
                </div>
                <h1 dir="auto" className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#102A43] mt-1.5">{c.full_name || "Unknown name"}</h1>
                {(c.city || c.province) && (
                  <p className="text-sm text-[#64748B] mt-1 flex items-center gap-1">
                    <IconPin className="w-4 h-4 shrink-0" />
                    {[c.city, c.district, c.province].filter(Boolean).join(", ")}
                  </p>
                )}
              </div>
            </div>
            <StatusBadge status={c.status} />
          </div>
          <ErrorBox text={error} /><SuccessBox text={ok} />
          <div className="grid gap-6 mt-6">
            {groups.map((g) => {
              const visible = g.rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
              if (visible.length === 0) return null;
              return (
                <section key={g.title}>
                  <h2 className="text-xs font-bold uppercase tracking-wider pb-2 border-b-2" style={{ color: TEAL, borderColor: `${TEAL}55` }}>{g.title}</h2>
                  <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 mt-3">
                    {visible.map(([k, v]) => (
                      <div key={k} className="border-b border-slate-100 pb-2.5">
                        <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{k}</dt>
                        <dd dir="auto" className="text-[#1F2937] font-medium mt-0.5 leading-relaxed">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex gap-3 rounded-2xl border p-4 mt-4 text-sm shadow-card" style={{ backgroundColor: "#EEF6FF", borderColor: "#BFDBFE", color: NAVY }}>
        <IconShield className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="leading-relaxed"><b>Contact numbers are never public.</b> They are visible only to the case owner and authorized administrators, and are verified manually (no OTP). Only an authorized human reviewer can confirm a match.</p>
      </div>

      {user && !isOwner && (
        <div className="fb-card p-5 mt-4 flex flex-wrap items-center gap-4" style={{ borderColor: `${TEAL}66`, backgroundColor: "#F0FDF9" }}>
          <span className="w-11 h-11 rounded-2xl text-white shadow-card flex items-center justify-center shrink-0" style={{ backgroundColor: TEAL }}>
            <IconHandHeart className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-[220px]">
            <h2 className="font-bold text-[#102A43]">{kind === "missing" ? "Recognize this person?" : "Is this your family member?"}</h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              {kind === "missing"
                ? "If you recognize this person, submit a Found report — automatic matching will compare it with this case for authorized review."
                : "If this is your missing family member, submit a Missing report — automatic matching will compare it with this case for authorized review."}
            </p>
          </div>
          <Link className={btnCls} to={kind === "missing" ? "/report-found" : "/report-missing"}>
            {kind === "missing" ? "Submit a Found report" : "Submit a Missing report"}
          </Link>
        </div>
      )}

      {c.contacts && (
        <div className="fb-card p-5 mt-4">
          <h2 className="font-bold text-[#102A43] flex items-center gap-2"><IconPhone className="w-5 h-5" /> Private contacts <span className="text-xs font-medium text-[#64748B]">(visible to you / administrators only)</span></h2>
          <div className="grid gap-2 mt-3">
            {c.contacts.map((ct) => (
              <p key={ct.id} className="flex flex-wrap items-center gap-2 text-[#1F2937] bg-[#F7F9FC] border border-slate-100 rounded-xl px-3.5 py-2.5">
                <span className="font-medium">{ct.contact_type}: {ct.value}</span>
                <StatusBadge status={ct.verification_status} />
              </p>
            ))}
          </div>
        </div>
      )}
      {user && isOwner && (
        <div className="fb-card p-5 mt-4 grid gap-4">
          <h2 className="font-bold text-[#102A43]">Update this case</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="City"><input dir="auto" className={inputCls} value={editCity} onChange={(e) => setEditCity(e.target.value)} /></Field>
            <Field label="Clothing"><input dir="auto" className={inputCls} value={editClothing} onChange={(e) => setEditClothing(e.target.value)} /></Field>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className={btnCls} onClick={() => ask("Save changes?", "Saving will re-run automatic matching for this case.", saveEdit)}>Save &amp; re-match</button>
            <button className={btnGhost} onClick={() => ask("Request closure?", "An administrator will review this closure request.", requestClosure)}>Request closure</button>
            <Link className={btnGhost} to="/matches"><IconLink className="w-4 h-4" /> View possible matches</Link>
          </div>
        </div>
      )}
      {user && isOwner && <PhotoUpload kind={kind} caseId={c.id} />}
    </div>
  );
}
