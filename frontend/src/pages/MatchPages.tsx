import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { get, post, errorText } from "../services/api";
import type { CaseItem, MatchItem, MatchesPayload } from "../types/api";
import { MatchCard, Pagination, ErrorBox, SuccessBox, btnCls, btnGhost, btnDanger, btnSm, Field, inputCls, useConfirm, PageHeader, EmptyState, LoadingState, ScoreRing, StatusBadge } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { IconArrow, IconCheck, IconClock, IconHandHeart, IconInfo, IconScale, IconShield, IconUserSearch } from "../components/icons";

/* FindBack Pakistan v2 palette */
const NAVY = "#102A43";
const BLUE = "#2563EB";
const TEAL = "#0F9D8A";
const AMBER = "#D97706";
const GREEN = "#16A34A";
const RED = "#DC2626";
const MUTED = "#64748B";

const PAGE_SIZE = 10;
const LOAD_SIZE = 50;

function DisclaimerBanner({ ur }: { ur: boolean }) {
  return (
    <div className="flex gap-3 rounded-[14px] border px-4 py-3.5 mt-4" style={{ background: "#EAF0FE", borderColor: "#D3E0FD" }} role="note">
      <IconInfo className="w-5 h-5 shrink-0 mt-0.5 text-[#2563EB]" />
      <div>
        <p className="text-sm font-semibold leading-relaxed text-[#102A43]">
          {ur ? "یہ ڈیٹا کی مماثلت پر مبنی ممکنہ ملاپ ہیں، تصدیق شدہ شناخت نہیں۔" : "These are possible matches based on data similarity, not a confirmed identity."}
        </p>
        <p className="text-sm text-[#64748B] leading-relaxed mt-0.5">
          {ur ? "صرف مجاز انسانی جائزہ کار ملاپ کی تصدیق کر سکتا ہے۔ تصاویر کبھی ملاپ کے لیے استعمال نہیں ہوتیں۔"
            : "Only an authorized human reviewer can confirm a match. Photos are never used for matching."}
        </p>
      </div>
    </div>
  );
}

function statusNote(status: string, ur: boolean): { text: string; color: string; bg: string } | null {
  const s = status.toLowerCase();
  if (s.includes("pending admin review") || s.includes("new candidate"))
    return { text: ur ? "ایڈمنسٹریٹر کے جائزے کا انتظار ہے۔" : "Waiting for administrator review.", color: "#7A4A08", bg: "#FBF3E2" };
  if (s.includes("under review"))
    return { text: ur ? "ایڈمنسٹریٹر اس امیدوار کا جائزہ لے رہا ہے۔" : "An administrator is reviewing this candidate.", color: BLUE, bg: "#EAF0FE" };
  if (s.includes("more information"))
    return { text: ur ? "ایڈمنسٹریٹر نے مزید معلومات مانگی ہیں — اپنی رپورٹ اپ ڈیٹ کریں۔" : "Administrator requested more information — update your case.", color: "#7A4A08", bg: "#FBF3E2" };
  if (s.includes("verified"))
    return { text: ur ? "مجاز جائزہ کار سے تصدیق شدہ۔" : "Verified by an authorized reviewer.", color: GREEN, bg: "#E8F6EC" };
  if (s.includes("rejected"))
    return { text: ur ? "جائزے کے بعد یہ امیدوار مسترد کر دیا گیا۔ آپ کی رپورٹ فعال رہتی ہے۔" : "This candidate was rejected after review. Your report stays active.", color: RED, bg: "#FDECEC" };
  if (s.includes("closed"))
    return { text: ur ? "یہ امیدوار بند کر دیا گیا ہے۔" : "This candidate has been closed.", color: MUTED, bg: "#F1F5F9" };
  return null;
}

export function MatchesPage() {
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const { user } = useAuth();
  const isAdmin = user?.role === "admin_verifier";
  const location = useLocation();
  const created = (location.state as { created?: MatchesPayload & { case_id: string } } | null)?.created;
  const [data, setData] = useState<MatchesPayload | null>(created || null);
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState<"similarity" | "newest">("similarity");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const load = async () => {
    try { setData(await get<MatchesPayload>("/api/matching/results", { page: 1, page_size: LOAD_SIZE })); }
    catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { if (!created) load(); }, []);
  const startReview = async (id: string) => {
    setBusyId(id);
    try {
      await post(`/api/matching/${id}/review`, { action: "start_review", notes: "" });
      setOk(ur ? "ایڈمن جائزہ شروع ہو گیا۔" : "Admin review started.");
      await load();
    } catch (e) { setError(errorText(e)); }
    finally { setBusyId(""); }
  };
  const statusesPresent = useMemo(
    () => Array.from(new Set((data?.matches || []).map((m) => m.status))),
    [data]);
  const filtered = useMemo(() => {
    const list = (data?.matches || []).filter((m) => !statusFilter || m.status === statusFilter);
    const sorted = [...list];
    if (sort === "similarity") sorted.sort((a, b) => b.final_score - a.final_score);
    else sorted.sort((a, b) => new Date(b.calculated_at).getTime() - new Date(a.calculated_at).getTime());
    return sorted;
  }, [data, statusFilter, sort]);
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const loadedCount = data?.matches.length ?? 0;
  const totalCount = data?.count ?? 0;

  const cardActions = (m: MatchItem): ReactNode => {
    const note = statusNote(m.status, ur);
    const myCase = m.missing_case ?? m.found_case;
    const needsInfo = m.status.toLowerCase().includes("more information");
    return (
      <div className="grid gap-2.5">
        {note && !isAdmin && (
          <p className="text-sm rounded-[10px] px-3 py-2 leading-relaxed" style={{ background: note.bg, color: note.color }}>{note.text}</p>
        )}
        <div className="flex gap-2 flex-wrap items-center">
          <Link className={btnGhost + " " + btnSm} to={`/matches/${m.id}`}>{ur ? "تفصیل دیکھیں" : "View details"}</Link>
          {isAdmin && m.status === "New Candidate" && (
            <button className={btnCls + " " + btnSm} disabled={busyId === m.id} onClick={() => startReview(m.id)}>
              {busyId === m.id ? (ur ? "شروع ہو رہا ہے…" : "Starting…") : (ur ? "ایڈمن جائزہ شروع کریں" : "Start admin review")}
            </button>
          )}
          {!isAdmin && needsInfo && (
            myCase
              ? <Link className={btnCls + " " + btnSm} to={`/${myCase.case_type}/${myCase.id}`}>{ur ? "اپنی رپورٹ اپ ڈیٹ کریں" : "Update your case"}</Link>
              : <Link className={btnCls + " " + btnSm} to={`/matches/${m.id}`}>{ur ? "رپورٹ اپ ڈیٹ کرنے کے لیے ملاپ کھولیں" : "Open match to update your case"}</Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fadeUp">
      <PageHeader title={t("matches")} subtitle={ur ? "مماثلت اسکور کے لحاظ سے ترتیب شدہ۔ اسکور مجاز انسانی جائزہ کاروں کے لیے ثبوت ہے — شناخت کبھی خودکار طور پر تصدیق نہیں ہوتی۔" : "Ranked by similarity score. Scores are evidence for authorized human reviewers — identity is never confirmed automatically."} />
      <DisclaimerBanner ur={ur} />
      {created && <SuccessBox text={`Report ${created.case_id} saved. ${created.count} possible match(es) found.`} />}
      <ErrorBox text={error} /><SuccessBox text={ok} />
      {!data
        ? <LoadingState text={t("loading")} />
        : data.matches.length === 0
          ? (
            <EmptyState
              title={ur ? "ابھی کوئی ممکنہ ملاپ نہیں" : "No possible matches yet"}
              body={data.message || t("noMatch")}
              action={<Link className={btnCls} to="/dashboard">{t("dashboard")}</Link>}
            />
          )
          : (
            <>
              <div className="flex flex-wrap items-center gap-3 mt-5">
                <div className="flex gap-1.5 flex-wrap p-1.5 rounded-[14px] bg-white border border-slate-200 shadow-card w-fit max-w-full" role="group" aria-label={ur ? "حالت کا فلٹر" : "Status filter"}>
                  <button aria-pressed={statusFilter === ""}
                    className={`px-3.5 py-2 rounded-[10px] text-sm font-semibold transition ${statusFilter === "" ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
                    style={statusFilter === "" ? { background: NAVY } : undefined}
                    onClick={() => { setStatusFilter(""); setPage(1); }}>
                    {ur ? "تمام" : "All"} <span className="opacity-75">({loadedCount})</span>
                  </button>
                  {statusesPresent.map((st) => (
                    <button key={st} aria-pressed={statusFilter === st}
                      className={`px-3.5 py-2 rounded-[10px] text-sm font-semibold transition ${statusFilter === st ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
                      style={statusFilter === st ? { background: NAVY } : undefined}
                      onClick={() => { setStatusFilter(st); setPage(1); }}>
                      {st} <span className="opacity-75">({(data.matches || []).filter((m) => m.status === st).length})</span>
                    </button>
                  ))}
                </div>
                <select className={inputCls + " w-auto ms-auto"} value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }} aria-label={ur ? "ترتیب" : "Sort matches"}>
                  <option value="similarity">{ur ? "سب سے زیادہ مماثلت" : "Highest similarity"}</option>
                  <option value="newest">{ur ? "تازہ ترین" : "Newest"}</option>
                </select>
              </div>
              <p className="text-sm text-[#64748B] mt-3 font-medium">
                {totalCount} {ur ? "امیدوار" : `candidate${totalCount === 1 ? "" : "s"}`}
                {totalCount > loadedCount && (ur ? ` · پہلے ${loadedCount} لوڈ شدہ نتائج دکھائے جا رہے ہیں — فلٹر انہی پر لاگو ہوتا ہے` : ` · showing first ${loadedCount} loaded results — filters apply to these`)}
              </p>
              {filtered.length === 0
                ? <EmptyState title={ur ? "اس حالت میں کوئی امیدوار نہیں" : "No candidates in this status"} body={ur ? "کوئی اور حالت منتخب کریں۔" : "Choose a different status filter."} action={<button className={btnGhost} onClick={() => { setStatusFilter(""); setPage(1); }}>{ur ? "تمام دکھائیں" : "Show all"}</button>} />
                : <div className="grid gap-4 mt-3">{pageItems.map((m) => <MatchCard key={m.id} m={m} actions={cardActions(m)} />)}</div>}
              {filtered.length > PAGE_SIZE && <Pagination page={page} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />}
            </>
          )}
    </div>
  );
}

type FieldState = "match" | "partial" | "conflict" | "missing";
function fieldState(m: MatchItem, keys: string[], a: string, b: string): FieldState {
  const has = (list: string[] | undefined) => (list || []).some((f) => keys.includes(f.toLowerCase()));
  if (has(m.conflicting_fields)) return "conflict";
  const scores = m.per_field_scores || {};
  const hit = keys.find((k) => scores[k] !== undefined);
  if (hit) {
    const sim = scores[hit].similarity;
    if (sim >= 0.75) return "match";
    if (sim >= 0.5) return "partial";
    if (sim > 0) return "partial";
  }
  if (has(m.missing_fields) || !a || !b) return "missing";
  const na = a.trim().toLowerCase(); const nb = b.trim().toLowerCase();
  if (na && nb) return na === nb ? "match" : "conflict";
  return "missing";
}

export function MatchDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const { ask, dialog } = useConfirm();
  const [m, setM] = useState<MatchItem | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const load = async () => { try { setM(await get<MatchItem>(`/api/matching/${id}`)); } catch (e) { setError(errorText(e)); } };
  useEffect(() => { load(); }, [id]);
  if (!m) return <div><ErrorBox text={error} />{!error && <LoadingState text="Loading match…" />}</div>;
  const isAdmin = user?.role === "admin_verifier";
  const review = async (action: string) => {
    setBusy(true);
    try { await post(`/api/matching/${id}/review`, { action, notes }); setOk(`Review saved: ${action}`); await load(); }
    catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  };
  const caseBox = (title: string, c?: CaseItem, missing = true) => c ? (
    <div className="fb-card overflow-hidden">
      <div className="h-1.5" style={{ background: missing ? NAVY : TEAL }} aria-hidden="true" />
      <div className="p-5">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
          {missing ? <IconUserSearch className="w-4 h-4 text-[#102A43]" /> : <IconHandHeart className="w-4 h-4 text-[#0F9D8A]" />} {title}
        </p>
        <h3 className="font-bold mt-1.5 text-[#102A43]">{c.case_id}</h3>
        <p className="text-[#1F2937] font-semibold mt-1" dir="auto">{c.full_name || "Unknown"} · {c.gender} · Age {c.estimated_age ?? "—"}</p>
        <p className="text-sm text-[#64748B] mt-1" dir="auto">{[c.city, c.district, c.province].filter(Boolean).join(", ")}{c.event_date ? ` · ${c.event_date}` : ""}</p>
        <p className="text-sm text-[#64748B]" dir="auto">Father: {c.father_name || "—"} · Clothing: {c.clothing || "—"}</p>
        {c.contacts && <p className="text-sm text-[#1F2937] mt-2 bg-[#F7F9FC] border border-slate-100 rounded-[10px] px-3 py-2" dir="auto">Contacts (authorized only): {c.contacts.map((x) => x.value).join(", ")}</p>}
        <Link className="inline-flex items-center gap-1.5 font-semibold mt-3 hover:underline text-[#2563EB]" to={`/${c.case_type}/${c.id}`}>
          {ur ? "کیس کھولیں" : "Open case"} <IconArrow className="w-4 h-4 rtl:rotate-180" />
        </Link>
      </div>
    </div>
  ) : null;

  const mc = m.missing_case; const fc = m.found_case;
  const rows: { label: string; keys: string[]; a: string; b: string }[] = [
    { label: ur ? "نام" : "Name", keys: ["name", "full_name"], a: mc?.full_name || "", b: fc?.full_name || "" },
    { label: ur ? "والد کا نام" : "Father name", keys: ["father_name", "father"], a: mc?.father_name || "", b: fc?.father_name || "" },
    { label: ur ? "عمر" : "Age", keys: ["age", "estimated_age"], a: mc?.estimated_age != null ? String(mc.estimated_age) : "", b: fc?.estimated_age != null ? String(fc.estimated_age) : "" },
    { label: ur ? "جنس" : "Gender", keys: ["gender"], a: mc?.gender || "", b: fc?.gender || "" },
    { label: ur ? "شہر" : "City", keys: ["location", "city"], a: mc?.city || "", b: fc?.city || "" },
    { label: ur ? "ضلع" : "District", keys: ["location", "district"], a: mc?.district || "", b: fc?.district || "" },
    { label: ur ? "صوبہ" : "Province", keys: ["location", "province"], a: mc?.province || "", b: fc?.province || "" },
    { label: ur ? "تاریخ" : "Date", keys: ["date", "event_date"], a: mc?.event_date || "", b: fc?.event_date || "" },
    { label: ur ? "لباس" : "Clothing", keys: ["clothing"], a: mc?.clothing || "", b: fc?.clothing || "" },
    { label: ur ? "شناختی نشانات" : "Identifying marks", keys: ["identifying_marks", "marks"], a: mc?.identifying_marks || "", b: fc?.identifying_marks || "" },
    { label: ur ? "تفصیل" : "Description", keys: ["description"], a: mc?.description || "", b: fc?.description || "" },
  ];
  const stateChip = (st: FieldState) => {
    const map: Record<FieldState, { label: string; bg: string; fg: string }> = {
      match: { label: ur ? "ملاپ" : "Match", bg: "#E6F5F2", fg: TEAL },
      partial: { label: ur ? "جزوی ملاپ" : "Partial", bg: "#FBF3E2", fg: AMBER },
      conflict: { label: ur ? "اختلاف" : "Conflict", bg: "#FDECEC", fg: RED },
      missing: { label: ur ? "ڈیٹا موجود نہیں" : "Missing data", bg: "#F1F5F9", fg: MUTED },
    };
    const c = map[st];
    return <span className="inline-flex text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: c.bg, color: c.fg }}>{c.label}</span>;
  };
  const rowBg = (st: FieldState) => st === "match" ? "#F2FAF8" : st === "conflict" ? "#FFF7F7" : st === "partial" ? "#FFFBF2" : undefined;
  const note = statusNote(m.status, ur);
  const needsInfo = m.status.toLowerCase().includes("more information");

  return (
    <div className="animate-fadeUp">
      {dialog}
      <Link to="/matches" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline mb-3 text-[#2563EB]">
        <IconArrow className="w-4 h-4 rotate-180 rtl:rotate-0" /> {ur ? "ملاپ کی فہرست پر واپس" : "Back to matches"}
      </Link>
      {isAdmin && (
        <Link to="/admin/review" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline mb-3 ms-4 text-[#2563EB]">
          {ur ? "جائزہ قطار" : "Review queue"}
        </Link>
      )}
      <PageHeader title={ur ? "ملاپ کی تفصیل" : "Match Details"} subtitle={ur ? "دونوں رپورٹس کا موازنہ کریں، اختلافات دیکھیں، اور فیصلے سے پہلے ثبوت کا جائزہ لیں۔" : "Compare both reports, check conflicts, and review the evidence before any decision."} />
      <ErrorBox text={error} /><SuccessBox text={ok} />

      {/* Summary card */}
      <div className="fb-card p-5 md:p-6 mt-4 flex flex-wrap items-center gap-5" style={{ background: "linear-gradient(90deg,#FFFFFF,#F2FAF8)" }}>
        <ScoreRing score={m.final_score} size={104} />
        <div className="flex-1 min-w-[240px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#102A43]">{m.missing_case_ref || "Missing"}</span>
            <span className="text-[#64748B]" aria-hidden="true">↔</span>
            <span className="font-bold text-[#102A43]">{m.found_case_ref || "Found"}</span>
            <StatusBadge status={m.status} />
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">{ur ? "حساب کی تاریخ" : "Calculated"}: {new Date(m.calculated_at).toLocaleString()} · Algorithm {m.algorithm_version} v{m.version}</p>
          <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
            {ur ? "مماثلت نام، والد کے نام، مقام، عمر، جنس، تاریخ اور تفصیل سے نکالی جاتی ہے۔ زیادہ اسکور شناخت کا ثبوت نہیں — صرف مجاز جائزہ کار اس ملاپ کی تصدیق کر سکتا ہے۔"
              : <>Similarity is calculated from name, father name, location, age, gender, date and description. A high score is <b>not</b> proof of identity — only an authorized reviewer can verify this match.</>}
          </p>
        </div>
      </div>
      <DisclaimerBanner ur={ur} />

      {/* Score breakdown */}
      <div className="mt-4"><MatchCard m={m} /></div>

      {/* Side-by-side comparison */}
      {(mc || fc) && (
        <div className="fb-card overflow-hidden mt-4">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-[#102A43]">{ur ? "ساتھ ساتھ موازنہ" : "Side-by-Side Comparison"}</h3>
            <p className="text-xs text-[#64748B] mt-0.5">{ur ? "ہر قطار کا نتیجہ فیلڈ اسکور، اختلافات اور موجود ڈیٹا سے اخذ کیا گیا ہے۔" : "Each row result is derived from field scores, conflicts and available data."}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="bg-[#F7F9FC]">
                  <th className="text-start text-xs font-bold uppercase tracking-wide text-[#64748B] px-4 py-3 border-b border-slate-200">{ur ? "فیلڈ" : "Field"}</th>
                  <th className="text-start text-xs font-bold uppercase tracking-wide px-4 py-3 border-b border-slate-200 text-[#102A43]">{ur ? "گمشدگی رپورٹ" : "Missing case"}{m.missing_case_ref ? ` · ${m.missing_case_ref}` : ""}</th>
                  <th className="text-start text-xs font-bold uppercase tracking-wide px-4 py-3 border-b border-slate-200 text-[#0F9D8A]">{ur ? "ملنے کی رپورٹ" : "Found case"}{m.found_case_ref ? ` · ${m.found_case_ref}` : ""}</th>
                  <th className="text-start text-xs font-bold uppercase tracking-wide text-[#64748B] px-4 py-3 border-b border-slate-200">{ur ? "نتیجہ" : "Result"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = fieldState(m, r.keys, r.a, r.b);
                  return (
                    <tr key={r.label} style={{ background: rowBg(st) }}>
                      <td className="px-4 py-2.5 font-semibold border-b border-slate-100 whitespace-nowrap text-[#102A43]">{r.label}</td>
                      <td className="px-4 py-2.5 text-[#1F2937] border-b border-slate-100 break-words" dir="auto">{r.a || <span className="text-[#64748B]">—</span>}</td>
                      <td className="px-4 py-2.5 text-[#1F2937] border-b border-slate-100 break-words" dir="auto">{r.b || <span className="text-[#64748B]">—</span>}</td>
                      <td className="px-4 py-2.5 border-b border-slate-100">{stateChip(st)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4 mt-4">{caseBox(ur ? "گمشدگی" : "Missing", mc, true)}{caseBox(ur ? "ملا ہوا" : "Found", fc, false)}</div>

      {/* Review history */}
      <div className="fb-card p-5 mt-4">
        <h3 className="font-bold flex items-center gap-2 text-[#102A43]"><IconClock className="w-5 h-5 text-[#0F9D8A]" /> {ur ? "جائزے کی تاریخ" : "Review history"}</h3>
        {(m.reviews || []).length === 0
          ? <p className="text-[#64748B] mt-2 text-sm">{ur ? "ابھی کوئی جائزہ نہیں۔" : "No reviews yet."}</p>
          : (
            <ol className="relative mt-4 ms-2 border-s-2 border-slate-100 ps-5 grid gap-4">
              {m.reviews!.map((r) => (
                <li key={r.id} className="relative text-sm">
                  <span className="absolute -start-[27px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white" style={{ background: TEAL }} aria-hidden="true" />
                  <p className="text-[#1F2937]"><b>{r.decision}</b>{r.notes ? <span dir="auto">: {r.notes}</span> : ""}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{new Date(r.reviewed_at).toLocaleString()}</p>
                </li>
              ))}
            </ol>
          )}
      </div>

      {/* Non-admin status explanation */}
      {!isAdmin && note && (
        <div className="fb-card p-5 mt-4">
          <h3 className="font-bold flex items-center gap-2 text-[#102A43]"><IconInfo className="w-5 h-5 text-[#2563EB]" /> {ur ? "اس ملاپ کی حالت" : "What this status means"}</h3>
          <p className="text-sm rounded-[10px] px-3.5 py-2.5 mt-3 leading-relaxed" style={{ background: note.bg, color: note.color }}>{note.text}</p>
          <p className="text-sm text-[#64748B] mt-3 leading-relaxed">
            {ur ? "یہ ممکنہ ملاپ ہے، تصدیق شدہ شناخت نہیں۔ حتمی فیصلہ صرف مجاز جائزہ کار سرکاری ذرائع سے تصدیق کے بعد کرتا ہے۔"
              : "This is a possible match, not a confirmed identity. A final decision is made only by an authorized reviewer after verification through official channels."}
          </p>
          {needsInfo && (
            <div className="flex gap-2 flex-wrap mt-3.5">
              {mc && <Link className={btnCls + " " + btnSm} to={`/${mc.case_type}/${mc.id}`}>{ur ? "گمشدگی رپورٹ اپ ڈیٹ کریں" : "Update missing case"}</Link>}
              {fc && <Link className={btnGhost + " " + btnSm} to={`/${fc.case_type}/${fc.id}`}>{ur ? "ملنے کی رپورٹ اپ ڈیٹ کریں" : "Update found case"}</Link>}
            </div>
          )}
        </div>
      )}

      {/* Admin review panel */}
      {isAdmin && (
        <div className="fb-card p-5 mt-4 grid gap-4" style={{ borderColor: "#D5DEE9" }}>
          <h3 className="font-bold flex items-center gap-2 text-[#102A43]"><IconScale className="w-5 h-5 text-[#0F9D8A]" /> Administrator review</h3>
          <div className="flex gap-2.5 rounded-[12px] border p-3.5 text-sm" style={{ background: "#FBF3E2", borderColor: "#F0DCB4", color: "#7A4A08" }}>
            <IconShield className="w-5 h-5 shrink-0 mt-0.5" />
            <p>Approve only after verification through official channels. Approving marks both cases matched and notifies the family.</p>
          </div>
          <Field label="Review notes"><textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} dir="auto" /></Field>
          <div className="flex gap-2 flex-wrap">
            <button className={btnGhost} disabled={busy} onClick={() => review("start_review")}>Start review</button>
            <button className={btnGhost} disabled={busy} onClick={() => review("request_info")}>Request more information</button>
            <button className={btnCls} disabled={busy} onClick={() => ask("Approve match?", "This verifies the match as an authorized human reviewer and marks both cases matched.", () => review("approve"))}>
              <IconCheck className="w-4 h-4" /> Approve match
            </button>
            <button className={btnDanger} disabled={busy} onClick={() => ask("Reject match?", "The candidate will be marked rejected. Cases stay active.", () => review("reject"))}>Reject</button>
            <button className={btnGhost} disabled={busy} onClick={() => ask("Close match?", "This candidate will be closed.", () => review("close"))}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
