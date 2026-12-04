import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Check, Eye, EyeOff, HeartHandshake, ShieldCheck, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { post, errorText } from "../services/api";
import { Field, inputCls, btnCls, ErrorBox, SuccessBox, Spinner } from "../components/ui";
import { LogoMark } from "../components/icons";

const loginSchema = z.object({ email: z.email("Valid email required"), password: z.string().min(1, "Password required") });
const registerSchema = z.object({
  full_name: z.string().min(2), email: z.email(), password: z.string().min(8, "At least 8 characters"),
  role: z.enum(["family_guardian", "citizen_finder", "organization"]),
  organization_name: z.string().optional(), organization_type: z.string().optional(),
  organization_city: z.string().optional(), organization_province: z.string().optional(),
}).refine((d) => d.role !== "organization" || (d.organization_name || "").trim().length > 1, { message: "Organization name required", path: ["organization_name"] });

function AuthShell({ title, subtitle, wide = false, children }: { title: string; subtitle: string; wide?: boolean; children: React.ReactNode }) {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  return (
    <div className={`${wide ? "max-w-xl" : "max-w-md"} mx-auto animate-fadeUp`}>
      <div className="fb-card overflow-hidden">
        <span className="block h-1.5 bg-[#0F9D8A]" aria-hidden="true" />
        <div className="px-6 pt-8 pb-2 text-center">
          <LogoMark className="w-14 h-14 mx-auto rounded-2xl ring-1 ring-slate-200 shadow-card" />
          <p className="font-extrabold text-[#102A43] tracking-tight mt-3">FindBack <span className="text-[#0F9D8A]">Pakistan</span></p>
          <p className="text-xs text-slate-500 mt-1">{ur ? "انسانیت کے ساتھ ٹیکنالوجی۔ رابطے سے امید۔" : "Technology with Humanity. Hope Through Connection."}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#102A43] mt-5">{title}</h1>
          <p className="text-slate-600 text-sm mt-1">{subtitle}</p>
        </div>
        <div className="p-6 pt-4">{children}</div>
      </div>
      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 mt-4 text-center">
        <ShieldCheck className="w-4 h-4 text-[#0F9D8A] shrink-0" />
        {ur ? "آپ کی رابطہ معلومات نجی رہتی ہیں۔ کوئی OTP نہیں، کوئی چہرہ شناخت نہیں۔" : "Your contact details stay private. No OTP, no facial recognition."}
      </p>
      <p className="text-center text-xs text-slate-500 mt-2">
        <Link className="hover:text-[#0b6557] font-semibold" to="/privacy">{ur ? "رازداری پالیسی" : "Privacy Policy"}</Link>
        <span className="mx-2" aria-hidden="true">·</span>
        <Link className="hover:text-[#0b6557] font-semibold" to="/terms">{ur ? "شرائط و ضوابط" : "Terms"}</Link>
      </p>
    </div>
  );
}

function PasswordField({ label, error, hint, autoComplete, registration }: {
  label: string; error?: string; hint?: string; autoComplete: string;
  registration: ReturnType<ReturnType<typeof useForm>["register"]>;
}) {
  const { lang } = useLanguage();
  const ur = lang === "ur";
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      <span className="relative block">
        <input className={inputCls + " pe-11"} type={show ? "text" : "password"} autoComplete={autoComplete} {...registration} />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? (ur ? "پاس ورڈ چھپائیں" : "Hide password") : (ur ? "پاس ورڈ دکھائیں" : "Show password")}
          aria-pressed={show}
          className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-500 hover:text-[#102A43] hover:bg-slate-100 flex items-center justify-center transition"
        >
          {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </span>
    </Field>
  );
}

export function LoginPage() {
  const { login } = useAuth(); const { t, lang } = useLanguage(); const navigate = useNavigate();
  const ur = lang === "ur";
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState("");
  const { register, handleSubmit, getValues, formState: { errors } } = useForm({ resolver: zodResolver(loginSchema) });
  const onSubmit = async (d: { email: string; password: string }) => {
    setBusy(true); setError("");
    try { await login(d.email, d.password); navigate("/dashboard"); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const requestReset = async () => {
    const email = getValues("email");
    if (!email) { setError("Enter your email first, then request a reset."); return; }
    try { const r = await post<{ detail: string }>("/api/auth/password-reset/request", { email }); setResetMsg(r.detail); }
    catch (e) { setError(errorText(e)); }
  };
  return (
    <AuthShell title={t("login")} subtitle={ur ? "فائنڈ بیک پاکستان میں خوش آمدید" : "Welcome back to FindBack Pakistan"}>
      <ErrorBox text={error} /><SuccessBox text={resetMsg} />
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <Field label={t("email")} error={errors.email?.message}><input className={inputCls} type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} /></Field>
        <div>
          <PasswordField label={t("password")} error={errors.password?.message} autoComplete="current-password" registration={register("password")} />
          <div className="text-end mt-1.5">
            <button type="button" className="text-sm text-[#0b6557] font-semibold hover:underline" onClick={requestReset}>
              {ur ? "پاس ورڈ بھول گئے؟ ری سیٹ کی درخواست کریں" : "Forgot password? Request reset"}
            </button>
          </div>
        </div>
        <button className={btnCls + " w-full py-3 rounded-2xl"} disabled={busy}>{busy ? <><Spinner /> {t("loading")}</> : t("login")}</button>
      </form>
      <p className="text-slate-600 mt-4 text-sm text-center">{ur ? "یہاں نئے ہیں؟" : "New here?"} <Link className="text-[#0b6557] font-bold hover:underline" to="/register">{t("register")}</Link></p>
    </AuthShell>
  );
}

type RoleValue = "family_guardian" | "citizen_finder" | "organization";

export function RegisterPage() {
  const { register: doRegister } = useAuth(); const { t, lang } = useLanguage(); const navigate = useNavigate();
  const ur = lang === "ur";
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({ resolver: zodResolver(registerSchema), defaultValues: { role: "citizen_finder" as const } });
  const role = watch("role");
  const onSubmit = async (d: Record<string, unknown>) => {
    setBusy(true); setError("");
    try { await doRegister(d); navigate("/dashboard"); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  const roleOptions: { value: RoleValue; icon: LucideIcon; title: string; body: string }[] = [
    { value: "family_guardian", icon: Users, title: ur ? "خاندان / سرپرست" : "Family / Guardian", body: ur ? "میں اپنے گمشدہ عزیز کو تلاش کر رہا ہوں" : "I am searching for a missing loved one" },
    { value: "citizen_finder", icon: HeartHandshake, title: ur ? "شہری / تلاش کنندہ" : "Citizen / Finder", body: ur ? "مجھے کوئی ملا ہے یا میں مدد کرنا چاہتا ہوں" : "I found someone or want to help" },
    { value: "organization", icon: Building2, title: ur ? "تنظیم" : "Organization", body: ur ? "ہسپتال، پولیس، پناہ گاہ وغیرہ" : "Hospital, police, shelter…" },
  ];

  return (
    <AuthShell wide title={t("register")} subtitle={ur ? "اپنا فائنڈ بیک پاکستان اکاؤنٹ بنائیں" : "Create your FindBack Pakistan account"}>
      <ErrorBox text={error} />
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <Field label={t("fullName")} error={errors.full_name?.message}><input className={inputCls} autoComplete="name" {...register("full_name")} /></Field>
        <Field label={t("email")} error={errors.email?.message}><input className={inputCls} type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} /></Field>
        <PasswordField label={t("password")} error={errors.password?.message} hint={ur ? "کم از کم 8 حروف" : "At least 8 characters"} autoComplete="new-password" registration={register("password")} />

        <div>
          <p className="block text-sm font-semibold text-navy-900 mb-1.5" id="role-label">{ur ? "میں بطور رجسٹر ہو رہا ہوں" : "I am registering as"}</p>
          <select className="sr-only" aria-hidden="true" tabIndex={-1} {...register("role")}>
            <option value="family_guardian">Family / Guardian</option>
            <option value="citizen_finder">Citizen / Finder</option>
            <option value="organization">Organization</option>
          </select>
          <div className="grid sm:grid-cols-3 gap-2.5" role="radiogroup" aria-labelledby="role-label">
            {roleOptions.map((opt) => {
              const Icon = opt.icon;
              const selected = role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setValue("role", opt.value, { shouldValidate: true, shouldDirty: true })}
                  className={`relative text-start rounded-2xl border-2 p-3.5 transition active:scale-[.98] ${
                    selected ? "border-[#0F9D8A] bg-[#eaf7f3] shadow-card" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  {selected && (
                    <span className="absolute top-2 end-2 w-5 h-5 rounded-full bg-[#0F9D8A] text-white flex items-center justify-center" aria-hidden="true"><Check className="w-3.5 h-3.5" /></span>
                  )}
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${selected ? "bg-[#0F9D8A] text-white" : "bg-slate-100 text-[#102A43]"}`}><Icon className="w-5 h-5" /></span>
                  <span className="block font-bold text-[#102A43] text-sm mt-2.5">{opt.title}</span>
                  <span className="block text-xs text-slate-600 mt-1 leading-relaxed">{opt.body}</span>
                </button>
              );
            })}
          </div>
          {errors.role?.message && <span className="text-red-700 text-sm font-medium block mt-1">{errors.role.message}</span>}
        </div>

        {role === "organization" && (
          <div className="rounded-2xl bg-[#eef4fa] border border-[#d9e7f3] p-4 grid gap-3 animate-fadeUp">
            <p className="flex items-center gap-2 font-bold text-[#102A43] text-sm"><Building2 className="w-4 h-4 text-[#0F9D8A]" /> {ur ? "تنظیم کی تفصیلات" : "Organization details"}</p>
            <Field label={ur ? "تنظیم کا نام" : "Organization Name"} error={errors.organization_name?.message}><input className={inputCls} {...register("organization_name")} /></Field>
            <Field label={ur ? "تنظیم کی قسم" : "Organization Type"}><select className={inputCls} {...register("organization_type")}>
              <option value="hospital">Hospital</option><option value="police">Police Department</option><option value="orphanage">Orphanage</option>
              <option value="shelter">Shelter Home</option><option value="child_protection">Child Protection</option><option value="other">Other</option></select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={ur ? "تنظیم کا شہر" : "Organization City"}><input className={inputCls} {...register("organization_city")} /></Field>
              <Field label={ur ? "تنظیم کا صوبہ" : "Organization Province"}><input className={inputCls} {...register("organization_province")} /></Field>
            </div>
            <p className="flex gap-2 text-sm text-slate-600 leading-relaxed">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#0F9D8A]" />
              {ur ? "تنظیم کے اکاؤنٹس ادارہ جاتی اختیارات سے پہلے ایڈمنسٹریٹر دستی طور پر جانچ کر منظور کرتا ہے۔" : "Organization accounts are manually reviewed and approved by an administrator before institutional privileges are granted."}
            </p>
          </div>
        )}
        <button className={btnCls + " w-full py-3 rounded-2xl"} disabled={busy}>{busy ? <><Spinner /> {t("loading")}</> : t("register")}</button>
      </form>
      <p className="text-slate-600 mt-4 text-sm text-center">{ur ? "پہلے سے رجسٹرڈ ہیں؟" : "Already registered?"} <Link className="text-[#0b6557] font-bold hover:underline" to="/login">{t("login")}</Link></p>
    </AuthShell>
  );
}
