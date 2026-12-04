import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ChevronDown, Database, FileCheck2, FileText, GitCompareArrows, HeartHandshake,
  ImageOff, Lock, Mail, Phone, Scale, ShieldAlert, ShieldCheck, UserCheck, UserSearch,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { btnCls } from "../components/ui";

function HeroBand({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle?: string }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#102A43] text-white px-6 py-10 md:px-10 shadow-lift">
      <span className="absolute -top-20 -end-20 w-56 h-56 rounded-full bg-white/5" aria-hidden="true" />
      <span className="absolute -bottom-24 -start-10 w-48 h-48 rounded-full bg-[#0F9D8A]/20" aria-hidden="true" />
      <div className="relative flex items-start gap-4">
        <span className="w-14 h-14 shrink-0 rounded-2xl bg-[#0F9D8A] text-white flex items-center justify-center shadow-lift"><Icon className="w-7 h-7" /></span>
        <div>
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight">{title}</h1>
          {subtitle && <p className="text-slate-300 mt-2 leading-relaxed max-w-2xl">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

function SectionCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="fb-card p-6 hover:shadow-lift transition">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-[#eaf7f3] text-[#0b6557] flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></span>
        <h2 className="font-extrabold text-[#102A43]">{title}</h2>
      </div>
      <div className="text-slate-600 mt-3 leading-relaxed text-[15px] grid gap-2">{children}</div>
    </section>
  );
}

export function AboutPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  return (
    <div className="max-w-4xl mx-auto animate-fadeUp">
      <HeroBand
        icon={UserSearch}
        title={ur ? "فائنڈ بیک پاکستان کے بارے میں" : "About FindBack Pakistan"}
        subtitle={ur ? "پاکستان کے لیے ڈیٹا پر مبنی گمشدہ اور ملے ہوئے افراد کے ملاپ کا پلیٹ فارم" : "An AI-powered, data-based missing and found persons matching platform for Pakistan"}
      />
      <div className="grid gap-4 mt-6">
        <div className="fb-card p-6 md:p-8 text-slate-700 leading-relaxed">
          <p>{ur
            ? "فائنڈ بیک پاکستان خاندانوں، شہریوں، ہسپتالوں، پولیس، یتیم خانوں، پناہ گاہوں اور مجاز تنظیموں کو گمشدگی کی رپورٹس ملے ہوئے افراد کی رپورٹس سے جوڑنے میں مدد کرتا ہے۔"
            : "FindBack Pakistan helps families, citizens, hospitals, police departments, orphanages, shelter homes and authorized organizations connect missing-person reports with found-person reports."}</p>
          <div className="grid sm:grid-cols-3 gap-3 mt-5">
            {[
              { icon: GitCompareArrows, h: ur ? "ڈیٹا پر مبنی ملاپ" : "Data-based matching", b: ur ? "اردو اور انگریزی نام، والد کے نام، مقامات، عمریں، تاریخیں اور جسمانی تفصیلات۔" : "Names in Urdu and English, father names, locations, ages, dates and physical descriptions." },
              { icon: ImageOff, h: ur ? "تصاویر کبھی نہیں" : "Never photos", b: ur ? "تصاویر، چہرہ شناخت اور تصویر کی مماثلت ملاپ کے لیے کبھی استعمال نہیں ہوتی۔" : "Photographs, facial recognition and image similarity are never used for matching." },
              { icon: Scale, h: ur ? "انسان تصدیق کرتا ہے" : "Human confirms", b: ur ? "ہر ممکنہ ملاپ مجاز انسان جانچتا ہے۔ شناخت کبھی خودکار طور پر تصدیق نہیں ہوتی۔" : "Every possible match is reviewed by an authorized human. Identity is never confirmed automatically." },
            ].map((x) => {
              const Icon = x.icon;
              return (
                <div key={x.h} className="rounded-2xl bg-[#eef4fa] border border-[#d9e7f3] p-4">
                  <span className="w-9 h-9 rounded-xl bg-white text-[#0b6557] shadow-card flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                  <p className="font-bold text-[#102A43] mt-2.5 text-sm">{x.h}</p>
                  <p className="text-sm mt-1">{x.b}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-5">{ur
            ? "رابطہ نمبرز نجی رہتے ہیں اور ایڈمنسٹریٹر دستی طور پر تصدیق کرتے ہیں — کوئی OTP یا SMS تصدیق نہیں۔"
            : "Contact numbers stay private and are verified manually by administrators — there is no OTP or SMS verification."}</p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Link className={btnCls} to="/how-it-works">{ur ? "طریقہ کار" : "How it works"} <ArrowRight className="w-4 h-4 rtl:rotate-180" /></Link>
            <Link className="inline-flex items-center justify-center gap-2 bg-white border border-slate-300 text-[#102A43] px-5 py-2.5 rounded-xl font-semibold shadow-card hover:border-[#102A43] transition" to="/search-missing">
              {ur ? "گمشدہ افراد دیکھیں" : "Browse missing persons"}
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-[#102A43] text-white p-6 md:p-8 shadow-lift">
          <p className="font-extrabold text-xl">{ur ? "رابطہ کریں" : "Get in touch"}</p>
          <p className="text-slate-300 text-sm mt-1.5 leading-relaxed">
            {ur ? "پلیٹ فارم کے بارے میں سوالات؟ ہمارے پائلٹ رابطے سے رابطہ کریں یا ہوم پیج کے رابطہ سیکشن پر جائیں۔" : "Questions about the platform? Use our pilot contact details or visit the contact section on the homepage."}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 mt-4 text-sm font-semibold">
            <span className="inline-flex items-center gap-2"><Mail className="w-4 h-4 text-teal-300" /> <span dir="ltr">info@findback.pk</span></span>
            <span className="inline-flex items-center gap-2"><Phone className="w-4 h-4 text-teal-300" /> <span dir="ltr">+92-300-1234567</span></span>
          </div>
          <Link to="/#contact" className="inline-flex items-center gap-2 mt-5 bg-[#0F9D8A] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#0b6557] transition">
            {ur ? "رابطہ سیکشن" : "Contact section"} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [openFaq, setOpenFaq] = React.useState<number | null>(null);

  const summary: { icon: LucideIcon; title: string }[] = [
    { icon: FileText, title: ur ? "رپورٹ" : "Report" },
    { icon: GitCompareArrows, title: ur ? "ملاپ" : "Match" },
    { icon: Scale, title: ur ? "جائزہ" : "Review" },
    { icon: HeartHandshake, title: ur ? "ملاقات" : "Reunite" },
  ];

  const steps: { icon: LucideIcon; h: string; b: string }[] = [
    { icon: FileText, h: ur ? "رپورٹ" : "Report", b: ur ? "خاندان گمشدگی کی رپورٹ جمع کراتا ہے، یا تلاش کنندہ ملنے کی رپورٹ۔ نامعلوم معلومات قبول ہیں — تلاش کنندہ اس شخص کی رپورٹ کر سکتا ہے جس کا نام معلوم نہ ہو۔" : "A family submits a Missing report, or a finder submits a Found report. Unknown information is accepted — a finder can report a person whose name is unknown." },
    { icon: GitCompareArrows, h: ur ? "خودکار موازنہ" : "Automatic comparison", b: ur ? "جمع کرانے پر نظام نئی رپورٹ کا موازنہ دوسری جانب کی تمام اہل رپورٹس سے کر کے مماثلت اسکور گنتا ہے۔" : "On submission, the system compares the new report against all eligible reports on the other side and calculates similarity scores." },
    { icon: HeartHandshake, h: ur ? "درجہ بند امیدوار" : "Ranked candidates", b: ur ? "ممکنہ ملاپ بلند سے کم اسکور کی ترتیب میں دکھائے جاتے ہیں، ہر فیلڈ کی وضاحت، متضاد معلومات اور غائب معلومات کے ساتھ۔ اگر کچھ اہل نہ ہو تو نظام ایمانداری سے بتاتا ہے۔" : "Possible matches are ranked from highest to lowest score, with per-field explanations, conflicting information and missing information shown clearly. If nothing qualifies, the system says so honestly." },
    { icon: Scale, h: ur ? "انسانی تصدیق" : "Human verification", b: ur ? "مجاز ایڈمنسٹریٹر ہر امیدوار کا جائزہ لیتا ہے، مزید معلومات مانگ سکتا ہے، اور صرف وہی ملاپ کی تصدیق کر سکتا ہے۔ خاندانوں سے سرکاری ذرائع سے رابطہ کیا جاتا ہے۔" : "An authorized administrator reviews each candidate, can request more information, and alone can verify a match. Families are contacted through official channels." },
    { icon: Lock, h: ur ? "ہر مرحلے پر رازداری" : "Privacy throughout", b: ur ? "فون نمبر اور نگہداشت کے درست مقامات کبھی عوامی نہیں ہوتے۔ دستی ایڈمنسٹریٹر تصدیق OTP کی جگہ لیتی ہے۔" : "Phone numbers and exact care locations are never public. Manual administrator verification replaces OTP." },
  ];

  const miniFaqs: { q: string; a: string }[] = [
    { q: ur ? "اگر ابھی کوئی ملاپ نہ ملے تو؟" : "What if no match is found yet?", a: ur ? "آپ کی رپورٹ محفوظ رہتی ہے اور جب متعلقہ نئی رپورٹس آتی ہیں تو دوبارہ موازنہ ہوتا ہے۔" : "Your report stays saved and is compared again whenever relevant new reports are submitted." },
    { q: ur ? "کیا نامعلوم معلومات اسکور کم کرتی ہیں؟" : "Does unknown information lower the score?", a: ur ? "نہیں۔ نامعلوم فیلڈز کبھی منفی اسکور نہیں بناتیں؛ ملاپ دستیاب معلومات سے ہوتا ہے۔" : "No. Unknown fields never create negative scores; matching uses the information that is available." },
    { q: ur ? "کیا اسکور شناخت کا ثبوت ہے؟" : "Is a high score proof of identity?", a: ur ? "نہیں۔ اسکور صرف ڈیٹا کی مماثلت ہے۔ شناخت صرف مجاز جائزہ کار تصدیق کرتا ہے۔" : "No. A score shows data similarity only. Identity is confirmed solely by an authorized reviewer." },
  ];

  return (
    <div className="max-w-4xl mx-auto animate-fadeUp">
      <HeroBand
        icon={GitCompareArrows}
        title={ur ? "طریقہ کار" : "How It Works"}
        subtitle={ur ? "رپورٹ سے انسانی تصدیق شدہ ملاقات تک، پانچ مراحل میں" : "From report to human-verified reunion, in five steps"}
      />

      {/* 4-step summary visual */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6" aria-label={ur ? "خلاصہ" : "Summary"}>
        {summary.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="relative fb-card p-4 flex items-center gap-3">
              {i < summary.length - 1 && (
                <span className="hidden lg:flex absolute top-1/2 -end-3 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-card items-center justify-center text-[#0F9D8A]" aria-hidden="true">
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </span>
              )}
              <span className="w-11 h-11 rounded-2xl bg-[#102A43] text-teal-300 flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></span>
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">{ur ? `مرحلہ ${i + 1}` : `Step ${i + 1}`}</span>
                <span className="block font-extrabold text-[#102A43]">{s.title}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* 5-step timeline */}
      <ol className="mt-8 relative grid gap-4">
        <span className="absolute start-[22px] top-2 bottom-2 w-0.5 bg-[#d9e7f3]" aria-hidden="true" />
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.h} className="relative flex gap-4">
              <span className="relative z-10 w-11 h-11 shrink-0 rounded-2xl bg-[#102A43] text-teal-300 shadow-card flex items-center justify-center"><Icon className="w-5 h-5" /></span>
              <div className="fb-card p-5 flex-1 hover:shadow-lift transition">
                <p className="font-extrabold text-[#102A43]"><span className="text-[#0F9D8A] me-1.5">{ur ? `مرحلہ ${i + 1}` : `Step ${i + 1}`}</span> {s.h}</p>
                <p className="text-slate-600 mt-1 leading-relaxed">{s.b}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex gap-3 mt-7 flex-wrap">
        <Link className={btnCls} to="/report-missing">{ur ? "گمشدگی کی رپورٹ" : "Report Missing"}</Link>
        <Link className="inline-flex items-center justify-center gap-2 bg-[#102A43] text-white px-5 py-2.5 rounded-xl font-semibold shadow-card hover:bg-[#1d5487] transition" to="/report-found">{ur ? "ملنے کی رپورٹ" : "Report Found"}</Link>
      </div>

      {/* Mini FAQ */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold text-[#102A43] tracking-tight">{ur ? "عام سوالات" : "Common questions"}</h2>
        <div className="grid gap-3 mt-4">
          {miniFaqs.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="fb-card overflow-hidden">
                <button className="w-full flex items-center justify-between gap-3 px-5 py-4 text-start font-bold text-[#102A43] hover:bg-slate-50 transition" aria-expanded={open} onClick={() => setOpenFaq(open ? null : i)}>
                  <span>{f.q}</span>
                  <ChevronDown className={`w-5 h-5 shrink-0 text-[#0F9D8A] transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                {open && <p className="px-5 pb-5 text-sm text-slate-600 leading-relaxed animate-fadeUp">{f.a}</p>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function PrivacyPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  return (
    <div className="max-w-4xl mx-auto animate-fadeUp">
      <HeroBand
        icon={ShieldCheck}
        title={ur ? "رازداری پالیسی" : "Privacy Policy"}
        subtitle={ur ? "ہم کیا جمع کرتے ہیں، اس کی حفاظت کیسے ہوتی ہے، اور آپ کے اختیارات" : "What we collect, how it is protected, and your choices"}
      />
      <div className="grid gap-4 mt-6">
        <SectionCard icon={Database} title={ur ? "ہم کیا جمع کرتے ہیں" : "What we collect"}>
          <p>{ur
            ? "فائنڈ بیک پاکستان صرف وہ معلومات جمع کرتا ہے جو گمشدہ اور ملے ہوئے افراد کی رپورٹس کے ملاپ کے لیے ضروری ہوں۔ رابطہ نمبرز، ای میل پتے اور نگہداشت کے درست مقامات عوامی کیس ڈیٹا سے الگ محفوظ کیے جاتے ہیں، آرام کی حالت میں خفیہ رہتے ہیں، اور عوامی تلاش کے نتائج میں کبھی ظاہر نہیں ہوتے۔"
            : "FindBack Pakistan collects only information necessary to match missing and found person reports. Contact numbers, email addresses and exact care locations are stored separately from public case data, encrypted at rest, and never shown in public search results."}</p>
        </SectionCard>
        <SectionCard icon={ImageOff} title={ur ? "تصاویر" : "Photographs"}>
          <p>{ur
            ? "تصاویر اختیاری ہیں، صرف مجاز صارفین دیکھ سکتے ہیں، اور ملاپ یا چہرہ شناخت کے لیے کبھی استعمال نہیں ہوتیں۔ ترقی اور مظاہرے میں صرف مصنوعی ڈیٹا استعمال ہوتا ہے۔"
            : "Photographs are optional, visible only to authorized users, and are never used for matching or facial recognition. Development and demonstration use synthetic data only."}</p>
        </SectionCard>
        <SectionCard icon={UserCheck} title={ur ? "آپ کے اختیارات" : "Your choices"}>
          <p>{ur
            ? "صارفین اپنے کیسز کی تصحیح یا بندش کی درخواست کر سکتے ہیں۔ ایڈمنسٹریٹر کیسز کو نرم حذف (soft-delete) کر سکتے ہیں؛ ریکارڈ پروجیکٹ دستاویزات کی برقرار رکھنے کی پالیسی کے مطابق آڈٹ کے لیے رکھے جاتے ہیں۔"
            : "Users may request correction or closure of their cases. Administrators can soft-delete cases; records are retained for audit according to the retention policy in the project documentation."}</p>
        </SectionCard>
        <SectionCard icon={Scale} title={ur ? "اصل استعمال سے پہلے" : "Before real-world use"}>
          <p>{ur
            ? "پاکستان میں اصل استعمال سے پہلے قانونی اور رازداری جائزہ اور ادارہ جاتی شراکت ضروری ہیں (پروجیکٹ دستاویزات میں پائلٹ تیاری کی چیک لسٹ دیکھیں)۔"
            : "Before real-world deployment in Pakistan, legal and privacy review and institutional partnerships are required (see the pilot-readiness checklist in the project documents)."}</p>
        </SectionCard>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  return (
    <div className="max-w-4xl mx-auto animate-fadeUp">
      <HeroBand
        icon={FileCheck2}
        title={ur ? "شرائط و ضوابط" : "Terms and Conditions"}
        subtitle={ur ? "وہ اصول جو فائنڈ بیک پاکستان کو محفوظ اور قابل اعتماد رکھتے ہیں" : "The rules that keep FindBack Pakistan safe and trustworthy"}
      />
      <div className="grid gap-4 mt-6">
        <SectionCard icon={FileText} title={ur ? "آپ کی ذمہ داری" : "Your declaration"}>
          <p>{ur
            ? "رپورٹ جمع کرا کر آپ اعلان کرتے ہیں کہ معلومات آپ کے علم کے مطابق درست ہیں اور آپ ملاپ اور مجاز جائزے کے لیے ان کے استعمال کی رضامندی دیتے ہیں۔"
            : "By submitting a report you declare the information is accurate to the best of your knowledge and consent to its use for matching and authorized review."}</p>
        </SectionCard>
        <SectionCard icon={Scale} title={ur ? "اسکور شناخت کا ثبوت نہیں" : "Scores are not proof of identity"}>
          <p>{ur
            ? "مماثلت اسکور انسانی جائزہ کاروں کے لیے شواہد ہیں، شناخت کا ثبوت نہیں۔ صرف مجاز جائزہ کار ملاپ کی تصدیق کر سکتا ہے۔"
            : "Similarity scores are evidence for human reviewers, not proof of identity. Only an authorized reviewer can verify a match."}</p>
        </SectionCard>
        <SectionCard icon={ShieldAlert} title={ur ? "غلط استعمال" : "Misuse"}>
          <p>{ur
            ? "دھوکہ دہی والی رپورٹس یا غلط استعمال پر اکاؤنٹ معطل ہو سکتا ہے۔ تنظیم کے اکاؤنٹس کو ادارہ جاتی اختیارات سے پہلے دستی ایڈمنسٹریٹر منظوری درکار ہے۔"
            : "Fraudulent reports or misuse may lead to account suspension. Organization accounts require manual administrator approval before institutional privileges are granted."}</p>
        </SectionCard>
        <SectionCard icon={Phone} title={ur ? "رابطہ تصدیق" : "Contact verification"}>
          <p>{ur
            ? "موبائل نمبر ایڈمنسٹریٹر دستی طور پر تصدیق کرتے ہیں۔ فائنڈ بیک پاکستان OTP یا SMS تصدیق استعمال نہیں کرتا، اور تصدیق شدہ نمبر کسی شخص کی شناخت کا ثبوت نہیں۔"
            : "Mobile numbers are verified manually by administrators. FindBack Pakistan does not use OTP or SMS verification, and a verified number is not proof of a person's identity."}</p>
        </SectionCard>
      </div>
    </div>
  );
}
