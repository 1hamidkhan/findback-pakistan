import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { get, post, patch, errorText } from "../services/api";
import type { CaseItem, MatchItem, NotificationItem, Paged } from "../types/api";
import { CaseCard, MatchCard, ErrorBox, SuccessBox, btnCls, btnGhost, btnAmber, btnSm, Field, inputCls, Pagination, PageHeader, EmptyState, LoadingState, StatusBadge } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { IconArrow, IconBell, IconChart, IconCheck, IconClock, IconGrid, IconHandHeart, IconInfo, IconLink, IconPhone, IconSearch, IconShield, IconUserSearch, IconUsers } from "../components/icons";
import hopeFamily from "../assets/hope-family.jpg";

/* FindBack Pakistan v2 palette */
const NAVY = "#102A43";
const BLUE = "#2563EB";
const TEAL = "#0F9D8A";
const AMBER = "#D97706";
const GREEN = "#16A34A";
const RED = "#DC2626";
const MUTED = "#64748B";
const CHART_COLORS = [NAVY, TEAL, BLUE, AMBER, GREEN, RED];

type Accent = "navy" | "blue" | "teal" | "amber" | "green" | "red";
const ACCENTS: Record<Accent, { bg: string; fg: string }> = {
  navy: { bg: "#E8EEF4", fg: NAVY },
  blue: { bg: "#EAF0FE", fg: BLUE },
  teal: { bg: "#E6F5F2", fg: TEAL },
  amber: { bg: "#FBF3E2", fg: AMBER },
  green: { bg: "#E8F6EC", fg: GREEN },
  red: { bg: "#FDECEC", fg: RED },
};

function relTime(iso: string, lang: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return lang === "ur" ? "ابھی ابھی" : "Just now";
  if (mins < 60) return lang === "ur" ? `${mins} منٹ پہلے` : `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === "ur" ? `${hrs} گھنٹے پہلے` : `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return lang === "ur" ? `${days} دن پہلے` : `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}

function notifIcon(type: string | null): ReactNode {
  const cls = "w-5 h-5";
  switch ((type || "").toLowerCase()) {
    case "possible_match":
    case "match":
      return <IconLink className={cls} />;
    case "contact_verification":
    case "verification":
    case "contact":
      return <IconPhone className={cls} />;
    case "organization":
      return <IconUsers className={cls} />;
    case "missing_case":
    case "found_case":
    case "case":
      return <IconUserSearch className={cls} />;
    case "review":
      return <IconShield className={cls} />;
    default:
      return <IconBell className={cls} />;
  }
}

function StatTile({ label, value, icon, accent = "teal", sub }: { label: string; value: number; icon: ReactNode; accent?: Accent; sub?: string }) {
  const a = ACCENTS[accent];
  return (
    <div className="fb-card p-4 hover:shadow-lift transition">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-[#64748B] leading-snug">{label}</p>
        <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0" style={{ background: a.bg, color: a.fg }}>{icon}</span>
      </div>
      <p className="text-[28px] font-extrabold tabular-nums leading-none mt-1 text-[#102A43]">{value}</p>
      {sub && <p className="text-xs text-[#64748B] mt-1.5 leading-snug">{sub}</p>}
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fb-card p-5">
      <h3 className="font-bold flex items-center gap-2 text-[#102A43]"><IconChart className="w-5 h-5" /> {title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

const tooltipStyle = { borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 8px 24px rgba(16,42,67,.12)" } as const;

export function UserDashboardPage() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const [missing, setMissing] = useState<CaseItem[]>([]);
  const [found, setFound] = useState<CaseItem[]>([]);
  const [missingTotal, setMissingTotal] = useState(0);
  const [foundTotal, setFoundTotal] = useState(0);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchesCount, setMatchesCount] = useState(0);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [unread, setUnread] = useState(0);
  const [recent, setRecent] = useState<NotificationItem[]>([]);
  const [caseTab, setCaseTab] = useState<"missing" | "found">("missing");
  const [caseQuery, setCaseQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [m, f, mm, u, v, n] = await Promise.all([
          get<Paged<CaseItem>>("/api/missing", { mine: true, page_size: 20 }),
          get<Paged<CaseItem>>("/api/found", { mine: true, page_size: 20 }),
          get<{ matches: MatchItem[]; count?: number }>("/api/matching/results", { page_size: 5 }),
          get<{ unread_count: number }>("/api/notifications/unread-count"),
          get<{ matches: MatchItem[]; count?: number }>("/api/matching/results", { page_size: 50, status: "Verified by Authorized Reviewer" })
            .catch(() => ({ matches: [] as MatchItem[], count: 0 })),
          get<Paged<NotificationItem>>("/api/notifications", { page: 1, page_size: 5 })
            .catch(() => ({ items: [] as NotificationItem[], total: 0, page: 1, page_size: 5 })),
        ]);
        setMissing(m.items); setFound(f.items);
        setMissingTotal(m.total ?? m.items.length); setFoundTotal(f.total ?? f.items.length);
        setMatches(mm.matches); setMatchesCount(mm.count ?? mm.matches.length);
        setVerifiedCount(v.count ?? v.matches.length);
        setUnread(u.unread_count); setRecent(n.items);
      } catch (e) { setError(errorText(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  const roleLabel = (user?.role || "").replaceAll("_", " ");
  const allCases = useMemo(() => [...missing, ...found], [missing, found]);

  const statusData = useMemo(() => {
    const has = (c: CaseItem, s: string) => (c.status || "").toLowerCase().includes(s);
    const rows = [
      { name: ur ? "فعال" : "Active", count: allCases.filter((c) => has(c, "active")).length, fill: BLUE },
      { name: ur ? "ملاپ ہو گیا" : "Matched", count: allCases.filter((c) => has(c, "matched")).length, fill: TEAL },
      { name: ur ? "بند" : "Closed", count: allCases.filter((c) => has(c, "closed")).length, fill: MUTED },
    ];
    const other = allCases.length - rows.reduce((s, r) => s + r.count, 0);
    if (other > 0) rows.push({ name: ur ? "دیگر" : "Other", count: other, fill: AMBER });
    return rows;
  }, [allCases, ur]);

  const filterCases = (list: CaseItem[]) => {
    const q = caseQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) =>
      [c.full_name, c.case_id, c.city, c.district, c.province, c.father_name]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(q)));
  };
  const shownCases = filterCases(caseTab === "missing" ? missing : found);

  const quickActions = [
    { to: "/report-missing", label: t("reportMissing"), sub: ur ? "اپنے گمشدہ پیارے کے لیے" : "For a loved one who is missing", icon: <IconUserSearch className="w-5 h-5" />, bg: NAVY, fg: "#fff" },
    { to: "/report-found", label: t("reportFound"), sub: ur ? "جس شخص کو آپ نے پایا" : "For a person you have found", icon: <IconHandHeart className="w-5 h-5" />, bg: TEAL, fg: "#fff" },
    { to: "/search-missing", label: t("searchMissing"), sub: ur ? "گمشدہ افراد کی رپورٹس دیکھیں" : "Browse missing-person reports", icon: <IconSearch className="w-5 h-5" />, bg: BLUE, fg: "#fff" },
    { to: "/search-found", label: t("searchFound"), sub: ur ? "ملے ہوئے افراد کی رپورٹس دیکھیں" : "Browse found-person reports", icon: <IconCheck className="w-5 h-5" />, bg: AMBER, fg: "#fff" },
  ];

  return (
    <div className="animate-fadeUp">
      {/* Welcome header */}
      <div className="fb-hero-pattern rounded-[16px] text-white px-6 py-7 md:px-8 shadow-lift">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight" dir="auto">
          {ur ? `خوش آمدید، ${user?.full_name || ""}!` : `Welcome back, ${user?.full_name || ""}!`}
        </h1>
        <p className="text-white/85 text-sm md:text-base mt-1">
          {ur ? "مل کر ہم گمشدہ پیاروں کو تلاش کرنے میں مدد کر سکتے ہیں۔" : "Together, we can help find missing loved ones."}
        </p>
        <div className="flex flex-wrap gap-2 mt-4">
          <span className="inline-flex items-center gap-1.5 bg-white/10 ring-1 ring-white/25 rounded-full px-3 py-1 text-xs font-semibold capitalize">{roleLabel}</span>
          <Link to="/notifications" className="inline-flex items-center gap-1.5 bg-white/10 ring-1 ring-white/25 rounded-full px-3 py-1 text-xs font-semibold hover:bg-white/20 transition">
            <IconBell className="w-3.5 h-3.5" /> {unread} {t("unread")} {t("notifications").toLowerCase()}
          </Link>
        </div>
      </div>
      <ErrorBox text={error} />
      {loading && !error && <LoadingState text={t("loading")} />}

      {!loading && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
            <StatTile label={ur ? "میری رپورٹس" : "My Reports"} value={missingTotal + foundTotal} accent="navy"
              icon={<IconUserSearch className="w-5 h-5" />}
              sub={ur ? `${missingTotal} گمشدگی · ${foundTotal} ملنے کی` : `${missingTotal} missing · ${foundTotal} found`} />
            <StatTile label={ur ? "ممکنہ ملاپ" : "Possible Matches"} value={matchesCount} accent="blue"
              icon={<IconLink className="w-5 h-5" />}
              sub={ur ? "مماثلت پر مبنی امیدوار" : "Similarity-based candidates"} />
            <Link to="/notifications" className="block hover:-translate-y-0.5 transition">
              <StatTile label={t("notifications")} value={unread} accent="amber"
                icon={<IconBell className="w-5 h-5" />}
                sub={ur ? "نہ پڑھی گئی اطلاعات" : "Unread notifications"} />
            </Link>
            <StatTile label={ur ? "تصدیق شدہ ملاپ" : "Verified Matches"} value={verifiedCount} accent="green"
              icon={<IconCheck className="w-5 h-5" />}
              sub={ur ? "مجاز جائزہ کاروں سے تصدیق شدہ" : "Confirmed by authorized reviewers"} />
          </div>

          {/* Quick actions */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
            {quickActions.map((a) => (
              <Link key={a.to} to={a.to} className="fb-card p-4 flex items-center gap-3 hover:shadow-lift hover:-translate-y-0.5 transition">
                <span className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0" style={{ background: a.bg, color: a.fg }}>{a.icon}</span>
                <span className="min-w-0">
                  <span className="block font-bold truncate text-[#102A43]">{a.label}</span>
                  <span className="block text-xs text-[#64748B]">{a.sub}</span>
                </span>
                <IconArrow className="w-4 h-4 ms-auto text-[#64748B] rtl:rotate-180 shrink-0" />
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm">
            <Link className="font-semibold hover:underline text-[#2563EB]" to="/matches">{t("matches")}</Link>
            <Link className="font-semibold hover:underline text-[#2563EB]" to="/verification">{t("verification")}</Link>
          </div>

          {/* Recent activity + hope card */}
          <div className="grid lg:grid-cols-3 gap-4 mt-7">
            <section className="fb-card p-5 lg:col-span-2" aria-label={ur ? "حالیہ سرگرمی" : "Recent activity"}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-extrabold text-lg tracking-tight flex items-center gap-2 text-[#102A43]">
                  <IconClock className="w-5 h-5 text-[#0F9D8A]" /> {ur ? "حالیہ سرگرمی" : "Recent Activity"}
                </h2>
                <Link to="/notifications" className="text-sm font-semibold hover:underline shrink-0 text-[#2563EB]">
                  {ur ? "سب دیکھیں" : "View all"}
                </Link>
              </div>
              {recent.length === 0 ? (
                <p className="text-sm text-[#64748B] mt-4 leading-relaxed">
                  {ur
                    ? "ابھی کوئی سرگرمی نہیں۔ جب ممکنہ ملاپ ملے گا یا جائزے کی ضرورت ہوگی تو یہاں نظر آئے گا۔"
                    : "No activity yet. When a possible match is found or a review needs your attention, it will appear here."}
                </p>
              ) : (
                <ol className="mt-4 grid gap-1">
                  {recent.map((n) => (
                    <li key={n.id} className="flex gap-3 py-2.5 border-b border-slate-100 last:border-0">
                      <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                        style={n.status === "unread" ? { background: "#E6F5F2", color: TEAL } : { background: "#F1F5F9", color: MUTED }}>
                        {notifIcon(n.related_entity_type)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate text-[#102A43]" dir="auto">{n.title}</p>
                        <p className="text-sm text-[#64748B] leading-snug line-clamp-2" dir="auto">{n.body}</p>
                        <p className="text-xs text-[#64748B] mt-0.5">{relTime(n.created_at, lang)}</p>
                      </div>
                      {n.status === "unread" && <span className="mt-2 w-2 h-2 rounded-full shrink-0" style={{ background: TEAL }} aria-label={t("unread")} />}
                      {n.related_entity_type === "possible_match" && n.related_entity_id && (
                        <Link to={`/matches/${n.related_entity_id}`} className="text-sm font-semibold hover:underline shrink-0 self-center text-[#2563EB]">
                          {ur ? "کھولیں" : "Open"}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <aside className="fb-card overflow-hidden flex flex-col">
              <img src={hopeFamily} alt={ur ? "امید — ایک خاندان دوبارہ مل رہا ہے" : "Hope — a family reuniting"} className="w-full h-44 object-cover" loading="lazy" />
              <div className="p-5 flex-1 flex flex-col">
                <h2 className="font-extrabold tracking-tight text-[#102A43]">{ur ? "امید یہاں زندہ ہے" : "Hope Lives Here"}</h2>
                <p className="text-sm text-[#64748B] leading-relaxed mt-1.5">
                  {ur
                    ? "ہر رپورٹ کسی خاندان کو اپنے پیارے کے قریب لاتی ہے۔ صرف مجاز انسانی جائزہ کار ملاپ کی تصدیق کرتا ہے۔"
                    : "Every report brings a family closer to their loved one. Only an authorized human reviewer confirms a match."}
                </p>
                <Link to="/report-missing" className={btnCls + " " + btnSm + " mt-4 w-fit"}>{t("reportMissing")}</Link>
              </div>
            </aside>
          </div>

          {/* My reports */}
          <section id="my-reports" className="mt-9 scroll-mt-24">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-extrabold text-lg tracking-tight text-[#102A43]">{t("myCases")}</h2>
              <div className="relative ms-auto w-full sm:w-72">
                <IconSearch className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                <input className={inputCls + " ps-9"} value={caseQuery} onChange={(e) => setCaseQuery(e.target.value)}
                  placeholder={ur ? "نام، کیس نمبر یا شہر تلاش کریں" : "Search by name, case ID or city"}
                  aria-label={ur ? "میری رپورٹس تلاش کریں" : "Search my reports"} />
              </div>
            </div>
            <div className="grid lg:grid-cols-3 gap-4 mt-4">
              <div className="lg:col-span-2">
                <div className="flex gap-1.5 p-1.5 rounded-[14px] bg-white border border-slate-200 shadow-card w-fit max-w-full" role="group" aria-label={ur ? "رپورٹ کی قسم" : "Report type"}>
                  <button aria-pressed={caseTab === "missing"}
                    className={`px-4 py-2 rounded-[10px] text-sm font-semibold transition ${caseTab === "missing" ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
                    style={caseTab === "missing" ? { background: NAVY } : undefined}
                    onClick={() => setCaseTab("missing")}>
                    {ur ? "گمشدگی" : "Missing"} <span className="opacity-75">({missingTotal})</span>
                  </button>
                  <button aria-pressed={caseTab === "found"}
                    className={`px-4 py-2 rounded-[10px] text-sm font-semibold transition ${caseTab === "found" ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
                    style={caseTab === "found" ? { background: TEAL } : undefined}
                    onClick={() => setCaseTab("found")}>
                    {ur ? "ملے ہوئے" : "Found"} <span className="opacity-75">({foundTotal})</span>
                  </button>
                </div>
                {shownCases.length === 0 ? (
                  caseQuery.trim() ? (
                    <EmptyState title={ur ? "کوئی رپورٹ نہیں ملی" : "No reports match your search"}
                      body={ur ? "تلاش کے الفاظ بدل کر دوبارہ کوشش کریں۔" : "Try different search words, or clear the search to see all your reports."}
                      action={<button className={btnGhost} onClick={() => setCaseQuery("")}>{ur ? "تلاش صاف کریں" : "Clear search"}</button>} />
                  ) : caseTab === "missing" ? (
                    <EmptyState title={ur ? "ابھی گمشدگی کی رپورٹ نہیں" : "No missing reports yet"}
                      body={ur ? "اگر کوئی پیارا گمشدہ ہے تو رپورٹ جمع کریں، ملاپ فوراً شروع ہو جائے گا۔" : "If a loved one is missing, submit a report and matching starts immediately."}
                      action={<Link className={btnCls} to="/report-missing">{t("reportMissing")}</Link>} />
                  ) : (
                    <EmptyState title={ur ? "ابھی ملنے کی رپورٹ نہیں" : "No found reports yet"}
                      body={ur ? "کیا آپ کو کوئی ایسا شخص ملا جو گمشدہ ہو سکتا ہے؟ رپورٹ خاندان سے ملاپ میں مدد کر سکتی ہے۔" : "Found someone who may be missing? A report can help reunite them with their family."}
                      action={<Link className={btnAmber} to="/report-found">{t("reportFound")}</Link>} />
                  )
                ) : (
                  <div className="grid md:grid-cols-2 gap-4 mt-4">{shownCases.map((c) => <CaseCard key={c.id} c={c} />)}</div>
                )}
              </div>
              <ChartCard title={ur ? "حالت کے لحاظ سے میری رپورٹس" : "My Reports by Status"}>
                {allCases.length === 0 ? (
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    {ur ? "چارٹ دکھانے کے لیے ابھی رپورٹس نہیں۔ رپورٹ جمع کرنے کے بعد یہاں حالت کا خلاصہ نظر آئے گا۔"
                      : "No reports to chart yet. Once you submit a report, its status summary will appear here."}
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={statusData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} axisLine={{ stroke: "#cbd5e1" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} />
                      <Tooltip cursor={{ fill: "rgba(16,42,67,.05)" }} contentStyle={tooltipStyle} />
                      <Bar dataKey="count" name={ur ? "رپورٹس" : "Reports"} radius={[6, 6, 0, 0]}>
                        {statusData.map((r) => <Cell key={r.name} fill={r.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>
            </div>
          </section>

          {/* Top matches */}
          <div className="flex flex-wrap items-center gap-3 mt-9">
            <h2 className="font-extrabold text-lg tracking-tight text-[#102A43]">
              {ur ? "سرِفہرست ممکنہ ملاپ" : "Top Possible Matches"}
            </h2>
            <Link to="/matches" className="ms-auto text-sm font-semibold hover:underline inline-flex items-center gap-1 text-[#2563EB]">
              {ur ? "تمام ملاپ دیکھیں" : "View all matches"} <IconArrow className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
          {matches.length === 0
            ? <EmptyState title={ur ? "ابھی کوئی امیدوار نہیں" : "No candidates yet"} body={t("noMatch")} />
            : <div className="grid gap-4 mt-3">{matches.map((m) => <MatchCard key={m.id} m={m} />)}</div>}
        </>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [error, setError] = useState("");
  const load = async (p = page) => {
    try { const r = await get<Paged<NotificationItem>>("/api/notifications", { page: p, page_size: 15 }); setItems(r.items); setTotal(r.total); }
    catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(1); }, []);
  const markRead = async (id: string) => {
    try { await patch(`/api/notifications/${id}/read`); load(); } catch (e) { setError(errorText(e)); }
  };
  const markAll = async () => {
    try { await patch("/api/notifications/read-all"); setPage(1); load(1); } catch (e) { setError(errorText(e)); }
  };
  const unreadOnPage = items.filter((n) => n.status === "unread").length;
  const shown = tab === "unread" ? items.filter((n) => n.status === "unread") : items;
  return (
    <div className="max-w-3xl mx-auto animate-fadeUp">
      <PageHeader title={t("notifications")}
        subtitle={ur ? "ملاپ کی تازہ کاری، جائزے کی درخواستیں اور تصدیق کے نتائج یہاں نظر آتے ہیں۔" : "Match updates, review requests and verification results appear here."}
        actions={<button className={btnGhost} onClick={markAll}><IconCheck className="w-4 h-4" /> {ur ? "سب پڑھی ہوئی کریں" : "Mark all read"}</button>} />
      <ErrorBox text={error} />
      <div className="flex gap-1.5 mt-5 p-1.5 rounded-[14px] bg-white border border-slate-200 shadow-card w-fit" role="group" aria-label={ur ? "اطلاعات کا فلٹر" : "Notification filter"}>
        <button aria-pressed={tab === "all"}
          className={`px-4 py-2 rounded-[10px] text-sm font-semibold transition ${tab === "all" ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
          style={tab === "all" ? { background: NAVY } : undefined} onClick={() => setTab("all")}>
          {ur ? "تمام" : "All"}
        </button>
        <button aria-pressed={tab === "unread"}
          className={`px-4 py-2 rounded-[10px] text-sm font-semibold transition ${tab === "unread" ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
          style={tab === "unread" ? { background: TEAL } : undefined} onClick={() => setTab("unread")}>
          {ur ? "نہ پڑھی گئیں" : "Unread"} <span className="opacity-75">({unreadOnPage})</span>
        </button>
      </div>
      {tab === "unread" && (
        <p className="text-xs text-[#64748B] mt-2">{ur ? "یہ فلٹر اس صفحے پر لوڈ شدہ اطلاعات پر لاگو ہوتا ہے۔" : "This filter applies to the notifications loaded on this page."}</p>
      )}
      {items.length === 0
        ? <EmptyState title={ur ? "ابھی کوئی اطلاع نہیں" : "No notifications yet"} body={ur ? "جب ممکنہ ملاپ ملے گا یا جائزے کی ضرورت ہوگی تو یہاں نظر آئے گا۔" : "When a possible match is found or a review needs your attention, it will appear here."} />
        : shown.length === 0
          ? <EmptyState title={ur ? "اس صفحے پر نہ پڑھی گئی اطلاع نہیں" : "No unread notifications on this page"} body={ur ? "اس صفحے کی تمام اطلاعات پڑھی جا چکی ہیں۔" : "Everything on this page has been read."} />
          : (
            <div className="grid gap-3 mt-5">
              {shown.map((n) => (
                <div key={n.id} className={`fb-card relative overflow-hidden p-4 ps-5 flex gap-3.5 ${n.status === "unread" ? "bg-[#F2FAF8]" : ""}`}>
                  {n.status === "unread" && <span className="absolute inset-y-0 start-0 w-1" style={{ background: TEAL }} aria-hidden="true" />}
                  <span className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
                    style={n.status === "unread" ? { background: TEAL, color: "#fff" } : { background: "#F1F5F9", color: MUTED }}>
                    {notifIcon(n.related_entity_type)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold flex flex-wrap items-center gap-2 text-[#102A43]" dir="auto">
                      {n.title}
                      {n.status === "unread" && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: TEAL }} aria-label={t("unread")} />}
                      {n.status === "unread" && <StatusBadge status="unread" />}
                    </p>
                    <p className="text-[#1F2937] text-sm mt-0.5 leading-relaxed" dir="auto">{n.body}</p>
                    <p className="text-xs text-[#64748B] mt-1.5" title={new Date(n.created_at).toLocaleString()}>{relTime(n.created_at, lang)}</p>
                    <div className="flex gap-4 mt-2 flex-wrap">
                      {n.status === "unread" && <button className="font-semibold text-sm hover:underline text-[#0F9D8A]" onClick={() => markRead(n.id)}>{ur ? "پڑھی ہوئی کریں" : "Mark read"}</button>}
                      {n.related_entity_type === "possible_match" && n.related_entity_id && <Link className="font-semibold text-sm hover:underline text-[#2563EB]" to={`/matches/${n.related_entity_id}`}>{ur ? "ملاپ کھولیں" : "Open match"}</Link>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      <Pagination page={page} total={total} pageSize={15} onPage={(p) => { setPage(p); load(p); }} />
    </div>
  );
}

export function ProfilePage() {
  const { user, refresh } = useAuth();
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [name, setName] = useState(user?.full_name || "");
  const [prefLang, setPrefLang] = useState(user?.preferred_language || "en");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const [token, setToken] = useState(""); const [newPass, setNewPass] = useState("");
  const save = async () => {
    try { await patch("/api/auth/me", { full_name: name, preferred_language: prefLang }); await refresh(); setOk(ur ? "پروفائل اپ ڈیٹ ہو گئی۔" : "Profile updated."); }
    catch (e) { setError(errorText(e)); }
  };
  const reset = async () => {
    try { await post("/api/auth/password-reset/confirm", { token, new_password: newPass }); setOk(ur ? "پاس ورڈ تبدیل ہو گیا۔ براہ کرم دوبارہ لاگ ان کریں۔" : "Password changed. Please log in again."); }
    catch (e) { setError(errorText(e)); }
  };
  const initials = (user?.full_name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const roleLabel = (user?.role || "").replaceAll("_", " ");
  return (
    <div className="max-w-lg mx-auto animate-fadeUp">
      <PageHeader title={ur ? "صارف پروفائل" : "User Profile"} subtitle={ur ? "آپ کے اکاؤنٹ کی تفصیلات اور ترجیحات" : "Your account details and preferences"} />
      <div className="fb-card overflow-hidden mt-5">
        <div className="fb-hero-pattern px-6 py-6 text-white flex items-center gap-4">
          <span className="w-14 h-14 rounded-[14px] text-lg font-extrabold flex items-center justify-center ring-1 ring-white/30 shrink-0" style={{ background: TEAL, color: "#fff" }}>{initials}</span>
          <div className="min-w-0">
            <p className="font-bold text-lg leading-tight truncate" dir="auto">{user?.full_name}</p>
            <p className="text-white/80 text-sm truncate" dir="ltr">{user?.email}</p>
            <span className="inline-block mt-1.5 bg-white/10 ring-1 ring-white/25 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize">{roleLabel}</span>
          </div>
        </div>
        <div className="p-6 grid gap-4">
          <ErrorBox text={error} /><SuccessBox text={ok} />
          {/* Account summary chips */}
          <div className="flex flex-wrap gap-2" aria-label={ur ? "اکاؤنٹ کا خلاصہ" : "Account summary"}>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "#E8EEF4", color: NAVY, borderColor: "#D5DEE9" }}>
              <IconShield className="w-3.5 h-3.5" /> <span className="capitalize">{roleLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "#EAF0FE", color: BLUE, borderColor: "#D3E0FD" }}>
              {ur ? "زبان" : "Language"}: {user?.preferred_language === "ur" ? "اردو" : "English"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border"
              style={user?.is_active === false ? { background: "#FDECEC", color: RED, borderColor: "#F5C6C6" } : { background: "#E8F6EC", color: GREEN, borderColor: "#BFE6CC" }}>
              {user?.is_active === false ? (ur ? "معطل" : "Suspended") : (ur ? "فعال اکاؤنٹ" : "Active account")}
            </span>
            {(user?.organizations || []).length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "#E6F5F2", color: TEAL, borderColor: "#BFE8DF" }}>
                <IconUsers className="w-3.5 h-3.5" /> {(user?.organizations || []).length} {ur ? "تنظیم" : "organization(s)"}
              </span>
            )}
          </div>
          {(user?.organizations || []).map((o) => (
            <p key={o.id} className="text-[#1F2937] flex flex-wrap items-center gap-2" dir="auto">
              {ur ? "تنظیم" : "Organization"}: <b>{o.name}</b> <StatusBadge status={o.approval_status} />
            </p>
          ))}
          <Field label={ur ? "پورا نام" : "Full Name"}><input className={inputCls} dir="auto" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={ur ? "ترجیحی زبان" : "Preferred Language"}><select className={inputCls} value={prefLang} onChange={(e) => setPrefLang(e.target.value)}>
            <option value="en">English</option><option value="ur">اردو (Urdu)</option></select></Field>
          <button className={btnCls + " w-fit"} onClick={save}>{ur ? "پروفائل محفوظ کریں" : "Save profile"}</button>
          <div className="border-t border-slate-100 pt-4 grid gap-3">
            <h2 className="font-bold text-[#102A43]">{ur ? "ٹوکن سے پاس ورڈ ری سیٹ کریں" : "Reset password with token"}</h2>
            <p className="text-sm text-[#64748B]">{ur ? "لاگ ان صفحے سے ری سیٹ کی درخواست کریں، یا ایڈمنسٹریٹر سے ٹوکن جاری کروائیں۔" : "Request a reset from the login page, or ask an administrator to issue a token."}</p>
            <Field label={ur ? "ری سیٹ ٹوکن" : "Reset token"}><input className={inputCls} value={token} onChange={(e) => setToken(e.target.value)} /></Field>
            <Field label={ur ? "نیا پاس ورڈ" : "New password"}><input type="password" className={inputCls} value={newPass} onChange={(e) => setNewPass(e.target.value)} /></Field>
            <button className={btnGhost + " w-fit"} onClick={reset}>{ur ? "نیا پاس ورڈ لگائیں" : "Set new password"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatsFull { [k: string]: unknown; charts: { missing_by_province: { province: string; count: number }[]; found_by_province: { province: string; count: number }[];
  monthly_missing: { month: string; count: number }[]; monthly_found: { month: string; count: number }[];
  match_status_distribution: { status: string; count: number }[]; case_status_distribution: { status: string; count: number }[] } }

export function AdminDashboardPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [s, setS] = useState<StatsFull | null>(null);
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const [audit, setAudit] = useState<{ id: string; action: string; entity_type: string; created_at: string; detail: string | null }[]>([]);
  const [running, setRunning] = useState(false);
  const load = async () => {
    try {
      setS(await get<StatsFull>("/api/dashboard/statistics"));
      const a = await get<{ items: typeof audit }>("/api/admin/audit-logs", { page_size: 10 }); setAudit(a.items);
    } catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(); }, []);
  const runAll = async () => {
    setRunning(true);
    try { const r = await post<{ count: number }>("/api/matching/run", { scope: "all" }); setOk(`Scheduled re-matching complete: ${r.count} qualifying candidates.`); load(); }
    catch (e) { setError(errorText(e)); }
    finally { setRunning(false); }
  };
  const num = (k: string) => Number(s?.[k] ?? 0);
  const provinceData = (s?.charts.missing_by_province || []).map((m) => ({ province: m.province, missing: m.count, found: s?.charts.found_by_province.find((f) => f.province === m.province)?.count || 0 }));
  const monthlyData = (s?.charts.monthly_missing || []).map((m) => ({ month: m.month, missing: m.count, found: s?.charts.monthly_found.find((f) => f.month === m.month)?.count || 0 }));
  const tiles: [string, string, ReactNode, Accent][] = [
    ["Total Missing", "total_missing_reports", <IconUserSearch className="w-5 h-5" />, "navy"],
    ["Total Found", "total_found_reports", <IconHandHeart className="w-5 h-5" />, "teal"],
    ["Active Missing", "active_missing_cases", <IconUserSearch className="w-5 h-5" />, "blue"],
    ["Active Found", "active_found_cases", <IconHandHeart className="w-5 h-5" />, "amber"],
    ["Possible Matches", "total_possible_matches", <IconLink className="w-5 h-5" />, "blue"],
    ["Pending Reviews", "pending_match_reviews", <IconGrid className="w-5 h-5" />, "amber"],
    ["Verified Matches", "verified_matches", <IconCheck className="w-5 h-5" />, "green"],
    ["Rejected Matches", "rejected_matches", <IconCheck className="w-5 h-5" />, "red"],
    ["Cases Without Matches", "cases_without_matches", <IconUserSearch className="w-5 h-5" />, "navy"],
    ["Pending Verifications", "pending_mobile_verifications", <IconPhone className="w-5 h-5" />, "amber"],
    ["Verified Numbers", "verified_mobile_numbers", <IconPhone className="w-5 h-5" />, "green"],
    ["Organizations", "registered_organizations", <IconUsers className="w-5 h-5" />, "navy"],
  ];
  const noData = <p className="text-sm text-[#64748B] py-8 text-center">{ur ? "ابھی ڈیٹا نہیں۔" : "No data yet."}</p>;
  return (
    <div className="animate-fadeUp">
      <PageHeader title="Admin Dashboard" subtitle="Live database statistics, match review queues and audit activity"
        actions={<>
          <Link className={btnCls} to="/admin/review">Match Review</Link>
          <Link className={btnGhost} to="/admin/verifications">Contact Verifications</Link>
          <Link className={btnGhost} to="/admin/organizations">Organizations &amp; Users</Link>
          <button className={btnGhost} onClick={runAll} disabled={running}>{running ? "Re-matching…" : "Run re-matching (all active)"}</button>
        </>} />
      <ErrorBox text={error} /><SuccessBox text={ok} />
      {!s && !error ? <LoadingState text="Loading statistics…" /> : s && (
        <>
          {/* Queue summary strip */}
          <div className="grid sm:grid-cols-2 gap-3.5 mt-5">
            <Link to="/admin/review" className="fb-card p-4 flex items-center gap-3.5 hover:shadow-lift hover:-translate-y-0.5 transition">
              <span className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0" style={{ background: "#FBF3E2", color: AMBER }}><IconGrid className="w-5 h-5" /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-[13px] font-semibold text-[#64748B]">{ur ? "زیر التواء جائزے" : "Pending Reviews"}</span>
                <span className="block text-2xl font-extrabold tabular-nums leading-tight text-[#102A43]">{num("pending_match_reviews")}</span>
              </span>
              <span className="text-sm font-semibold shrink-0 text-[#2563EB]">{ur ? "قطار کھولیں" : "Open queue"}</span>
              <IconArrow className="w-4 h-4 rtl:rotate-180 shrink-0 text-[#2563EB]" />
            </Link>
            <Link to="/admin/verifications" className="fb-card p-4 flex items-center gap-3.5 hover:shadow-lift hover:-translate-y-0.5 transition">
              <span className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0" style={{ background: "#E6F5F2", color: TEAL }}><IconPhone className="w-5 h-5" /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-[13px] font-semibold text-[#64748B]">{ur ? "زیر التواء تصدیقات" : "Pending Verifications"}</span>
                <span className="block text-2xl font-extrabold tabular-nums leading-tight text-[#102A43]">{num("pending_mobile_verifications")}</span>
              </span>
              <span className="text-sm font-semibold shrink-0 text-[#2563EB]">{ur ? "قطار کھولیں" : "Open queue"}</span>
              <IconArrow className="w-4 h-4 rtl:rotate-180 shrink-0 text-[#2563EB]" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
            {tiles.map(([label, k, icon, accent]) => <StatTile key={k} label={label} value={num(k)} icon={icon} accent={accent} />)}
          </div>

          <div className="grid md:grid-cols-2 gap-4 mt-5">
            <ChartCard title="Reports by Province">
              {provinceData.length === 0 ? noData : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={provinceData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="province" tick={{ fontSize: 12, fill: "#475569" }} axisLine={{ stroke: "#cbd5e1" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} />
                    <Tooltip cursor={{ fill: "rgba(16,42,67,.05)" }} contentStyle={tooltipStyle} /><Legend />
                    <Bar dataKey="missing" fill={NAVY} name="Missing" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="found" fill={TEAL} name="Found" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
            <ChartCard title="Monthly Reports">
              {monthlyData.length === 0 ? noData : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#475569" }} axisLine={{ stroke: "#cbd5e1" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} />
                    <Tooltip cursor={{ fill: "rgba(16,42,67,.05)" }} contentStyle={tooltipStyle} /><Legend />
                    <Bar dataKey="missing" fill={BLUE} name="Missing" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="found" fill={AMBER} name="Found" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
            <ChartCard title="Match Status Distribution">
              {(s.charts.match_status_distribution || []).length === 0 ? noData : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={s.charts.match_status_distribution} dataKey="count" nameKey="status" label innerRadius={45} outerRadius={85} paddingAngle={2}>
                      {s.charts.match_status_distribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
            <ChartCard title="Case Status Distribution">
              {(s.charts.case_status_distribution || []).length === 0 ? noData : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={s.charts.case_status_distribution} dataKey="count" nameKey="status" label innerRadius={45} outerRadius={85} paddingAngle={2}>
                      {s.charts.case_status_distribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          <div id="audit" className="fb-card p-5 mt-5 scroll-mt-24">
            <h3 className="font-bold flex items-center gap-2 text-[#102A43]"><IconClock className="w-5 h-5 text-[#0F9D8A]" /> Recent audit activity</h3>
            {audit.length === 0 ? <p className="text-[#64748B] mt-2 text-sm">No audit activity yet.</p> : (
              <ol className="relative mt-4 ms-2 border-s-2 border-slate-100 ps-5 grid gap-4">
                {audit.map((a) => (
                  <li key={a.id} className="relative text-sm">
                    <span className="absolute -start-[27px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white" style={{ background: TEAL }} aria-hidden="true" />
                    <p className="text-[#1F2937]"><b>{a.action}</b> <span className="text-[#64748B]">({a.entity_type})</span>{a.detail ? ` — ${a.detail}` : ""}</p>
                    <p className="text-xs text-[#64748B] mt-0.5" title={new Date(a.created_at).toLocaleString()}>{relTime(a.created_at, lang)} · {new Date(a.created_at).toLocaleString()}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function AdminReviewPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [data, setData] = useState<{ matches: MatchItem[]; count: number } | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score_desc" | "score_asc" | "newest">("score_desc");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const PAGE_SIZE = 10;
  const load = async (st = status) => {
    try { setData(await get("/api/matching/results", { page_size: 50, ...(st ? { status: st } : {}) })); }
    catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(""); }, []);
  const startReview = async (id: string) => {
    setBusyId(id);
    try {
      await post(`/api/matching/${id}/review`, { action: "start_review", notes: "" });
      setOk(ur ? "جائزہ شروع ہو گیا۔" : "Review started.");
      await load();
    } catch (e) { setError(errorText(e)); }
    finally { setBusyId(""); }
  };
  const statuses = ["", "New Candidate", "Pending Admin Review", "Under Review", "More Information Required", "Verified by Authorized Reviewer", "Rejected", "Closed"];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data?.matches || []).filter((m) => !q ||
      [m.missing_case_ref, m.found_case_ref, m.status, m.id].filter(Boolean).some((v) => String(v).toLowerCase().includes(q)));
    const sorted = [...list];
    if (sort === "score_desc") sorted.sort((a, b) => b.final_score - a.final_score);
    else if (sort === "score_asc") sorted.sort((a, b) => a.final_score - b.final_score);
    else sorted.sort((a, b) => new Date(b.calculated_at).getTime() - new Date(a.calculated_at).getTime());
    return sorted;
  }, [data, query, sort]);
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <div className="animate-fadeUp">
      <PageHeader title="Admin Match Review" subtitle="Review candidates by status. Open a match to approve, reject, or request more information." />
      <ErrorBox text={error} /><SuccessBox text={ok} />
      <div className="flex gap-1.5 mt-5 flex-wrap p-1.5 rounded-[14px] bg-white border border-slate-200 shadow-card w-fit max-w-full" role="group" aria-label="Filter by status">
        {statuses.map((st) => (
          <button key={st || "all"} aria-pressed={status === st}
            className={`px-3.5 py-2 rounded-[10px] text-sm font-semibold transition ${status === st ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
            style={status === st ? { background: NAVY } : undefined}
            onClick={() => { setStatus(st); setPage(1); load(st); }}>{st || "All"}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-4">
        <div className="relative flex-1 min-w-[220px]">
          <IconSearch className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          <input className={inputCls + " ps-9"} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder={ur ? "کیس نمبر یا حالت تلاش کریں" : "Search by case reference or status"} aria-label={ur ? "ملاپ تلاش کریں" : "Search matches"} />
        </div>
        <select className={inputCls + " w-auto"} value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }} aria-label={ur ? "ترتیب" : "Sort matches"}>
          <option value="score_desc">{ur ? "سب سے زیادہ اسکور" : "Highest score"}</option>
          <option value="score_asc">{ur ? "سب سے کم اسکور" : "Lowest score"}</option>
          <option value="newest">{ur ? "تازہ ترین" : "Newest"}</option>
        </select>
      </div>
      <p className="text-xs text-[#64748B] mt-2 flex items-center gap-1.5">
        <IconInfo className="w-3.5 h-3.5 shrink-0" />
        {ur ? "تلاش، ترتیب اور صفحہ بندی لوڈ شدہ نتائج پر لاگو ہوتی ہے (فی حالت زیادہ سے زیادہ 50)۔" : "Search, sort and paging apply to the loaded results (up to 50 per status)."}
      </p>
      {!data
        ? <LoadingState text="Loading matches…" />
        : data.matches.length === 0
          ? <EmptyState title="No matches in this status" body="Candidates in this status will appear here as reports are matched and reviewed." />
          : filtered.length === 0
            ? <EmptyState title={ur ? "کوئی ملاپ نہیں ملا" : "No matches found"} body={ur ? "تلاش کے الفاظ بدل کر دوبارہ کوشش کریں۔" : "Try different search words."} action={<button className={btnGhost} onClick={() => { setQuery(""); setPage(1); }}>{ur ? "تلاش صاف کریں" : "Clear search"}</button>} />
            : (
              <>
                <p className="text-sm text-[#64748B] mt-4 font-medium">{filtered.length} {ur ? "امیدوار" : "candidate(s)"}{data.count > data.matches.length ? ` · ${ur ? "کل" : "of"} ${data.count}` : ""}</p>
                <div className="grid gap-4 mt-3">
                  {pageItems.map((m) => (
                    <MatchCard key={m.id} m={m} actions={
                      <div className="flex gap-2 flex-wrap">
                        {(m.status === "New Candidate" || m.status === "Pending Admin Review") && (
                          <button className={btnCls + " " + btnSm} disabled={busyId === m.id} onClick={() => startReview(m.id)}>
                            {busyId === m.id ? (ur ? "شروع ہو رہا ہے…" : "Starting…") : (ur ? "جائزہ شروع کریں" : "Start review")}
                          </button>
                        )}
                        <Link className={btnGhost + " " + btnSm} to={`/matches/${m.id}`}>{ur ? "تفصیل دیکھیں" : "View details"}</Link>
                      </div>
                    } />
                  ))}
                </div>
                <Pagination page={page} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
              </>
            )}
    </div>
  );
}
