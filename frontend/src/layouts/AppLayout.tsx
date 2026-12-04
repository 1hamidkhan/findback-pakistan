import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, Building2, ChevronDown, ClipboardCheck, FolderOpen, Globe, Heart, HeartHandshake,
  LayoutDashboard, Link2, LogOut, Mail, MapPin, Menu, PanelLeftClose, PanelLeftOpen, Phone,
  Plus, ScrollText, Settings, ShieldCheck, User, UserSearch, Users, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { get } from "../services/api";
import { LogoMark } from "../components/icons";

const APP_PREFIXES = ["/dashboard", "/report-missing", "/report-found", "/matches", "/notifications", "/profile", "/verification", "/organization", "/admin"];

interface NavItem { to: string; label: string; icon: LucideIcon; badge?: number; active: boolean }

function CountBadge({ count, dot = false }: { count: number; dot?: boolean }) {
  if (count <= 0) return null;
  if (dot) return <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-[#DC2626] ring-2 ring-[#102A43]" aria-label={`${count}`} />;
  return (
    <span className="ms-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#DC2626] text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="leading-none">
      <span className={`block font-extrabold text-[17px] tracking-tight ${dark ? "text-white" : "text-[#102A43]"}`}>FindBack</span>
      <span className={`block text-[10px] font-bold tracking-[0.28em] mt-0.5 ${dark ? "text-teal-300" : "text-[#0F9D8A]"}`}>PAKISTAN</span>
    </span>
  );
}

function LangPill({ dark = false }: { dark?: boolean }) {
  const { lang, toggle } = useLanguage();
  return (
    <button
      onClick={toggle}
      aria-label={lang === "ur" ? "Switch to English" : "اردو میں بدلیں"}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition ${
        dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-slate-100 text-[#102A43] hover:bg-slate-200 border border-slate-200"
      }`}
    >
      <Globe className="w-4 h-4" />
      <span>{lang === "ur" ? "اردو" : "EN"}</span>
      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
    </button>
  );
}

function BellButton({ unread, dark = false }: { unread: number; dark?: boolean }) {
  const { t } = useLanguage();
  return (
    <Link
      to="/notifications"
      aria-label={`${t("notifications")}${unread > 0 ? `, ${unread} ${t("unread")}` : ""}`}
      className={`relative w-10 h-10 rounded-full flex items-center justify-center transition ${
        dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-slate-100 text-[#102A43] hover:bg-slate-200 border border-slate-200"
      }`}
    >
      <Bell className="w-5 h-5" />
      {unread > 0 && (
        <span className="absolute -top-1 -end-1 min-w-[20px] h-5 px-1 rounded-full bg-[#DC2626] text-white text-[11px] font-extrabold flex items-center justify-center ring-2 ring-white tabular-nums">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}

function roleLabel(role: string, ur: boolean): string {
  switch (role) {
    case "admin_verifier": return ur ? "ایڈمنسٹریٹر" : "Administrator";
    case "organization": return ur ? "تنظیم" : "Organization";
    case "family_guardian": return ur ? "خاندان / سرپرست" : "Family / Guardian";
    case "citizen_finder": return ur ? "شہری / تلاش کنندہ" : "Citizen / Finder";
    default: return role;
  }
}

function pageTitle(pathname: string, ur: boolean): string {
  if (pathname.startsWith("/admin/review")) return ur ? "ملاپ جائزے" : "Match Reviews";
  if (pathname.startsWith("/admin/verifications")) return ur ? "رابطہ تصدیق" : "Contact Verification";
  if (pathname.startsWith("/admin/organizations")) return ur ? "تنظیمیں" : "Organizations";
  if (pathname.startsWith("/admin")) return ur ? "ایڈمن ڈیش بورڈ" : "Admin Dashboard";
  if (pathname.startsWith("/report-missing")) return ur ? "گمشدگی کی رپورٹ" : "Report Missing";
  if (pathname.startsWith("/report-found")) return ur ? "ملنے کی رپورٹ" : "Report Found";
  if (pathname.startsWith("/matches")) return ur ? "ممکنہ ملاپ" : "Possible Matches";
  if (pathname.startsWith("/notifications")) return ur ? "اطلاعات" : "Notifications";
  if (pathname.startsWith("/verification")) return ur ? "رابطہ تصدیق" : "Contact Verification";
  if (pathname.startsWith("/organization")) return ur ? "تنظیم ڈیش بورڈ" : "Organization Dashboard";
  if (pathname.startsWith("/profile")) return ur ? "پروفائل ترتیبات" : "Profile Settings";
  return ur ? "ڈیش بورڈ" : "Dashboard";
}

function Footer() {
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const linkCls = "text-slate-300 hover:text-teal-300 w-fit transition";
  return (
    <footer className="mt-auto bg-[#102A43] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 py-12 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark className="w-10 h-10 rounded-xl ring-1 ring-white/20" />
            <Wordmark dark />
          </div>
          <p className="text-sm mt-4 leading-relaxed text-slate-300">
            {ur ? "انسانیت کے ساتھ ٹیکنالوجی۔ رابطے سے امید۔" : "Technology with Humanity. Hope Through Connection."}
          </p>
          <p className="text-xs mt-3 leading-relaxed text-slate-400">
            {ur
              ? "پائلٹ پلیٹ فارم — اصل استعمال سے پہلے قانونی و رازداری جائزہ اور ادارہ جاتی شراکت ضروری ہے۔"
              : "Pilot platform — real-world deployment requires legal/privacy review and institutional partnerships first."}
          </p>
        </div>
        <nav className="grid gap-2 text-sm content-start" aria-label="Quick links">
          <p className="font-bold text-white mb-1">{ur ? "فوری روابط" : "Quick Links"}</p>
          <Link className={linkCls} to="/">{t("home")}</Link>
          <Link className={linkCls} to="/about">{ur ? "ہمارے بارے میں" : "About Us"}</Link>
          <Link className={linkCls} to="/how-it-works">{t("howItWorks")}</Link>
          <Link className={linkCls} to="/#contact">{ur ? "رابطہ" : "Contact"}</Link>
        </nav>
        <nav className="grid gap-2 text-sm content-start" aria-label="Support">
          <p className="font-bold text-white mb-1">{ur ? "مدد" : "Support"}</p>
          <Link className={linkCls} to="/how-it-works">{ur ? "مدد مرکز" : "Help Center"}</Link>
          <Link className={linkCls} to="/privacy">{t("privacy")}</Link>
          <Link className={linkCls} to="/terms">{t("terms")}</Link>
          <Link className={linkCls} to="/search-missing">{t("searchMissing")}</Link>
        </nav>
        <div className="grid gap-2.5 text-sm content-start">
          <p className="font-bold text-white mb-1">{ur ? "رابطہ کریں" : "Contact Us"}</p>
          <span className="inline-flex items-center gap-2"><Mail className="w-4 h-4 text-teal-300 shrink-0" /> <span dir="ltr">info@findback.pk</span></span>
          <span className="inline-flex items-center gap-2"><Phone className="w-4 h-4 text-teal-300 shrink-0" /> <span dir="ltr">+92-300-1234567</span></span>
          <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-teal-300 shrink-0" /> {ur ? "پاکستان" : "Pakistan"}</span>
          <p className="text-xs text-slate-400">{ur ? "پائلٹ رابطہ — یہ نمبرز آزمائشی ہیں۔" : "Pilot contact details for the demonstration deployment."}</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>{ur ? "© 2026 فائنڈ بیک پاکستان۔ جملہ حقوق محفوظ ہیں۔" : "© 2026 FindBack Pakistan. All rights reserved."}</p>
          <p className="inline-flex items-center gap-1.5">
            {ur ? "پاکستان کے لیے" : "Made with"} <Heart className="w-4 h-4 fill-rose-400 text-rose-400" aria-hidden="true" /> {ur ? "محبت سے بنایا گیا" : "for Pakistan"}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { t, lang } = useLanguage();
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const ur = lang === "ur";
  const [unread, setUnread] = useState(0);
  const [matchCount, setMatchCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reportSheet, setReportSheet] = useState(false);
  const [collapsed, setCollapsed] = useState(() => typeof window !== "undefined" && window.innerWidth < 1024);
  const [scrolled, setScrolled] = useState(false);

  const isAppRoute = APP_PREFIXES.some((p) => location.pathname === p || location.pathname.startsWith(p + "/"));
  const showShell = !!user && isAppRoute;
  const isAdmin = user?.role === "admin_verifier";
  const hasOrg = user?.role === "organization" || (user?.organizations?.length ?? 0) > 0;

  useEffect(() => {
    if (!user) { setUnread(0); setMatchCount(0); return; }
    get<{ unread_count: number }>("/api/notifications/unread-count").then((r) => setUnread(r.unread_count)).catch(() => setUnread(0));
    get<{ count: number }>("/api/matching/results", { page_size: 1 }).then((r) => setMatchCount(r.count ?? 0)).catch(() => setMatchCount(0));
  }, [user, location.pathname]);

  useEffect(() => { setMenuOpen(false); setDrawerOpen(false); setReportSheet(false); }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen || reportSheet ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen, reportSheet]);

  const doLogout = async () => { await logout(); navigate("/"); };
  const initials = (user?.full_name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const { pathname, hash } = location;

  const skipLink = (
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:text-[#102A43] focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lift">
      {ur ? "مواد پر جائیں" : "Skip to content"}
    </a>
  );

  /* ---------------- App shell (sidebar) ---------------- */
  const regularItems: NavItem[] = [
    { to: "/dashboard", label: t("dashboard"), icon: LayoutDashboard, active: pathname === "/dashboard" && hash !== "#my-reports" },
    { to: "/dashboard#my-reports", label: ur ? "میری رپورٹس" : "My Reports", icon: FolderOpen, active: pathname === "/dashboard" && hash === "#my-reports" },
    { to: "/report-missing", label: t("reportMissing"), icon: UserSearch, active: pathname === "/report-missing" },
    { to: "/report-found", label: t("reportFound"), icon: HeartHandshake, active: pathname === "/report-found" },
    { to: "/matches", label: t("matches"), icon: Link2, badge: matchCount, active: pathname.startsWith("/matches") },
    { to: "/notifications", label: t("notifications"), icon: Bell, badge: unread, active: pathname === "/notifications" },
    { to: "/verification", label: t("verification"), icon: ShieldCheck, active: pathname === "/verification" },
    ...(hasOrg ? [{ to: "/organization", label: ur ? "تنظیم ڈیش بورڈ" : "Organization Dashboard", icon: Building2, active: pathname === "/organization" } as NavItem] : []),
    { to: "/profile", label: ur ? "پروفائل ترتیبات" : "Profile Settings", icon: Settings, active: pathname === "/profile" },
  ];

  const adminItems: NavItem[] = [
    { to: "/admin", label: t("dashboard"), icon: LayoutDashboard, active: pathname === "/admin" && hash !== "#audit" },
    { to: "/admin/organizations#users", label: ur ? "صارفین" : "Users", icon: Users, active: pathname === "/admin/organizations" && hash === "#users" },
    { to: "/admin/organizations", label: ur ? "تنظیمیں" : "Organizations", icon: Building2, active: pathname === "/admin/organizations" && hash !== "#users" },
    { to: "/search-missing", label: ur ? "گمشدگی رپورٹس" : "Missing Reports", icon: UserSearch, active: pathname === "/search-missing" },
    { to: "/search-found", label: ur ? "ملنے کی رپورٹس" : "Found Reports", icon: HeartHandshake, active: pathname === "/search-found" },
    { to: "/matches", label: t("matches"), icon: Link2, badge: matchCount, active: pathname.startsWith("/matches") },
    { to: "/admin/review", label: ur ? "ملاپ جائزے" : "Match Reviews", icon: ClipboardCheck, active: pathname === "/admin/review" },
    { to: "/admin/verifications", label: t("verification"), icon: ShieldCheck, active: pathname === "/admin/verifications" },
    { to: "/notifications", label: t("notifications"), icon: Bell, badge: unread, active: pathname === "/notifications" },
    { to: "/admin#audit", label: ur ? "آڈٹ لاگز" : "Audit Logs", icon: ScrollText, active: pathname === "/admin" && hash === "#audit" },
    ...(hasOrg ? [{ to: "/organization", label: ur ? "تنظیم ڈیش بورڈ" : "Organization Dashboard", icon: Building2, active: pathname === "/organization" } as NavItem] : []),
  ];

  const adminAccountItems: NavItem[] = [
    { to: "/dashboard", label: ur ? "میرا ڈیش بورڈ" : "My Dashboard", icon: LayoutDashboard, active: pathname === "/dashboard" },
    { to: "/profile", label: t("profile"), icon: User, active: pathname === "/profile" },
  ];

  const renderSidebarLink = (item: NavItem, rail: boolean) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.to + item.label}
        to={item.to}
        title={rail ? item.label : undefined}
        aria-current={item.active ? "page" : undefined}
        className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          rail ? "justify-center px-0" : ""
        } ${item.active ? "bg-[#0F9D8A] text-white shadow-card" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
      >
        <Icon className="w-5 h-5 shrink-0" />
        {!rail && <span className="truncate">{item.label}</span>}
        {!rail && item.badge !== undefined && <CountBadge count={item.badge} />}
        {rail && item.badge !== undefined && <CountBadge count={item.badge} dot />}
      </Link>
    );
  };

  const sidebarBody = (rail: boolean) => (
    <>
      <nav className="flex-1 overflow-y-auto px-3 py-4 grid gap-1 content-start" aria-label={ur ? "ایپ نیویگیشن" : "App navigation"}>
        {(isAdmin ? adminItems : regularItems).map((item) => renderSidebarLink(item, rail))}
        {isAdmin && (
          <>
            {!rail && <p className="px-3 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{ur ? "میرا اکاؤنٹ" : "My Account"}</p>}
            {rail && <div className="my-2 border-t border-white/10" aria-hidden="true" />}
            {adminAccountItems.map((item) => renderSidebarLink(item, rail))}
          </>
        )}
      </nav>
      <div className="p-3 grid gap-3 border-t border-white/10">
        {!rail && (
          <div className="relative overflow-hidden rounded-2xl bg-[#0F9D8A] p-4 text-white">
            <span className="absolute start-0 top-0 bottom-0 w-1.5 bg-white/80" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/85">
              <span className="inline-flex overflow-hidden rounded-[3px] ring-1 ring-white/50" aria-hidden="true">
                <span className="w-1.5 h-3 bg-white" /><span className="w-4 h-3 bg-[#01411C]" />
              </span>
              {ur ? "پاکستان" : "Pakistan"}
            </span>
            <p className="font-bold mt-1.5 leading-snug">{ur ? "محفوظ پاکستان کے لیے مل کر" : "Together for a Safer Pakistan"}</p>
            <p className="text-xs text-white/85 mt-1 leading-relaxed">{ur ? "انسانیت کے ساتھ ٹیکنالوجی۔ رابطے سے امید۔" : "Technology with Humanity. Hope Through Connection."}</p>
          </div>
        )}
        {user && (
          <div className={`flex items-center gap-2.5 ${rail ? "justify-center" : "px-1"}`}>
            <span className="w-9 h-9 rounded-xl bg-teal-400 text-[#102A43] text-xs font-extrabold flex items-center justify-center shrink-0" aria-hidden="true">{initials}</span>
            {!rail && (
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white truncate">{user.full_name}</span>
                <span className="block text-xs text-slate-400 truncate">{roleLabel(user.role, ur)}</span>
              </span>
            )}
          </div>
        )}
        <button
          onClick={doLogout}
          title={rail ? t("logout") : undefined}
          className={`flex items-center gap-2.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2.5 text-sm font-semibold text-white transition ${rail ? "justify-center px-0" : ""}`}
        >
          <LogOut className="w-5 h-5 shrink-0 rtl:rotate-180" />
          {!rail && t("logout")}
        </button>
      </div>
    </>
  );

  if (showShell) {
    const bottomItems = [
      { to: isAdmin ? "/admin" : "/dashboard", label: t("dashboard"), icon: LayoutDashboard, active: pathname === "/dashboard" || pathname === "/admin" },
      { to: "/matches", label: t("matches"), icon: Link2, badge: matchCount, active: pathname.startsWith("/matches") },
      { to: "/notifications", label: t("notifications"), icon: Bell, badge: unread, active: pathname === "/notifications" },
      { to: "/profile", label: t("profile"), icon: User, active: pathname === "/profile" },
    ];
    return (
      <div className="min-h-screen flex bg-[#F7F9FC]">
        {skipLink}
        {/* Sidebar: tablet + desktop */}
        <aside className={`hidden md:flex flex-col sticky top-0 h-screen shrink-0 bg-[#102A43] text-white transition-all duration-200 ${collapsed ? "w-[76px]" : "w-[260px]"}`}>
          <div className={`flex items-center gap-3 h-16 px-4 border-b border-white/10 ${collapsed ? "justify-center px-2" : ""}`}>
            <Link to="/" className="flex items-center gap-3 min-w-0" aria-label="FindBack Pakistan">
              <LogoMark className="w-10 h-10 rounded-xl ring-1 ring-white/25 shrink-0" />
              {!collapsed && <Wordmark dark />}
            </Link>
          </div>
          {sidebarBody(collapsed)}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <button className="absolute inset-0 bg-[#071d33]/60 backdrop-blur-[2px]" aria-label={ur ? "مینیو بند کریں" : "Close menu"} onClick={() => setDrawerOpen(false)} />
            <aside className="absolute top-0 bottom-0 start-0 w-[284px] max-w-[85vw] bg-[#102A43] text-white flex flex-col shadow-lift animate-fadeUp">
              <div className="flex items-center gap-3 h-16 px-4 border-b border-white/10">
                <LogoMark className="w-10 h-10 rounded-xl ring-1 ring-white/25" />
                <Wordmark dark />
                <button className="ms-auto w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center" onClick={() => setDrawerOpen(false)} aria-label={ur ? "بند کریں" : "Close"}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              {sidebarBody(false)}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
            <div className="flex items-center gap-2 px-4 h-16 max-w-7xl mx-auto w-full">
              <button className="md:hidden w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[#102A43]" onClick={() => setDrawerOpen(true)} aria-label={ur ? "مینیو کھولیں" : "Open menu"} aria-expanded={drawerOpen}>
                <Menu className="w-5 h-5" />
              </button>
              <button
                className="hidden md:inline-flex w-10 h-10 rounded-full bg-slate-100 border border-slate-200 items-center justify-center text-[#102A43] hover:bg-slate-200 transition"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? (ur ? "سائیڈ بار پھیلائیں" : "Expand sidebar") : (ur ? "سائیڈ بار سمیٹیں" : "Collapse sidebar")}
                aria-expanded={!collapsed}
              >
                {collapsed ? <PanelLeftOpen className="w-5 h-5 rtl:rotate-180" /> : <PanelLeftClose className="w-5 h-5 rtl:rotate-180" />}
              </button>
              <p className="font-extrabold text-[#102A43] tracking-tight truncate">{pageTitle(pathname, ur)}</p>
              <div className="ms-auto flex items-center gap-2">
                <LangPill />
                <BellButton unread={unread} />
                {user && (
                  <Link to="/profile" className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 ps-1.5 pe-3 py-1.5 rounded-full hover:bg-slate-200 transition">
                    <span className="w-7 h-7 rounded-full bg-[#0F9D8A] text-white text-[11px] font-extrabold flex items-center justify-center">{initials}</span>
                    <span className="text-sm font-semibold text-[#102A43] max-w-[130px] truncate">{user.full_name}</span>
                  </Link>
                )}
                <button onClick={doLogout} className="hidden sm:inline-flex items-center gap-1.5 bg-[#102A43] text-white px-3.5 py-2 rounded-full text-sm font-semibold hover:bg-[#1d5487] transition">
                  <LogOut className="w-4 h-4 rtl:rotate-180" /> {t("logout")}
                </button>
              </div>
            </div>
          </header>

          <main id="main" className="max-w-7xl mx-auto px-4 py-6 md:py-8 w-full flex-1 pb-28 md:pb-8">{children}</main>

          <div className="hidden md:block border-t border-slate-200 bg-white">
            <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <p>{ur ? "© 2026 فائنڈ بیک پاکستان۔ جملہ حقوق محفوظ ہیں۔" : "© 2026 FindBack Pakistan. All rights reserved."}</p>
              <p>{ur ? "انسانیت کے ساتھ ٹیکنالوجی۔ رابطے سے امید۔" : "Technology with Humanity. Hope Through Connection."}</p>
            </div>
          </div>
        </div>

        {/* Mobile bottom navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(16,42,67,.08)]" aria-label={ur ? "نیچے نیویگیشن" : "Bottom navigation"}>
          <div className="grid grid-cols-5 items-end px-1 pb-[env(safe-area-inset-bottom)]">
            {bottomItems.slice(0, 2).map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} aria-current={item.active ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${item.active ? "text-[#0F9D8A]" : "text-slate-500"}`}>
                  <span className="relative"><Icon className="w-6 h-6" />{item.badge !== undefined && item.badge > 0 && <span className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold flex items-center justify-center">{item.badge > 99 ? "99+" : item.badge}</span>}</span>
                  <span className="truncate max-w-full">{item.label}</span>
                </Link>
              );
            })}
            <button onClick={() => setReportSheet(true)} aria-label={ur ? "رپورٹ کریں" : "Report"} className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold text-slate-500">
              <span className="w-12 h-12 -mt-5 rounded-full bg-[#0F9D8A] text-white flex items-center justify-center shadow-lift ring-4 ring-white"><Plus className="w-6 h-6" /></span>
              <span>{ur ? "رپورٹ" : "Report"}</span>
            </button>
            {bottomItems.slice(2).map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} aria-current={item.active ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${item.active ? "text-[#0F9D8A]" : "text-slate-500"}`}>
                  <span className="relative"><Icon className="w-6 h-6" />{item.badge !== undefined && item.badge > 0 && <span className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold flex items-center justify-center">{item.badge > 99 ? "99+" : item.badge}</span>}</span>
                  <span className="truncate max-w-full">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Mobile report sheet */}
        {reportSheet && (
          <div className="fixed inset-0 z-50 md:hidden">
            <button className="absolute inset-0 bg-[#071d33]/60 backdrop-blur-[2px]" aria-label={ur ? "بند کریں" : "Close"} onClick={() => setReportSheet(false)} />
            <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-3xl p-5 pb-8 animate-fadeUp shadow-lift" role="dialog" aria-modal="true" aria-label={ur ? "رپورٹ کریں" : "Create a report"}>
              <span className="block w-10 h-1 rounded-full bg-slate-300 mx-auto mb-4" aria-hidden="true" />
              <p className="font-extrabold text-[#102A43] text-lg">{ur ? "رپورٹ بنائیں" : "Create a report"}</p>
              <div className="grid gap-3 mt-4">
                <Link to="/report-missing" className="flex items-center gap-3 rounded-2xl bg-[#102A43] text-white p-4 font-semibold">
                  <UserSearch className="w-6 h-6 text-teal-300" /> {ur ? "گمشدہ شخص کی رپورٹ کریں" : "Report a Missing Person"}
                </Link>
                <Link to="/report-found" className="flex items-center gap-3 rounded-2xl bg-[#0F9D8A] text-white p-4 font-semibold">
                  <HeartHandshake className="w-6 h-6" /> {ur ? "ملے ہوئے شخص کی رپورٹ کریں" : "Report a Found Person"}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- Public layout ---------------- */
  const publicLinkCls = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition ${isActive ? "bg-[#eaf7f3] text-[#0b6557]" : "text-slate-600 hover:text-[#102A43] hover:bg-slate-100"}`;

  const publicLinks = (
    <>
      <NavLink end className={publicLinkCls} to="/">{t("home")}</NavLink>
      <NavLink className={publicLinkCls} to="/about">{ur ? "ہمارے بارے میں" : "About Us"}</NavLink>
      <NavLink className={publicLinkCls} to="/how-it-works">{t("howItWorks")}</NavLink>
      <NavLink className={publicLinkCls} to="/search-missing">{ur ? "گمشدہ افراد" : "Missing Persons"}</NavLink>
      <NavLink className={publicLinkCls} to="/search-found">{ur ? "ملے ہوئے افراد" : "Found Persons"}</NavLink>
      <Link className="px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap text-slate-600 hover:text-[#102A43] hover:bg-slate-100 transition" to="/#contact">{ur ? "رابطہ" : "Contact"}</Link>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      {skipLink}
      <header className={`sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 transition-shadow ${scrolled ? "shadow-card" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 h-[72px] flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3 shrink-0" aria-label="FindBack Pakistan">
            <LogoMark className="w-11 h-11 rounded-xl ring-1 ring-slate-200" />
            <Wordmark />
          </Link>
          <nav className="hidden lg:flex items-center gap-0.5 mx-auto" aria-label={ur ? "مرکزی نیویگیشن" : "Main navigation"}>{publicLinks}</nav>
          <div className="ms-auto lg:ms-0 flex items-center gap-2">
            <LangPill />
            {loading ? (
              <span className="w-24 h-10 rounded-full bg-slate-100 animate-pulse" aria-hidden="true" />
            ) : user ? (
              <>
                <BellButton unread={unread} />
                <Link to="/profile" className="hidden md:flex items-center gap-2 bg-slate-100 border border-slate-200 ps-1.5 pe-3 py-1.5 rounded-full hover:bg-slate-200 transition">
                  <span className="w-7 h-7 rounded-full bg-[#0F9D8A] text-white text-[11px] font-extrabold flex items-center justify-center">{initials}</span>
                  <span className="text-sm font-semibold text-[#102A43] max-w-[130px] truncate">{user.full_name}</span>
                </Link>
                <Link to={isAdmin ? "/admin" : "/dashboard"} className="hidden sm:inline-flex items-center gap-1.5 bg-[#102A43] text-white px-4 py-2.5 rounded-full text-sm font-bold hover:bg-[#1d5487] transition shadow-card">
                  <LayoutDashboard className="w-4 h-4" /> {t("dashboard")}
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex items-center px-4 py-2.5 rounded-full text-sm font-bold text-[#102A43] border border-slate-300 bg-white hover:border-[#102A43] transition">{t("login")}</Link>
                <Link to="/register" className="inline-flex items-center px-4 py-2.5 rounded-full text-sm font-bold text-white bg-[#0F9D8A] hover:bg-[#0b6557] transition shadow-card">{t("register")}</Link>
              </>
            )}
            <button className="lg:hidden w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[#102A43]" onClick={() => setMenuOpen((v) => !v)} aria-label={ur ? "مینیو" : "Menu"} aria-expanded={menuOpen}>
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="lg:hidden border-t border-slate-200 px-4 py-3 grid gap-1 animate-fadeUp bg-white" aria-label={ur ? "مرکزی نیویگیشن" : "Main navigation"}>
            {publicLinks}
            <div className="border-t border-slate-200 mt-2 pt-3 grid gap-2">
              {user ? (
                <>
                  <Link to={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5 rounded-xl bg-[#102A43] text-white px-4 py-3 font-semibold"><LayoutDashboard className="w-5 h-5" /> {t("dashboard")}</Link>
                  <Link to="/notifications" className="flex items-center gap-2.5 rounded-xl bg-slate-100 text-[#102A43] px-4 py-3 font-semibold"><Bell className="w-5 h-5" /> {t("notifications")}{unread > 0 ? ` (${unread})` : ""}</Link>
                  <Link to="/profile" className="flex items-center gap-2.5 rounded-xl bg-slate-100 text-[#102A43] px-4 py-3 font-semibold"><User className="w-5 h-5" /> {t("profile")}</Link>
                  <button onClick={doLogout} className="flex items-center gap-2.5 rounded-xl bg-slate-100 text-[#102A43] px-4 py-3 font-semibold"><LogOut className="w-5 h-5 rtl:rotate-180" /> {t("logout")}</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="flex items-center justify-center rounded-xl border border-slate-300 text-[#102A43] px-4 py-3 font-bold">{t("login")}</Link>
                  <Link to="/register" className="flex items-center justify-center rounded-xl bg-[#0F9D8A] text-white px-4 py-3 font-bold">{t("register")}</Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="max-w-7xl mx-auto px-4 py-6 md:py-8 w-full flex-1">{children}</main>

      <Footer />
    </div>
  );
}
