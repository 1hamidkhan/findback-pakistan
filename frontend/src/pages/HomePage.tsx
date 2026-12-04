import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import {
  ArrowRight, BadgeCheck, Building2, ChevronDown, EyeOff, FileText, GitCompareArrows,
  HeartHandshake, Lock, Mail, MapPin, Phone, PhoneCall, Scale, Search, ShieldCheck, Siren, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { get, errorText } from "../services/api";
import { useLanguage } from "../contexts/LanguageContext";
import { ErrorBox, EmptyState } from "../components/ui";
import heroImg from "../assets/hero-family.jpg";
import communityImg from "../assets/community-support.jpg";
import hopeImg from "../assets/hope-family.jpg";

interface Stats { total_missing_reports: number; total_found_reports: number; active_missing_cases: number; active_found_cases: number; verified_matches: number;
  charts: { missing_by_province: {province:string;count:number}[]; found_by_province: {province:string;count:number}[] } }

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0F9D8A]">{eyebrow}</p>
      <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#102A43] mt-2">{title}</h2>
      {sub && <p className="text-slate-600 mt-2 leading-relaxed">{sub}</p>}
    </div>
  );
}

export default function HomePage() {
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const location = useLocation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => { get<Stats>("/api/public/statistics").then(setStats).catch((e) => setError(errorText(e))); }, []);

  useEffect(() => {
    if (location.hash === "#contact") {
      const el = document.getElementById("contact");
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  }, [location.hash]);

  const provinces = Array.from(new Set([
    ...(stats?.charts.missing_by_province || []).map((m) => m.province),
    ...(stats?.charts.found_by_province || []).map((f) => f.province),
  ]));
  const chartData = provinces.map((province) => ({
    province,
    missing: stats?.charts.missing_by_province.find((m) => m.province === province)?.count || 0,
    found: stats?.charts.found_by_province.find((f) => f.province === province)?.count || 0,
  }));

  const statCards: { label: string; value: number | undefined; icon: LucideIcon; chip: string }[] = [
    { label: t("totalMissing"), value: stats?.total_missing_reports, icon: Search, chip: "bg-[#102A43] text-white" },
    { label: t("totalFound"), value: stats?.total_found_reports, icon: HeartHandshake, chip: "bg-[#0F9D8A] text-white" },
    { label: t("activeCases"), value: stats ? stats.active_missing_cases + stats.active_found_cases : undefined, icon: FileText, chip: "bg-[#2563EB] text-white" },
    { label: t("verifiedMatches"), value: stats?.verified_matches, icon: BadgeCheck, chip: "bg-[#16A34A] text-white" },
  ];

  const steps: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: FileText, title: ur ? "رپورٹ کریں" : "Report", body: ur ? "خاندان گمشدگی کی اور شہری، ہسپتال یا پولیس ملنے کی رپورٹ جمع کراتے ہیں — نام معلوم نہ ہو تب بھی۔" : "Families report missing persons; citizens, hospitals and police report found persons — even with unknown names." },
    { icon: GitCompareArrows, title: ur ? "ملاپ" : "Match", body: ur ? "نظام اردو اور انگریزی میں نام، والد کا نام، مقام، عمر، جنس، تاریخ اور تفصیل کا موازنہ کر کے اسکور دیتا ہے۔" : "The engine compares name, father name, location, age, gender, date and description in Urdu and English, then ranks candidates." },
    { icon: Scale, title: ur ? "جائزہ" : "Review", body: ur ? "اسکور صرف شواہد ہیں۔ شناخت کی تصدیق صرف مجاز انسانی جائزہ کار کرتا ہے۔" : "Scores are evidence only. An authorized human reviewer checks explanations and conflicts before any confirmation." },
    { icon: HeartHandshake, title: ur ? "ملاقات" : "Reunite", body: ur ? "تصدیق کے بعد خاندان سے سرکاری ذرائع سے رابطہ کیا جاتا ہے تاکہ عزیز گھر واپس آ سکے۔" : "After verification, families are contacted through official channels so loved ones can come home." },
  ];

  const weights: { label: string; weight: number }[] = [
    { label: ur ? "والد کا نام" : "Father name", weight: 25 },
    { label: ur ? "مقام" : "Location", weight: 25 },
    { label: ur ? "نام" : "Name", weight: 20 },
    { label: ur ? "عمر" : "Age", weight: 10 },
    { label: ur ? "تاریخ" : "Date", weight: 10 },
    { label: ur ? "جنس" : "Gender", weight: 5 },
    { label: ur ? "تفصیل" : "Description", weight: 5 },
  ];

  const faqs: { q: string; a: string }[] = [
    { q: ur ? "کیا یہ سروس مفت ہے؟" : "Is FindBack Pakistan free?", a: ur ? "جی ہاں۔ رپورٹ جمع کرانا اور ممکنہ ملاپ دیکھنا مکمل طور پر مفت ہے۔" : "Yes. Submitting reports and viewing possible matches is completely free." },
    { q: ur ? "اگر ملے ہوئے شخص کا نام معلوم نہ ہو تو؟" : "What if the found person's name is unknown?", a: ur ? "آپ پھر بھی رپورٹ کر سکتے ہیں۔ نامعلوم معلومات قبول کی جاتی ہیں اور ملاپ باقی تفصیلات — عمر، مقام، لباس اور نشانیاں — سے ہوتا ہے۔" : "You can still report them. Unknown information is accepted, and matching uses the remaining details — age, location, clothing and identifying marks." },
    { q: ur ? "ملاپ کی تصدیق کون کرتا ہے؟" : "Who confirms a match?", a: ur ? "صرف ایک مجاز انسانی جائزہ کار۔ نظام ممکنہ ملاپ کی درجہ بندی کرتا ہے، لیکن شناخت کبھی خودکار طور پر تصدیق نہیں ہوتی۔" : "Only an authorized human reviewer. The system ranks possible matches, but identity is never confirmed automatically." },
    { q: ur ? "کیا فون نمبر عوامی ہوتے ہیں؟" : "Are phone numbers public?", a: ur ? "نہیں۔ رابطہ نمبرز اور درست مقامات کبھی عوامی تلاش میں نظر نہیں آتے اور ایڈمنسٹریٹر دستی طور پر تصدیق کرتے ہیں — کوئی OTP نہیں۔" : "No. Contact numbers and exact care locations never appear in public search, and administrators verify numbers manually — there is no OTP." },
    { q: ur ? "کیا میں اردو میں رپورٹ کر سکتا ہوں؟" : "Can I report in Urdu?", a: ur ? "جی ہاں۔ نام اور تفصیلات اردو یا انگریزی میں لکھیں؛ نظام دونوں کو معمول پر لاتا ہے، مثلاً احمد خان اور Ahmad Khan ایک ہی سمجھے جاتے ہیں۔" : "Yes. Write names and descriptions in Urdu or English; the system normalizes both, so احمد خان and Ahmad Khan are treated as the same name." },
    { q: ur ? "کیا تصاویر ملاپ کے لیے استعمال ہوتی ہیں؟" : "Are photos used for matching?", a: ur ? "نہیں۔ ملاپ صرف ذاتی معلومات اور تفصیل سے ہوتا ہے۔ چہرہ شناخت کبھی استعمال نہیں ہوتی؛ تصاویر صرف مجاز صارفین دیکھ سکتے ہیں۔" : "No. Matching uses personal data and descriptions only. Facial recognition is never used; photographs are visible only to authorized users." },
  ];

  return (
    <div className="animate-fadeUp">
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden rounded-[28px] bg-white border border-slate-200/80 shadow-card">
        <span className="absolute -top-24 -end-24 w-72 h-72 rounded-full bg-[#eaf7f3]" aria-hidden="true" />
        <span className="absolute -bottom-32 -start-16 w-64 h-64 rounded-full bg-[#eef4fa]" aria-hidden="true" />
        <div className="relative grid lg:grid-cols-2 gap-8 items-center px-6 py-10 md:px-12 md:py-14">
          <div>
            <span className="inline-flex items-center gap-2 bg-[#eaf7f3] text-[#0b6557] ring-1 ring-[#a6dfcf] rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide">
              <ShieldCheck className="w-4 h-4" />
              {ur ? "انسانی تصدیق · رازداری اولین · چہرہ شناخت نہیں" : "Human-verified · Privacy-first · No facial recognition"}
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#102A43] mt-5 leading-[1.12]">
              {ur ? (<>ہر گمشدہ شخص کو <span className="text-[#0F9D8A]">ملنا</span> چاہیے۔</>) : (<>Every Missing Person Deserves to Be <span className="text-[#0F9D8A]">Found.</span></>)}
            </h1>
            <p className="mt-4 text-lg text-slate-600 leading-relaxed max-w-xl">
              {ur
                ? "ایک ذہین پلیٹ فارم جو محفوظ ڈیٹا ملاپ کے ذریعے گمشدگی کی رپورٹس کو ملے ہوئے افراد کی رپورٹس سے جوڑتا ہے۔"
                : "An intelligent platform designed to connect missing-person reports with found-person reports through secure data matching."}
            </p>
            <div className="flex gap-3 mt-7 flex-wrap">
              <Link to="/report-missing" className="inline-flex items-center gap-2 bg-[#102A43] text-white px-6 py-3.5 rounded-2xl font-bold shadow-lift hover:bg-[#1d5487] active:scale-[.98] transition">
                <Search className="w-5 h-5" /> {ur ? "گمشدہ شخص کی رپورٹ کریں" : "Report a Missing Person"}
              </Link>
              <Link to="/report-found" className="inline-flex items-center gap-2 bg-[#eaf7f3] text-[#0b6557] ring-1 ring-[#0F9D8A]/40 px-6 py-3.5 rounded-2xl font-bold hover:bg-[#d2efe6] active:scale-[.98] transition">
                <HeartHandshake className="w-5 h-5" /> {ur ? "ملے ہوئے شخص کی رپورٹ کریں" : "Report a Found Person"}
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 mt-7 text-sm font-semibold text-slate-600">
              <li className="inline-flex items-center gap-1.5"><ShieldCheck className="w-[18px] h-[18px] text-[#0F9D8A]" /> {ur ? "محفوظ اور نجی" : "Secure & private"}</li>
              <li className="inline-flex items-center gap-1.5"><Users className="w-[18px] h-[18px] text-[#0F9D8A]" /> {ur ? "انسانی تصدیق شدہ" : "Human-verified"}</li>
              <li className="inline-flex items-center gap-1.5"><Lock className="w-[18px] h-[18px] text-[#0F9D8A]" /> {ur ? "فون نمبر عوامی نہیں" : "No public phone numbers"}</li>
            </ul>
          </div>
          <div className="relative">
            <img src={heroImg} alt={ur ? "ایک خاندان اپنے عزیز سے دوبارہ مل رہا ہے" : "A family reunited with their loved one"} className="w-full h-[320px] md:h-[420px] object-cover rounded-3xl ring-1 ring-slate-200 shadow-lift" />
            <div className="absolute bottom-4 start-4 end-4 sm:end-auto bg-white/95 backdrop-blur rounded-2xl shadow-lift px-4 py-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#eaf7f3] text-[#0b6557] flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></span>
              <p className="text-sm font-semibold text-[#102A43] leading-snug">
                {ur ? "ہر ملاپ کی تصدیق انسانی جائزہ کار کرتا ہے" : "Every match is confirmed by a human reviewer"}
              </p>
            </div>
          </div>
        </div>
        <svg className="relative block w-full text-[#F7F9FC]" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0,32 C240,48 480,8 720,20 C960,32 1200,44 1440,24 L1440,48 L0,48 Z" />
        </svg>
      </section>

      <ErrorBox text={error} />

      {/* ---------- Live statistics ---------- */}
      <section aria-label={ur ? "براہ راست اعداد و شمار" : "Live statistics"} className="mt-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="fb-card p-5 hover:shadow-lift transition">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-600">{s.label}</p>
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.chip}`}><Icon className="w-5 h-5" /></span>
                </div>
                <p className="text-3xl font-extrabold tracking-tight text-[#102A43] mt-1 tabular-nums">{s.value === undefined ? "…" : s.value.toLocaleString()}</p>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-slate-500 mt-3">
          {ur ? "یہ اعداد براہ راست ڈیٹا بیس سے آتے ہیں اور اصل رپورٹس کے ساتھ تازہ ہوتے ہیں۔" : "Statistics update live from the database as real reports are submitted."}
        </p>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHead
            eyebrow={ur ? "طریقہ کار" : "How it works"}
            title={ur ? "فائنڈ بیک کیسے کام کرتا ہے" : "How FindBack Works"}
            sub={ur ? "رپورٹ سے انسانی تصدیق شدہ ملاقات تک — چار آسان مراحل۔" : "From report to human-verified reunion in four steps."}
          />
          <Link to="/how-it-works" className="inline-flex items-center gap-1.5 text-[#0b6557] font-bold hover:gap-2.5 transition-all">
            {ur ? "تفصیل دیکھیں" : "See the full process"} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="relative fb-card p-5 hover:shadow-lift transition">
                {i < steps.length - 1 && (
                  <span className="hidden lg:flex absolute top-1/2 -end-4 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-card items-center justify-center text-[#0F9D8A]" aria-hidden="true">
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </span>
                )}
                <span className="w-12 h-12 rounded-2xl bg-[#102A43] text-teal-300 flex items-center justify-center"><Icon className="w-6 h-6" /></span>
                <p className="font-extrabold text-[#102A43] mt-3.5">
                  <span className="text-[#0F9D8A] me-1.5">{ur ? `مرحلہ ${i + 1}` : `Step ${i + 1}`}</span> {s.title}
                </p>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{s.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Report cards ---------- */}
      <section className="mt-14 grid md:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-3xl shadow-lift min-h-[280px] flex">
          <img src={hopeImg} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-[#102A43]/80" aria-hidden="true" />
          <div className="relative p-7 md:p-8 flex flex-col text-white">
            <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/30 flex items-center justify-center"><Search className="w-6 h-6" /></span>
            <h3 className="text-2xl font-extrabold mt-4">{ur ? "گمشدہ شخص کی رپورٹ کریں" : "Report a Missing Person"}</h3>
            <p className="text-slate-200 mt-2 leading-relaxed max-w-md">{ur ? "درست معلومات دے کر اپنے عزیز کو تلاش کرنے میں ہماری مدد کریں۔" : "Help us find your loved one by sharing accurate information."}</p>
            <Link to="/report-missing" className="mt-auto pt-6 inline-flex w-fit items-center gap-2 bg-white text-[#102A43] px-5 py-3 rounded-xl font-bold hover:bg-slate-100 active:scale-[.98] transition">
              {ur ? "رپورٹ شروع کریں" : "Start Report"} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-3xl shadow-lift min-h-[280px] flex">
          <img src={communityImg} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-[#0b6557]/85" aria-hidden="true" />
          <div className="relative p-7 md:p-8 flex flex-col text-white">
            <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/30 flex items-center justify-center"><HeartHandshake className="w-6 h-6" /></span>
            <h3 className="text-2xl font-extrabold mt-4">{ur ? "ملے ہوئے شخص کی رپورٹ کریں" : "Report a Found Person"}</h3>
            <p className="text-teal-50 mt-2 leading-relaxed max-w-md">{ur ? "کسی کو اس کے خاندان تک واپس پہنچانے میں مدد کریں۔" : "Help someone get back to their family."}</p>
            <Link to="/report-found" className="mt-auto pt-6 inline-flex w-fit items-center gap-2 bg-white text-[#0b6557] px-5 py-3 rounded-xl font-bold hover:bg-teal-50 active:scale-[.98] transition">
              {ur ? "رپورٹ شروع کریں" : "Start Report"} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Intelligent matching ---------- */}
      <section className="mt-14">
        <SectionHead
          eyebrow={ur ? "ذہین ملاپ" : "Intelligent matching"}
          title={ur ? "ذہین ملاپ کیسے کام کرتا ہے" : "How Intelligent Matching Works"}
          sub={ur
            ? "ہر فیلڈ کو ایک وزن دیا جاتا ہے۔ مضبوط شناختی فیلڈز — والد کا نام اور مقام — سب سے زیادہ اہم ہیں۔ نامعلوم معلومات کبھی منفی اسکور نہیں بناتیں۔"
            : "Each field carries a weight. Strong identity fields — father name and location — matter most. Unknown information never creates a negative score."}
        />
        <div className="grid lg:grid-cols-5 gap-4 mt-6">
          <div className="lg:col-span-3 fb-card p-6">
            <p className="font-bold text-[#102A43]">{ur ? "فیلڈ کے وزن (کل 100)" : "Field weights (out of 100)"}</p>
            <div className="grid gap-3 mt-4">
              {weights.map((w) => (
                <div key={w.label} className="flex items-center gap-3 text-sm">
                  <span className="w-28 shrink-0 font-medium text-slate-700">{w.label}</span>
                  <span className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <span className="block h-full rounded-full bg-[#0F9D8A]" style={{ width: `${(w.weight / 25) * 100}%` }} />
                  </span>
                  <span className="w-10 text-end font-extrabold text-[#102A43] tabular-nums">{w.weight}</span>
                </div>
              ))}
            </div>
            <p className="flex gap-2 text-sm text-slate-600 mt-5 leading-relaxed">
              <Scale className="w-5 h-5 shrink-0 text-[#0F9D8A]" />
              {ur ? "اسکور صرف ڈیٹا کی مماثلت ظاہر کرتے ہیں، تصدیق شدہ شناخت نہیں۔ حتمی فیصلہ ہمیشہ انسانی جائزہ کار کرتا ہے۔" : "Scores show data similarity, not confirmed identity. A human reviewer always makes the final decision."}
            </p>
          </div>
          <div className="lg:col-span-2 grid gap-4">
            <div className="fb-card p-6">
              <p className="font-bold text-[#102A43]">{ur ? "اردو اور انگریزی نام" : "Urdu & English names"}</p>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {ur ? "نام معمول پر لائے جاتے ہیں تاکہ دونوں رسم الخط مل سکیں:" : "Names are normalized so both scripts can match:"}
              </p>
              <p className="mt-3 inline-flex flex-wrap items-center gap-2 bg-[#eaf7f3] text-[#0b6557] font-bold rounded-xl px-3.5 py-2 text-sm">
                <span>احمد خان</span> <span aria-hidden="true">=</span> <span dir="ltr">Ahmad Khan</span>
              </p>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                {ur ? "اصل اردو یا انگریزی متن ہمیشہ محفوظ رہتا ہے؛ صرف نام کی مماثلت شناخت ثابت نہیں کرتی۔" : "The original Urdu or English text is always preserved; similar names alone never establish identity."}
              </p>
            </div>
            <div className="fb-card p-6">
              <p className="font-bold text-[#102A43]">{ur ? "اختلافات واضح دکھائے جاتے ہیں" : "Conflicts are surfaced"}</p>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {ur
                  ? "اگر عمر یا مقام جیسی معلومات آپس میں نہ ملیں تو نظام اسے چھپاتا نہیں — جائزہ کار کو ہر فیلڈ کی وضاحت اور اختلاف دکھایا جاتا ہے۔"
                  : "When details like age or location disagree, the system does not hide it — the reviewer sees per-field explanations and every conflict."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Safety & privacy ---------- */}
      <section className="mt-14">
        <SectionHead
          eyebrow={ur ? "حفاظت اور رازداری" : "Safety & privacy"}
          title={ur ? "حفاظت اور رازداری پہلے" : "Safety and Privacy First"}
          sub={ur ? "حساس معلومات کی حفاظت اس پلیٹ فارم کی بنیاد ہے۔" : "Protecting sensitive information is built into every part of this platform."}
        />
        <div className="grid md:grid-cols-3 gap-4 mt-6">
          {[
            { icon: Lock, title: ur ? "محفوظ اور نجی ڈیٹا" : "Secure & Private Data", body: ur ? "رابطہ معلومات عوامی کیس ڈیٹا سے الگ محفوظ کی جاتی ہیں اور آرام کی حالت میں خفیہ (encrypted) رہتی ہیں۔" : "Contact details are stored separately from public case data and encrypted at rest." },
            { icon: EyeOff, title: ur ? "کوئی عوامی ذاتی معلومات نہیں" : "No Public Personal Info", body: ur ? "فون نمبر، نجی پتے اور درست نگہداشت کے مقامات کبھی عوامی تلاش میں ظاہر نہیں ہوتے۔" : "Phone numbers, private addresses and exact shelter or hospital locations are never shown in public search." },
            { icon: BadgeCheck, title: ur ? "تصدیق شدہ انتظامیہ" : "Verified Administration", body: ur ? "تنظیمیں اور رابطہ نمبر ایڈمنسٹریٹر دستی طور پر تصدیق کرتے ہیں — کوئی OTP یا SMS نہیں۔" : "Organizations and contact numbers are verified manually by administrators — no OTP, no SMS." },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="fb-card p-6 hover:shadow-lift transition">
                <span className="w-12 h-12 rounded-2xl bg-[#eaf7f3] text-[#0b6557] flex items-center justify-center"><Icon className="w-6 h-6" /></span>
                <p className="font-extrabold text-[#102A43] mt-3.5">{c.title}</p>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{c.body}</p>
              </div>
            );
          })}
        </div>
        <p className="flex gap-2.5 items-start rounded-2xl bg-[#102A43] text-white p-5 mt-4 leading-relaxed">
          <ShieldCheck className="w-6 h-6 shrink-0 text-teal-300" />
          <span className="text-sm md:text-[15px]">
            {ur
              ? "چہرہ شناخت کبھی استعمال نہیں ہوتی۔ ملاپ صرف ذاتی معلومات اور تفصیل سے ہوتا ہے؛ تصاویر، اگر قانونی طور پر دی جائیں، صرف مجاز دیکھنے کے لیے ہیں — ملاپ کے لیے کبھی نہیں۔"
              : "No facial recognition, ever. Matching uses personal data and descriptions only; photographs, when lawfully provided, are for authorized viewing — never for matching."}
          </span>
        </p>
      </section>

      {/* ---------- Community impact + chart ---------- */}
      <section className="mt-14">
        <SectionHead
          eyebrow={ur ? "سماجی اثر" : "Community impact"}
          title={ur ? "پورے پاکستان کی خدمت" : "Serving Communities Across Pakistan"}
          sub={ur
            ? "فائنڈ بیک خاندانوں، شہریوں، ہسپتالوں، پولیس، یتیم خانوں اور پناہ گاہوں کو ایک محفوظ نظام میں جوڑتا ہے تاکہ ہر رپورٹ کا موازنہ ہو سکے۔"
            : "FindBack connects families, citizens, hospitals, police, orphanages and shelters in one secure system so every report can be compared."}
        />
        <div className="flex flex-wrap gap-2 mt-5">
          {(ur
            ? ["خاندان", "شہری", "ہسپتال", "پولیس", "یتیم خانے", "پناہ گاہیں"]
            : ["Families", "Citizens", "Hospitals", "Police", "Orphanages", "Shelters"]
          ).map((chip) => (
            <span key={chip} className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-[#102A43] text-sm font-semibold px-3.5 py-1.5 rounded-full shadow-card">
              <Building2 className="w-4 h-4 text-[#0F9D8A]" /> {chip}
            </span>
          ))}
        </div>
        <div className="fb-card p-5 md:p-6 mt-5">
          <h3 className="font-bold text-lg text-[#102A43]">{ur ? "صوبے کے مطابق رپورٹس" : "Reports by Province"} <span className="text-sm font-medium text-slate-500">{ur ? "(اصل ڈیٹا بیس شمار)" : "(real database counts)"}</span></h3>
          {chartData.length === 0
            ? <EmptyState title={ur ? "ابھی کوئی رپورٹ نہیں" : "No reports yet"} body={ur ? "اصل رپورٹس جمع ہونے پر اعداد یہاں ظاہر ہوں گے۔" : "Statistics will appear here as real reports are submitted."} />
            : (
              <div className="mt-4" dir="ltr">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="province" tick={{ fontSize: 12, fill: "#475569" }} axisLine={{ stroke: "#cbd5e1" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} />
                    <Tooltip cursor={{ fill: "rgba(16,42,67,.05)" }} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 8px 24px rgba(16,42,67,.12)" }} />
                    <Legend />
                    <Bar dataKey="missing" fill="#102A43" name={ur ? "گمشدہ" : "Missing"} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="found" fill="#0F9D8A" name={ur ? "ملے ہوئے" : "Found"} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mt-14">
        <SectionHead eyebrow={ur ? "عام سوالات" : "FAQ"} title={ur ? "اکثر پوچھے جانے والے سوالات" : "Frequently Asked Questions"} />
        <div className="grid gap-3 mt-6 max-w-3xl">
          {faqs.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="fb-card overflow-hidden">
                <button
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-start font-bold text-[#102A43] hover:bg-slate-50 transition"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                >
                  <span>{f.q}</span>
                  <ChevronDown className={`w-5 h-5 shrink-0 text-[#0F9D8A] transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                {open && <p className="px-5 pb-5 text-sm text-slate-600 leading-relaxed animate-fadeUp">{f.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Contact ---------- */}
      <section id="contact" className="mt-14 scroll-mt-24">
        <SectionHead
          eyebrow={ur ? "رابطہ" : "Contact"}
          title={ur ? "ہم سے رابطہ کریں" : "Contact Us"}
          sub={ur ? "پلیٹ فارم کے بارے میں سوالات کے لیے رابطہ کریں۔ ہنگامی صورت میں ہمیشہ مقامی پولیس یا ریسکیو کو کال کریں۔" : "Reach out with questions about the platform. In an emergency, always call local police or rescue services first."}
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="fb-card p-6 hover:shadow-lift transition">
            <span className="w-12 h-12 rounded-2xl bg-[#eaf7f3] text-[#0b6557] flex items-center justify-center"><Mail className="w-6 h-6" /></span>
            <p className="font-extrabold text-[#102A43] mt-3.5">{ur ? "ای میل" : "Email"}</p>
            <p className="text-sm text-slate-600 mt-1" dir="ltr">info@findback.pk</p>
            <a href="mailto:info@findback.pk" className="inline-flex items-center gap-1.5 mt-3 bg-[#0F9D8A] text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-[#0b6557] transition">
              {ur ? "ای میل کریں" : "Email us"} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </a>
          </div>
          <div className="fb-card p-6 hover:shadow-lift transition">
            <span className="w-12 h-12 rounded-2xl bg-[#eef4fa] text-[#102A43] flex items-center justify-center"><Phone className="w-6 h-6" /></span>
            <p className="font-extrabold text-[#102A43] mt-3.5">{ur ? "فون" : "Phone"}</p>
            <p className="text-sm text-slate-600 mt-1" dir="ltr">+92-300-1234567</p>
            <p className="text-xs text-slate-500 mt-2">{ur ? "پائلٹ رابطہ نمبر" : "Pilot contact number"}</p>
          </div>
          <div className="fb-card p-6 hover:shadow-lift transition">
            <span className="w-12 h-12 rounded-2xl bg-[#eef4fa] text-[#102A43] flex items-center justify-center"><MapPin className="w-6 h-6" /></span>
            <p className="font-extrabold text-[#102A43] mt-3.5">{ur ? "مقام" : "Location"}</p>
            <p className="text-sm text-slate-600 mt-1">{ur ? "پاکستان — تمام صوبے" : "Pakistan — all provinces"}</p>
            <p className="text-xs text-slate-500 mt-2">{ur ? "آن لائن پلیٹ فارم" : "Online platform"}</p>
          </div>
          <div className="rounded-2xl bg-red-50 border border-red-200 p-6 shadow-card">
            <span className="w-12 h-12 rounded-2xl bg-white text-[#DC2626] flex items-center justify-center"><Siren className="w-6 h-6" /></span>
            <p className="font-extrabold text-red-900 mt-3.5">{ur ? "ہنگامی صورت" : "Emergency"}</p>
            <p className="text-sm text-red-800 mt-1 leading-relaxed">
              {ur ? "فوری خطرے میں پولیس کو کال کریں" : "In immediate danger call Police"} <strong dir="ltr">15</strong> {ur ? "یا ریسکیو" : "or Rescue"} <strong dir="ltr">1122</strong>
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 mt-2"><PhoneCall className="w-4 h-4" /> {ur ? "پہلے ہنگامی خدمات، پھر رپورٹ" : "Emergency services first, then report"}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
