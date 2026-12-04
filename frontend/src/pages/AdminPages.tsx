import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { get, post, patch, del, errorText } from "../services/api";
import type { Contact } from "../types/api";
import { ErrorBox, SuccessBox, btnCls, btnGhost, btnDanger, btnSm, Field, inputCls, useConfirm, PageHeader, EmptyState, StatusBadge } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { IconArrow, IconBell, IconCheck, IconHandHeart, IconInfo, IconLink, IconPhone, IconSearch, IconShield, IconUserSearch, IconUsers } from "../components/icons";

/* FindBack Pakistan v2 palette */
const NAVY = "#102A43";
const BLUE = "#2563EB";
const TEAL = "#0F9D8A";
const AMBER = "#D97706";
const GREEN = "#16A34A";
const MUTED = "#64748B";

function initialsOf(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
}

function PillGroup({ options, value, onChange, label }: {
  options: { value: string; label: string; count?: number }[];
  value: string; onChange: (v: string) => void; label: string;
}) {
  return (
    <div className="flex gap-1.5 flex-wrap p-1.5 rounded-[14px] bg-white border border-slate-200 shadow-card w-fit max-w-full" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value || "all"} aria-pressed={value === o.value}
          className={`px-3.5 py-2 rounded-[10px] text-sm font-semibold transition ${value === o.value ? "text-white shadow-card" : "text-[#64748B] hover:bg-slate-50"}`}
          style={value === o.value ? { background: NAVY } : undefined}
          onClick={() => onChange(o.value)}>
          {o.label}{o.count !== undefined && <span className="opacity-75"> ({o.count})</span>}
        </button>
      ))}
    </div>
  );
}

function SearchInput({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="relative w-full sm:w-80">
      <IconSearch className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
      <input className={inputCls + " ps-9"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
    </div>
  );
}

export function VerificationPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [value, setValue] = useState(""); const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const load = async () => { try { setContacts((await get<{ items: Contact[] }>("/api/contacts/me")).items); } catch (e) { setError(errorText(e)); } };
  useEffect(() => { load(); }, []);
  const add = async () => {
    try { await post("/api/contacts", { value, contact_type: "primary_mobile", is_primary: contacts.length === 0 }); setOk("Contact saved with Pending status. An administrator will verify it manually (no OTP)."); setValue(""); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const request = async (id: string) => {
    try { await post(`/api/contacts/${id}/request-manual-verification`); setOk("Manual verification requested."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const statusHint = (st: string): string => {
    const s = st.toLowerCase();
    if (s.includes("verified") && !s.includes("reverification")) return ur ? "دستی طور پر تصدیق شدہ۔" : "Verified manually by an administrator.";
    if (s.includes("reject")) return ur ? "مسترد — دوبارہ تصدیق کی درخواست کر سکتے ہیں۔" : "Rejected — you can request re-verification.";
    if (s.includes("reverification")) return ur ? "دوبارہ تصدیق درکار ہے۔" : "Re-verification is required.";
    if (s.includes("review")) return ur ? "ایڈمنسٹریٹر جائزہ لے رہا ہے۔" : "An administrator is reviewing this number.";
    return ur ? "ایڈمنسٹریٹر کے جائزے کا انتظار ہے۔" : "Waiting for administrator review.";
  };
  const verifiedCount = contacts.filter((c) => c.verification_status.toLowerCase() === "verified").length;
  return (
    <div className="max-w-3xl mx-auto animate-fadeUp">
      <PageHeader title={ur ? "دستی رابطہ تصدیق" : "Manual Contact Verification"}
        subtitle={ur ? "فائنڈ بیک پاکستان OTP یا SMS استعمال نہیں کرتا۔ ایڈمنسٹریٹر مناسب طریقے سے رابطہ کر کے نتیجہ درج کرتا ہے۔ تصدیق شدہ نمبر شناخت کا ثبوت نہیں ہے۔"
          : "FindBack Pakistan does not use OTP or SMS. An administrator contacts you through an appropriate method and records the result. A verified number is not proof of identity."} />
      <ErrorBox text={error} /><SuccessBox text={ok} />
      {contacts.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "#E8EEF4", color: NAVY, borderColor: "#D5DEE9" }}>
            <IconPhone className="w-3.5 h-3.5" /> {contacts.length} {ur ? "نمبر محفوظ" : "number(s) saved"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "#E8F6EC", color: GREEN, borderColor: "#BFE6CC" }}>
            <IconCheck className="w-3.5 h-3.5" /> {verifiedCount} {ur ? "تصدیق شدہ" : "verified"}
          </span>
        </div>
      )}
      <div className="fb-card p-5 mt-5">
        <h2 className="font-bold flex items-center gap-2 text-[#102A43]"><IconPhone className="w-5 h-5 text-[#0F9D8A]" /> {ur ? "رابطہ نمبر شامل کریں" : "Add a contact number"}</h2>
        <div className="grid md:grid-cols-[1fr_auto] gap-3.5 mt-3.5">
          <Field label={ur ? "موبائل نمبر" : "Mobile number"}><input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} placeholder="03xx-xxxxxxx" dir="ltr" /></Field>
          <div className="flex items-end"><button className={btnCls} onClick={add}>{ur ? "نمبر شامل کریں" : "Add contact number"}</button></div>
        </div>
        <p className="text-xs text-[#64748B] mt-3 flex items-center gap-1.5"><IconShield className="w-3.5 h-3.5 shrink-0" /> {ur ? "نمبر خفیہ طور پر محفوظ ہوتے ہیں اور کبھی عوامی طور پر نہیں دکھائے جاتے۔" : "Numbers are stored encrypted and never shown publicly."}</p>
      </div>
      <h2 className="font-extrabold text-lg mt-7 tracking-tight text-[#102A43]">{ur ? "آپ کے رابطہ نمبر" : "Your contact numbers"}</h2>
      {contacts.length === 0
        ? <EmptyState title={ur ? "ابھی کوئی رابطہ نمبر نہیں" : "No contact numbers yet"} body={ur ? "اوپر نمبر شامل کریں تاکہ ایڈمنسٹریٹر ممکنہ ملاپ کے بارے میں رابطہ کر سکے۔" : "Add a number above so administrators can reach you about possible matches."} />
        : (
          <div className="grid gap-3 mt-3">
            {contacts.map((c) => (
              <div key={c.id} className="fb-card p-4 flex flex-wrap items-center gap-3">
                <span className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0" style={{ background: "#E8EEF4", color: NAVY }}><IconPhone className="w-5 h-5" /></span>
                <div className="flex-1 min-w-[160px]">
                  <p className="font-bold text-[#102A43]" dir="ltr">{c.value}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{statusHint(c.verification_status)}{c.is_primary ? (ur ? " · بنیادی نمبر" : " · Primary") : ""}</p>
                </div>
                <StatusBadge status={c.verification_status} />
                {(c.verification_status === "Rejected" || c.verification_status === "Reverification Required") &&
                  <button className={btnGhost + " " + btnSm} onClick={() => request(c.id)}>{ur ? "دوبارہ تصدیق کی درخواست" : "Request re-verification"}</button>}
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

interface VerificationItem { id: string; status: string; contact: Contact | null; notes: string | null }
export function AdminVerificationsPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const { ask, dialog } = useConfirm();
  const load = async () => { try { setItems((await get<{ items: VerificationItem[] }>("/api/admin/contact-verifications")).items); } catch (e) { setError(errorText(e)); } };
  useEffect(() => { load(); }, []);
  const review = async (id: string, action: string) => {
    try { await post(`/api/admin/contact-verifications/${id}/review`, { action, notes: `Admin action: ${action}` }); setOk("Verification updated."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const matchesFilter = (st: string, f: string): boolean => {
    if (!f) return true;
    const s = st.toLowerCase();
    switch (f) {
      case "pending": return s === "pending";
      case "under_review": return s.includes("under review");
      case "verified": return s === "verified";
      case "rejected": return s.includes("reject");
      case "reverification": return s.includes("reverification");
      default: return true;
    }
  };
  const countFor = (f: string) => items.filter((v) => matchesFilter(v.status, f)).length;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((v) => matchesFilter(v.status, filter) &&
      (!q || (v.contact?.masked_value || "").toLowerCase().includes(q) || v.status.toLowerCase().includes(q)));
  }, [items, filter, query]);
  return (
    <div className="max-w-3xl mx-auto animate-fadeUp">
      {dialog}
      <PageHeader title="Contact Verification Queue" subtitle="Numbers are masked in this list. Open a review to see the full number, contact the owner manually, then record the result." />
      <ErrorBox text={error} /><SuccessBox text={ok} />
      <div className="flex flex-wrap items-center gap-3 mt-5">
        <PillGroup label={ur ? "حالت کا فلٹر" : "Status filter"} value={filter} onChange={setFilter} options={[
          { value: "", label: ur ? "تمام" : "All", count: items.length },
          { value: "pending", label: "Pending", count: countFor("pending") },
          { value: "under_review", label: "Under Review", count: countFor("under_review") },
          { value: "verified", label: "Verified", count: countFor("verified") },
          { value: "rejected", label: "Rejected", count: countFor("rejected") },
          { value: "reverification", label: "Reverification Required", count: countFor("reverification") },
        ]} />
        <SearchInput value={query} onChange={setQuery} placeholder={ur ? "چھپا ہوا نمبر تلاش کریں" : "Search masked number"} label={ur ? "تصدیقات تلاش کریں" : "Search verifications"} />
      </div>
      {items.length === 0
        ? <EmptyState title="Queue is empty" body="No pending verifications. New manual-verification requests will appear here." />
        : shown.length === 0
          ? <EmptyState title={ur ? "کوئی تصدیق نہیں ملی" : "No verifications match"} body={ur ? "فلٹر یا تلاش بدل کر دوبارہ کوشش کریں۔" : "Try a different status filter or search."} action={<button className={btnGhost} onClick={() => { setFilter(""); setQuery(""); }}>{ur ? "فلٹر صاف کریں" : "Clear filters"}</button>} />
          : (
            <div className="grid gap-3 mt-5">
              {shown.map((v) => (
                <div key={v.id} className="fb-card p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0" style={{ background: "#E6F5F2", color: TEAL }}><IconPhone className="w-5 h-5" /></span>
                    <p className="flex-1 min-w-[160px] font-bold tabular-nums text-[#102A43]" dir="ltr">{v.contact?.masked_value || "—"}</p>
                    <StatusBadge status={v.status} />
                  </div>
                  {v.notes && <p className="text-sm text-[#64748B] mt-2.5 bg-slate-50 border border-slate-100 rounded-[10px] px-3 py-2" dir="auto">{v.notes}</p>}
                  <div className="flex gap-2 mt-3.5 flex-wrap">
                    <button className={btnGhost + " " + btnSm} onClick={() => review(v.id, "start_review")}>Start review</button>
                    <button className={btnCls + " " + btnSm} onClick={() => ask("Approve verification?", "Only approve after manually contacting the number owner.", () => review(v.id, "approve"))}>
                      <IconCheck className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button className={btnDanger + " " + btnSm} onClick={() => ask("Reject verification?", "The owner will be notified.", () => review(v.id, "reject"))}>Reject</button>
                    <button className={btnGhost + " " + btnSm} onClick={() => review(v.id, "request_reverification")}>Request re-verification</button>
                  </div>
                </div>
              ))}
            </div>
          )}
    </div>
  );
}

interface Org { id: string; name: string; org_type: string; approval_status: string; city: string | null }
interface AdminUser { id: string; full_name: string; email: string; role: string; is_active: boolean }
export function AdminOrganizationsPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [orgs, setOrgs] = useState<Org[]>([]); const [users, setUsers] = useState<AdminUser[]>([]);
  const [orgQuery, setOrgQuery] = useState(""); const [orgFilter, setOrgFilter] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const { ask, dialog } = useConfirm();
  const load = async () => {
    try {
      setOrgs((await get<{ items: Org[] }>("/api/admin/organizations")).items);
      setUsers((await get<{ items: AdminUser[] }>("/api/admin/users", { page_size: 50 })).items);
    } catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(); }, []);
  const decide = async (id: string, decision: string) => {
    try { await post(`/api/admin/organizations/${id}/decision`, { decision }); setOk("Organization decision saved."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const toggleUser = async (u: AdminUser) => {
    try { await patch(`/api/admin/users/${u.id}/${u.is_active ? "suspend" : "activate"}`); setOk("User updated."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const issueReset = async (u: AdminUser) => {
    try {
      const r = await post<{ reset_token: string }>("/api/admin/password-reset/issue", { user_id: u.id });
      setOk(`Reset token for ${u.email} (share securely, expires in 60 minutes): ${r.reset_token}`);
    } catch (e) { setError(errorText(e)); }
  };
  const orgStatusMatch = (o: Org, f: string) => {
    if (!f) return true;
    const s = o.approval_status.toLowerCase();
    if (f === "pending") return s.includes("pending");
    if (f === "approved") return s.includes("approved") && !s.includes("reject");
    if (f === "rejected") return s.includes("reject");
    return true;
  };
  const shownOrgs = useMemo(() => {
    const q = orgQuery.trim().toLowerCase();
    return orgs.filter((o) => orgStatusMatch(o, orgFilter) &&
      (!q || [o.name, o.city, o.org_type, o.approval_status].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))));
  }, [orgs, orgQuery, orgFilter]);
  const shownUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => !q || [u.full_name, u.email, u.role].some((v) => v.toLowerCase().includes(q)));
  }, [users, userQuery]);

  const orgActions = (o: Org) => (
    <div className="flex gap-2 flex-wrap">
      <button className={btnCls + " " + btnSm} onClick={() => ask("Approve organization?", "Approved organizations gain institutional privileges.", () => decide(o.id, "approve"))}>Approve</button>
      <button className={btnDanger + " " + btnSm} onClick={() => ask("Reject organization?", "The organization will be notified.", () => decide(o.id, "reject"))}>Reject</button>
    </div>
  );
  const userActions = (u: AdminUser) => (
    <div className="flex gap-2 flex-wrap">
      <button className={(u.is_active ? btnDanger : btnCls) + " " + btnSm} onClick={() => ask(u.is_active ? "Suspend user?" : "Activate user?", "Suspended users cannot log in.", () => toggleUser(u))}>{u.is_active ? "Suspend" : "Activate"}</button>
      <button className={btnGhost + " " + btnSm} onClick={() => issueReset(u)}>Issue reset token</button>
    </div>
  );
  const thCls = "sticky top-0 bg-white text-start text-xs font-bold uppercase tracking-wide text-[#64748B] px-4 py-3 border-b border-slate-200";
  const tdCls = "px-4 py-3 align-middle border-b border-slate-100";

  return (
    <div className="animate-fadeUp">
      {dialog}
      <PageHeader title="Organizations &amp; Users" subtitle="Approve partner organizations before they receive institutional privileges, and manage user accounts." />
      <ErrorBox text={error} /><SuccessBox text={ok} />

      <section id="organizations" className="scroll-mt-24">
        <h2 className="font-extrabold text-lg mt-7 tracking-tight flex items-center gap-2 text-[#102A43]">
          <IconUsers className="w-5 h-5 text-[#0F9D8A]" /> Organizations <span className="text-[#64748B] font-semibold text-sm">({shownOrgs.length}{shownOrgs.length !== orgs.length ? ` / ${orgs.length}` : ""})</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <PillGroup label={ur ? "تنظیم کی حالت" : "Organization status"} value={orgFilter} onChange={setOrgFilter} options={[
            { value: "", label: ur ? "تمام" : "All", count: orgs.length },
            { value: "pending", label: "Pending", count: orgs.filter((o) => orgStatusMatch(o, "pending")).length },
            { value: "approved", label: "Approved", count: orgs.filter((o) => orgStatusMatch(o, "approved")).length },
            { value: "rejected", label: "Rejected", count: orgs.filter((o) => orgStatusMatch(o, "rejected")).length },
          ]} />
          <SearchInput value={orgQuery} onChange={setOrgQuery} placeholder={ur ? "نام، شہر یا حالت تلاش کریں" : "Search name, city or status"} label={ur ? "تنظیمیں تلاش کریں" : "Search organizations"} />
        </div>
        {orgs.length === 0
          ? <EmptyState title="No organizations registered" body="Hospitals, police stations, shelters and other organizations will appear here after registration." />
          : shownOrgs.length === 0
            ? <EmptyState title={ur ? "کوئی تنظیم نہیں ملی" : "No organizations match"} body={ur ? "فلٹر یا تلاش بدل کر دوبارہ کوشش کریں۔" : "Try a different status filter or search."} action={<button className={btnGhost} onClick={() => { setOrgFilter(""); setOrgQuery(""); }}>{ur ? "فلٹر صاف کریں" : "Clear filters"}</button>} />
            : (
              <>
                {/* Desktop table */}
                <div className="fb-card overflow-hidden mt-4 hidden md:block">
                  <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                    <table className="w-full text-sm min-w-[640px]">
                      <thead><tr>
                        <th className={thCls}>Organization</th><th className={thCls}>Type</th><th className={thCls}>City</th><th className={thCls}>Status</th><th className={thCls}>Actions</th>
                      </tr></thead>
                      <tbody>
                        {shownOrgs.map((o) => (
                          <tr key={o.id} className="hover:bg-[#F7F9FC]">
                            <td className={tdCls}>
                              <span className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 text-xs font-extrabold" style={{ background: "#E8EEF4", color: NAVY }}>{initialsOf(o.name)}</span>
                                <span className="font-bold text-[#102A43]" dir="auto">{o.name}</span>
                              </span>
                            </td>
                            <td className={tdCls + " capitalize text-[#1F2937]"}>{o.org_type.replaceAll("_", " ")}</td>
                            <td className={tdCls + " text-[#1F2937]"}>{o.city || "—"}</td>
                            <td className={tdCls}><StatusBadge status={o.approval_status} /></td>
                            <td className={tdCls}>{orgActions(o)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                {/* Mobile cards */}
                <div className="grid gap-3 mt-4 md:hidden">
                  {shownOrgs.map((o) => (
                    <div key={o.id} className="fb-card p-4 flex flex-wrap items-center gap-3">
                      <span className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 text-sm font-extrabold" style={{ background: "#E8EEF4", color: NAVY }}>{initialsOf(o.name)}</span>
                      <div className="flex-1 min-w-[180px]">
                        <p className="font-bold text-[#102A43]" dir="auto">{o.name}</p>
                        <p className="text-xs text-[#64748B] capitalize">{o.org_type.replaceAll("_", " ")}{o.city ? ` · ${o.city}` : ""}</p>
                      </div>
                      <StatusBadge status={o.approval_status} />
                      {orgActions(o)}
                    </div>
                  ))}
                </div>
              </>
            )}
      </section>

      <section id="users" className="scroll-mt-24">
        <h2 className="font-extrabold text-lg mt-9 tracking-tight flex items-center gap-2 text-[#102A43]">
          <IconUsers className="w-5 h-5 text-[#2563EB]" /> Users <span className="text-[#64748B] font-semibold text-sm">({shownUsers.length}{shownUsers.length !== users.length ? ` / ${users.length}` : ""})</span>
        </h2>
        <div className="mt-3">
          <SearchInput value={userQuery} onChange={setUserQuery} placeholder={ur ? "نام، ای میل یا کردار تلاش کریں" : "Search name, email or role"} label={ur ? "صارفین تلاش کریں" : "Search users"} />
        </div>
        {users.length === 0
          ? <EmptyState title="No users yet" body="Registered user accounts will appear here." />
          : shownUsers.length === 0
            ? <EmptyState title={ur ? "کوئی صارف نہیں ملا" : "No users match"} body={ur ? "تلاش بدل کر دوبارہ کوشش کریں۔" : "Try a different search."} action={<button className={btnGhost} onClick={() => setUserQuery("")}>{ur ? "تلاش صاف کریں" : "Clear search"}</button>} />
            : (
              <>
                <div className="fb-card overflow-hidden mt-4 hidden md:block">
                  <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                    <table className="w-full text-sm min-w-[680px]">
                      <thead><tr>
                        <th className={thCls}>User</th><th className={thCls}>Email</th><th className={thCls}>Role</th><th className={thCls}>Status</th><th className={thCls}>Actions</th>
                      </tr></thead>
                      <tbody>
                        {shownUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#F7F9FC]">
                            <td className={tdCls}>
                              <span className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 text-xs font-extrabold text-white" style={{ background: u.is_active ? TEAL : MUTED }}>{initialsOf(u.full_name)}</span>
                                <span className="font-bold text-[#102A43]" dir="auto">{u.full_name}</span>
                              </span>
                            </td>
                            <td className={tdCls + " text-[#1F2937]"} dir="ltr">{u.email}</td>
                            <td className={tdCls + " capitalize text-[#1F2937]"}>{u.role.replaceAll("_", " ")}</td>
                            <td className={tdCls}><StatusBadge status={u.is_active ? "active" : "suspended"} /></td>
                            <td className={tdCls}>{userActions(u)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="grid gap-3 mt-4 md:hidden">
                  {shownUsers.map((u) => (
                    <div key={u.id} className="fb-card p-4 flex flex-wrap items-center gap-3">
                      <span className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 text-sm font-extrabold text-white" style={{ background: u.is_active ? TEAL : MUTED }}>{initialsOf(u.full_name)}</span>
                      <div className="flex-1 min-w-[180px]">
                        <p className="font-bold text-[#102A43]" dir="auto">{u.full_name}</p>
                        <p className="text-xs text-[#64748B]"><span dir="ltr">{u.email}</span> · <span className="capitalize">{u.role.replaceAll("_", " ")}</span></p>
                      </div>
                      <StatusBadge status={u.is_active ? "active" : "suspended"} />
                      {userActions(u)}
                    </div>
                  ))}
                </div>
              </>
            )}
      </section>
    </div>
  );
}

export function OrganizationDashboardPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const { ask, dialog } = useConfirm();
  const [orgs, setOrgs] = useState<{ id: string; name: string; approval_status: string; members: { user_id: string; member_role: string }[] }[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);
  const [memberId, setMemberId] = useState(""); const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const load = async () => {
    try {
      setOrgs((await get<{ items: typeof orgs }>("/api/organizations/me")).items);
      setAnalytics(await get("/api/organizations/me/analytics"));
    } catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(); }, []);
  const addMember = async (orgId: string) => {
    try { await post(`/api/organizations/${orgId}/members`, { user_id: memberId, member_role: "member" }); setOk("Staff member added."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const removeMember = async (orgId: string, uid: string) => {
    try { await del(`/api/organizations/${orgId}/members/${uid}`); setOk("Member removed."); load(); }
    catch (e) { setError(errorText(e)); }
  };
  const staffTotal = orgs.reduce((s, o) => s + o.members.length, 0);
  const tiles: { label: string; value: string; icon: ReactNode; bg: string; fg: string }[] = [
    ...(analytics ? [
      { label: ur ? "گمشدگی رپورٹس" : "Missing Reports", value: String(analytics["missing_reports"] ?? 0), icon: <IconUserSearch className="w-5 h-5" />, bg: "#E8EEF4", fg: NAVY },
      { label: ur ? "ملنے کی رپورٹس" : "Found Reports", value: String(analytics["found_reports"] ?? 0), icon: <IconHandHeart className="w-5 h-5" />, bg: "#E6F5F2", fg: TEAL },
      { label: ur ? "ممکنہ ملاپ" : "Possible Matches", value: String(analytics["possible_matches"] ?? 0), icon: <IconLink className="w-5 h-5" />, bg: "#EAF0FE", fg: BLUE },
      { label: ur ? "فعال کیسز" : "Active Cases", value: String(analytics["active_cases"] ?? 0), icon: <IconCheck className="w-5 h-5" />, bg: "#E8F6EC", fg: GREEN },
    ] : []),
    { label: ur ? "عملے کے ارکان" : "Staff Members", value: String(staffTotal), icon: <IconUsers className="w-5 h-5" />, bg: "#FBF3E2", fg: AMBER },
  ];
  return (
    <div className="animate-fadeUp">
      {dialog}
      <PageHeader title={ur ? "تنظیم ڈیش بورڈ" : "Organization Dashboard"} subtitle={ur ? "آپ کے ادارے کی رپورٹس، ملاپ اور عملہ" : "Your institution's reports, matches and staff members"}
        actions={<>
          <Link className={btnCls} to="/report-missing">{ur ? "گمشدگی رپورٹ جمع کریں" : "Submit Missing Report"}</Link>
          <Link className={btnGhost} to="/report-found">{ur ? "ملنے کی رپورٹ جمع کریں" : "Submit Found Report"}</Link>
          <Link className={btnGhost} to="/matches">{ur ? "ممکنہ ملاپ دیکھیں" : "View Possible Matches"}</Link>
          <Link className={btnGhost} to="/notifications"><IconBell className="w-4 h-4" /> {ur ? "اطلاعات" : "Notifications"}</Link>
        </>} />
      <ErrorBox text={error} /><SuccessBox text={ok} />
      {orgs.length === 0 && <EmptyState title={ur ? "تنظیم کے رکن نہیں" : "Not an organization member"} body={ur ? "یہ اکاؤنٹ کسی تنظیم کا رکن نہیں ہے۔ اس پورٹل کے لیے تنظیم اکاؤنٹ رجسٹر کریں۔" : "This account is not a member of any organization. Register an organization account to use this portal."} />}
      {orgs.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mt-5">
          {tiles.map((tl) => (
            <div key={tl.label} className="fb-card p-4 hover:shadow-lift transition">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#64748B] leading-snug">{tl.label}</p>
                <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0" style={{ background: tl.bg, color: tl.fg }}>{tl.icon}</span>
              </div>
              <p className="text-[28px] font-extrabold tabular-nums leading-none mt-1 text-[#102A43]">{tl.value}</p>
            </div>
          ))}
        </div>
      )}
      {orgs.map((o) => (
        <div key={o.id} className="fb-card overflow-hidden mt-4">
          <div className="px-5 py-4 flex flex-wrap items-center gap-3.5 border-b border-slate-100" style={{ background: "#F7F9FC" }}>
            <span className="w-12 h-12 rounded-[12px] flex items-center justify-center shrink-0 text-base font-extrabold text-white" style={{ background: NAVY }}>{initialsOf(o.name)}</span>
            <div className="flex-1 min-w-[180px]">
              <h2 className="font-extrabold tracking-tight text-[#102A43]" dir="auto">{o.name}</h2>
              <p className="text-xs text-[#64748B] mt-0.5">{o.members.length} {ur ? "عملے کے ارکان" : "staff member(s)"}</p>
            </div>
            <StatusBadge status={o.approval_status} />
          </div>
          <div className="p-5">
            {o.approval_status !== "approved" && (
              <div className="flex gap-2.5 rounded-[12px] px-3.5 py-3 text-sm border" style={{ background: "#FBF3E2", borderColor: "#F0DCB4", color: "#7A4A08" }}>
                <IconInfo className="w-5 h-5 shrink-0 mt-0.5" />
                <p>{ur ? "ایڈمنسٹریٹر کی دستی منظوری کا انتظار ہے۔ منظوری کے بعد ادارہ جاتی رپورٹ جمع کرنا ممکن ہو جائے گا۔" : "Awaiting manual administrator approval. Institutional report submission unlocks after approval."}</p>
              </div>
            )}
            <h3 className="font-bold mt-4 flex items-center gap-2 text-[#102A43]"><IconUsers className="w-5 h-5 text-[#0F9D8A]" /> {ur ? "عملے کے ارکان" : "Staff members"}</h3>
            {o.members.length === 0
              ? <p className="text-[#64748B] text-sm mt-1.5">{ur ? "ابھی عملے کا کوئی رکن نہیں۔" : "No staff members yet."}</p>
              : (
                <div className="grid gap-2 mt-2.5">
                  {o.members.map((m) => (
                    <div key={m.user_id} className="flex flex-wrap items-center gap-3 bg-[#F7F9FC] border border-slate-100 rounded-[12px] px-3.5 py-2.5 text-sm">
                      <span className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 text-white" style={{ background: m.user_id === user?.id ? TEAL : MUTED }}><IconUsers className="w-4 h-4" /></span>
                      <span className="font-mono text-xs break-all text-[#1F2937]" dir="ltr">{m.user_id}</span>
                      {m.user_id === user?.id && <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#E6F5F2", color: TEAL }}>{ur ? "آپ" : "You"}</span>}
                      <span className="capitalize text-[#64748B]">· {m.member_role}</span>
                      {m.user_id !== user?.id && (
                        <button className="font-semibold hover:underline ms-auto text-[#DC2626]"
                          onClick={() => ask(ur ? "رکن ہٹائیں؟" : "Remove member?", ur ? "یہ عملہ رکن تنظیم تک رسائی کھو دے گا۔" : "This staff member will lose access to the organization.", () => removeMember(o.id, m.user_id))}>
                          {ur ? "ہٹائیں" : "Remove"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            <div className="flex gap-2 mt-4 flex-wrap border-t border-slate-100 pt-4">
              <input className={inputCls + " max-w-md"} placeholder={ur ? "عملے کی صارف شناخت (UUID)" : "Staff user ID (UUID)"} value={memberId} onChange={(e) => setMemberId(e.target.value)} dir="ltr" />
              <button className={btnCls} onClick={() => addMember(o.id)}>{ur ? "عملہ شامل کریں" : "Add staff"}</button>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4 text-sm">
              <Link className="font-semibold hover:underline inline-flex items-center gap-1 text-[#2563EB]" to="/matches">{ur ? "ممکنہ ملاپ" : "Possible matches"} <IconArrow className="w-3.5 h-3.5 rtl:rotate-180" /></Link>
              <Link className="font-semibold hover:underline inline-flex items-center gap-1 text-[#2563EB]" to="/notifications">{ur ? "اطلاعات" : "Notifications"} <IconArrow className="w-3.5 h-3.5 rtl:rotate-180" /></Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
