import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { post, errorText } from "../services/api";
import { Field, inputCls, btnCls, btnGhost, ErrorBox, Spinner } from "./ui";
import { useLanguage } from "../contexts/LanguageContext";
import { IconCheck, IconFile, IconHandHeart, IconPhone, IconPin, IconShield, IconUserSearch } from "./icons";

const schema = z.object({
  full_name: z.string().optional(), father_name: z.string().optional(), mother_name: z.string().optional(),
  gender: z.enum(["male","female","other","unknown"]), estimated_age: z.string().optional(),
  date_of_birth: z.string().optional(), nationality: z.string().optional(), marital_status: z.string().optional(), nicknames: z.string().optional(),
  hair_colour: z.string().optional(), hair_description: z.string().optional(), eye_colour: z.string().optional(),
  skin_tone: z.string().optional(), identifying_marks: z.string().optional(), clothing: z.string().optional(),
  other_physical: z.string().optional(), description: z.string().optional(),
  province: z.string().optional(), district: z.string().optional(), tehsil: z.string().optional(), city: z.string().optional(),
  town: z.string().optional(), village: z.string().optional(), union_council: z.string().optional(),
  location_detail: z.string().optional(), circumstances: z.string().optional(), event_date: z.string().optional(),
  last_seen_location: z.string().optional(), finder_type: z.string().optional(), current_safety_status: z.string().optional(),
  care_arrangement: z.string().optional(), general_care_location: z.string().optional(),
  reporter_name: z.string().optional(), reporter_relationship: z.string().optional(), preferred_contact_method: z.string().optional(),
  additional_details: z.string().optional(), safety_info: z.string().optional(),
  primary_mobile: z.string().min(5, "Mobile number is required"), alternative_mobile: z.string().optional(), contact_email: z.string().optional(),
  name_status: z.enum(["known","unknown","not_available","estimated"]), father_status: z.enum(["known","unknown","not_available","estimated"]),
  age_status: z.enum(["known","unknown","not_available","estimated"]),
  consent_given: z.boolean().refine((v) => v, "Consent is required"),
  accuracy_declaration: z.boolean().refine((v) => v, "Accuracy declaration is required"),
}).refine((d) => !d.event_date || d.event_date <= new Date().toISOString().slice(0,10), { message: "Date cannot be in the future", path: ["event_date"] });
type FormData = z.infer<typeof schema>;
type StatusValue = "known" | "unknown" | "not_available" | "estimated";

const TEAL = "#0F9D8A";
const NAVY = "#102A43";

const STEP_FIELDS: Record<number, (keyof FormData)[]> = {
  1: ["full_name", "father_name", "mother_name", "gender", "estimated_age", "date_of_birth", "nationality", "marital_status", "nicknames", "name_status", "father_status", "age_status"],
  2: ["hair_colour", "hair_description", "eye_colour", "skin_tone", "identifying_marks", "clothing", "other_physical", "description"],
  3: ["event_date", "circumstances", "finder_type", "current_safety_status", "care_arrangement", "general_care_location", "safety_info"],
  4: ["province", "district", "tehsil", "city", "town", "village", "union_council", "location_detail", "last_seen_location"],
  5: ["reporter_name", "reporter_relationship", "preferred_contact_method", "primary_mobile", "alternative_mobile", "contact_email", "additional_details"],
  6: ["consent_given", "accuracy_declaration"],
};

const FIELD_STEP: Record<string, number> = Object.fromEntries(
  Object.entries(STEP_FIELDS).flatMap(([s, fields]) => fields.map((f) => [f, Number(s)])),
);

function StatusControl({ label, value, onChange }: { label: string; value: StatusValue; onChange: (v: StatusValue) => void }) {
  const { t } = useLanguage();
  const options: { v: StatusValue; label: string }[] = [
    { v: "known", label: t("known") }, { v: "estimated", label: t("estimated") },
    { v: "unknown", label: t("unknown") }, { v: "not_available", label: t("notAvailable") },
  ];
  return (
    <div>
      <span className="block text-sm font-semibold text-[#102A43] mb-1.5">{label}</span>
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#F7F9FC] border border-slate-200" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}
            className={`flex-1 min-w-[76px] px-2 py-1.5 rounded-lg text-[13px] font-semibold transition ${value === o.v ? "text-white shadow-card" : "text-[#64748B] hover:text-[#102A43]"}`}
            style={value === o.v ? { backgroundColor: TEAL } : undefined}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CaseForm({ kind }: { kind: "missing" | "found" }) {
  const { t, lang } = useLanguage();
  const ur = lang === "ur";
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const draftKey = `findback_draft_${kind}`;

  const defaultValues: Partial<FormData> = { gender: "unknown", name_status: "known", father_status: "known", age_status: "estimated", consent_given: false, accuracy_declaration: false };
  const { register, handleSubmit, watch, setValue, trigger, getValues, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    shouldUnregister: false,
    defaultValues,
  });
  const nameStatus = watch("name_status"); const fatherStatus = watch("father_status"); const ageStatus = watch("age_status");
  const gender = watch("gender");
  const values = watch();

  // Restore a saved draft on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { values?: Partial<FormData>; savedAt?: number };
      if (parsed && parsed.values) {
        reset({ ...defaultValues, ...parsed.values });
        setDraftRestored(true);
        if (parsed.savedAt) setDraftSavedAt(new Date(parsed.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      }
    } catch { /* corrupted draft ignored */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  // Scroll to the top of the form whenever the step changes.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [step]);

  const goToStep = (s: number) => {
    setStep(s);
    setMaxStep((m) => Math.max(m, s));
  };

  const saveDraft = () => {
    try {
      const now = Date.now();
      localStorage.setItem(draftKey, JSON.stringify({ values: getValues(), savedAt: now }));
      setDraftSavedAt(new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      setDraftRestored(false);
    } catch { setError("Draft could not be saved in this browser."); }
  };

  const discardDraft = () => {
    try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
    reset(defaultValues);
    setDraftRestored(false);
    setDraftSavedAt("");
    goToStep(1);
  };

  const nextStep = async () => {
    setError("");
    const ok = await trigger(STEP_FIELDS[step]);
    if (!ok) { setError(ur ? "براہ کرم اس مرحلے کی غلطیاں درست کریں۔" : "Please fix the highlighted fields in this step before continuing."); return; }
    if (step === 1) {
      const d = getValues();
      if (kind === "missing" && d.name_status === "known" && !(d.full_name || "").trim()) {
        setError("Full name is required for a missing report"); return;
      }
      const ageNum = d.estimated_age ? Number(d.estimated_age) : null;
      if (ageNum !== null && (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120)) {
        setError("Estimated age must be between 0 and 120"); return;
      }
    }
    goToStep(Math.min(6, step + 1));
  };

  const onSubmit = async (d: FormData) => {
    setBusy(true); setError("");
    if (kind === "missing" && d.name_status === "known" && !(d.full_name || "").trim()) { setError("Full name is required for a missing report"); setStep(1); setBusy(false); return; }
    const ageNum = d.estimated_age ? Number(d.estimated_age) : null;
    if (ageNum !== null && (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120)) { setError("Estimated age must be between 0 and 120"); setStep(1); setBusy(false); return; }
    const contacts = [{ value: d.primary_mobile, contact_type: "primary_mobile", is_primary: true }];
    if (d.alternative_mobile) contacts.push({ value: d.alternative_mobile, contact_type: "alternative_mobile", is_primary: false });
    if (d.contact_email) contacts.push({ value: d.contact_email, contact_type: "email", is_primary: false });
    const body: Record<string, unknown> = {
      full_name: d.name_status === "unknown" || d.name_status === "not_available" ? null : d.full_name || null,
      father_name: d.father_status === "unknown" || d.father_status === "not_available" ? null : d.father_name || null,
      mother_name: d.mother_name || null, gender: d.gender,
      estimated_age: d.age_status === "unknown" || d.age_status === "not_available" ? null : ageNum,
      date_of_birth: d.date_of_birth || null, nationality: d.nationality || null, marital_status: d.marital_status || null,
      nicknames: d.nicknames || null, hair_colour: d.hair_colour || null, hair_description: d.hair_description || null,
      eye_colour: d.eye_colour || null, skin_tone: d.skin_tone || null, identifying_marks: d.identifying_marks || null,
      clothing: d.clothing || null, other_physical: d.other_physical || null, description: d.description || null,
      province: d.province || null, district: d.district || null, tehsil: d.tehsil || null, city: d.city || null,
      town: d.town || null, village: d.village || null, union_council: d.union_council || null,
      location_detail: d.location_detail || null, circumstances: d.circumstances || null, event_date: d.event_date || null,
      reporter_name: d.reporter_name || null, reporter_relationship: d.reporter_relationship || null,
      preferred_contact_method: d.preferred_contact_method || null, additional_details: d.additional_details || null,
      safety_info: d.safety_info || null, contacts, consent_given: d.consent_given, accuracy_declaration: d.accuracy_declaration,
      field_status: { full_name: d.name_status, father_name: d.father_status, estimated_age: d.age_status },
    };
    if (kind === "missing") body.last_seen_location = d.last_seen_location || null;
    else { body.finder_type = d.finder_type || null; body.current_safety_status = d.current_safety_status || null;
           body.care_arrangement = d.care_arrangement || null; body.general_care_location = d.general_care_location || null; }
    try {
      const res = await post<{ id: string; case_id: string; count: number }>(`/api/${kind}`, body);
      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      navigate(`/matches?case=${res.case_id}`, { state: { created: res } });
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  const onInvalid = (errs: typeof errors) => {
    const firstField = Object.keys(errs)[0];
    const target = (firstField && FIELD_STEP[firstField]) || 1;
    goToStep(target);
    setError(ur ? "کچھ معلومات نامکمل ہیں — براہ کرم نشان زدہ مرحلہ درست کریں۔" : "Some information needs attention — we took you to the first step with an error.");
  };

  const stepLabels: string[] = ur
    ? ["ذاتی معلومات", "جسمانی تفصیل", kind === "missing" ? "گمشدگی کی معلومات" : "ملنے کی معلومات", kind === "missing" ? "آخری مقام" : "ملنے کا مقام", kind === "missing" ? "رپورٹر کی معلومات" : "تلاش کرنے والے کی معلومات", "جائزہ اور جمع کریں"]
    : ["Personal Info", "Physical Description", kind === "missing" ? "Missing Info" : "Found Info", kind === "missing" ? "Last Seen Location" : "Found Location", kind === "missing" ? "Reporter Info" : "Finder Info", "Review & Submit"];

  const stepIcons = [
    <IconUserSearch key="i1" className="w-5 h-5" />,
    <IconFile key="i2" className="w-5 h-5" />,
    <IconHandHeart key="i3" className="w-5 h-5" />,
    <IconPin key="i4" className="w-5 h-5" />,
    <IconPhone key="i5" className="w-5 h-5" />,
    <IconCheck key="i6" className="w-5 h-5" />,
  ];

  const statusText = (s: StatusValue) => ({ known: t("known"), estimated: t("estimated"), unknown: t("unknown"), not_available: t("notAvailable") }[s]);
  const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));
  const reviewGroups: { step: number; rows: [string, string][] }[] = [
    { step: 1, rows: [
      [t("fullName"), nameStatus === "unknown" || nameStatus === "not_available" ? statusText(nameStatus) : show(values.full_name)],
      [t("fatherName"), fatherStatus === "unknown" || fatherStatus === "not_available" ? statusText(fatherStatus) : show(values.father_name)],
      [t("motherName"), show(values.mother_name)],
      ["Gender", show(values.gender)],
      [t("age"), ageStatus === "unknown" || ageStatus === "not_available" ? statusText(ageStatus) : show(values.estimated_age)],
      ["Date of Birth", show(values.date_of_birth)],
      ["Nationality", show(values.nationality)],
      ["Marital Status", show(values.marital_status)],
      ["Other Known Names / Nicknames", show(values.nicknames)],
    ]},
    { step: 2, rows: [
      ["Hair Colour", show(values.hair_colour)], ["Hair Description", show(values.hair_description)],
      ["Eye Colour", show(values.eye_colour)], ["Skin Tone", show(values.skin_tone)],
      ["Identification Marks", show(values.identifying_marks)], ["Clothing Description", show(values.clothing)],
      ["Other Physical Description", show(values.other_physical)], ["Description", show(values.description)],
    ]},
    { step: 3, rows: [
      [kind === "missing" ? "Missing Date" : "Found Date", show(values.event_date)],
      ["Circumstances", show(values.circumstances)],
      ...(kind === "found" ? ([
        ["Finder Type", show(values.finder_type)],
        ["Current Safety Status", show(values.current_safety_status)],
        ["Care Arrangement", show(values.care_arrangement)],
        ["General Care Location (area only)", show(values.general_care_location)],
      ] as [string, string][]) : []),
      ["Safety information (private)", show(values.safety_info)],
    ]},
    { step: 4, rows: [
      [t("province"), show(values.province)], [t("district"), show(values.district)],
      ["Tehsil", show(values.tehsil)], [t("city"), show(values.city)],
      ["Town", show(values.town)], ["Village", show(values.village)],
      ["Union Council", show(values.union_council)], ["Location Detail", show(values.location_detail)],
      ...(kind === "missing" ? ([["General Last-Seen Location", show(values.last_seen_location)]] as [string, string][]) : []),
    ]},
    { step: 5, rows: [
      [kind === "missing" ? "Reporter Full Name" : "Finder Full Name", show(values.reporter_name)],
      ["Relationship", show(values.reporter_relationship)],
      ["Preferred Contact Method", show(values.preferred_contact_method)],
      ["Primary Mobile Number", show(values.primary_mobile)],
      ["Alternative Mobile", show(values.alternative_mobile)],
      ["Email (optional)", show(values.contact_email)],
      ["Additional Details", show(values.additional_details)],
    ]},
  ];

  const genderOptions: { v: FormData["gender"]; label: string }[] = [
    { v: "male", label: "Male" }, { v: "female", label: "Female" },
    { v: "other", label: "Other" }, { v: "unknown", label: "Unknown" },
  ];

  const progressPct = ((step - 1) / 5) * 100;

  return (
    <form ref={formRef} onSubmit={handleSubmit(onSubmit, onInvalid)} className="grid gap-5 animate-fadeUp scroll-mt-24">
      <ErrorBox text={error} />

      <div className="flex gap-3 rounded-2xl border p-4 text-sm shadow-card" style={{ backgroundColor: "#EEF6FF", borderColor: "#BFDBFE", color: NAVY }}>
        <IconShield className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="leading-relaxed">Unknown information is accepted — mark fields <b>Unknown</b> instead of guessing. Contact numbers stay private and are verified manually by an administrator (no OTP). Names may be written in Urdu or English.</p>
      </div>

      {draftRestored && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm shadow-card" style={{ backgroundColor: "#ECFDF5", borderColor: "#A7F3D0", color: "#065F46" }}>
          <IconCheck className="w-5 h-5 shrink-0" />
          <p className="me-auto">{ur ? "مسودہ بحال ہو گیا ہے۔" : "Draft restored"}{draftSavedAt ? ` · ${ur ? "محفوظ" : "saved"} ${draftSavedAt}` : ""}</p>
          <button type="button" className={btnGhost + " !py-1.5 !px-3 text-sm"} onClick={discardDraft}>{ur ? "مسودہ حذف کریں" : "Discard draft"}</button>
        </div>
      )}

      {/* Progress indicator */}
      <div className="fb-card px-4 py-4 md:px-6" aria-label={ur ? "پیشرفت" : "Form progress"}>
        <ol className="flex items-start">
          {stepLabels.map((label, i) => {
            const n = i + 1;
            const completed = n < step;
            const current = n === step;
            const reachable = n <= maxStep;
            return (
              <li key={label} className={`flex items-start ${n < 6 ? "flex-1" : ""}`}>
                <div className="flex flex-col items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    disabled={!reachable || current}
                    onClick={() => goToStep(n)}
                    aria-current={current ? "step" : undefined}
                    aria-label={`${ur ? "مرحلہ" : "Step"} ${n}: ${label}`}
                    className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition shrink-0 ${reachable && !current ? "cursor-pointer hover:scale-105" : ""} ${current ? "text-white shadow-lift" : completed ? "text-white" : "bg-white text-[#64748B]"}`}
                    style={current
                      ? { backgroundColor: NAVY, borderColor: TEAL, boxShadow: `0 0 0 4px ${TEAL}33` }
                      : completed
                        ? { backgroundColor: TEAL, borderColor: TEAL }
                        : { borderColor: "#CBD5E1" }}
                  >
                    {completed ? <IconCheck className="w-[18px] h-[18px]" /> : n}
                  </button>
                  <span className={`hidden md:block text-[11px] leading-tight text-center max-w-[110px] ${current ? "font-bold text-[#102A43]" : completed ? "font-semibold" : "text-[#64748B]"}`} style={completed ? { color: TEAL } : undefined}>
                    {label}
                  </span>
                </div>
                {n < 6 && (
                  <div className="flex-1 h-1 rounded-full bg-slate-200 mx-1.5 mt-4 md:mt-5 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: n < step ? "100%" : "0%", backgroundColor: TEAL }} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%`, background: `linear-gradient(90deg, ${NAVY}, ${TEAL})` }} />
        </div>
        <p className="mt-2 text-sm font-semibold text-[#102A43] md:hidden">{stepLabels[step - 1]}</p>
      </div>

      {/* Step card */}
      <section className="fb-card overflow-hidden">
        <header className="flex items-center gap-3 px-5 py-4 border-b border-slate-100" style={{ background: "linear-gradient(90deg, #EEF6FF, #ECFDF5)" }}>
          <span className="w-10 h-10 rounded-xl bg-white shadow-card flex items-center justify-center shrink-0" style={{ color: TEAL }}>{stepIcons[step - 1]}</span>
          <div>
            <h2 className="font-bold text-[#102A43] leading-tight text-lg">{stepLabels[step - 1]}</h2>
            <p className="text-xs text-[#64748B]">
              {step === 1 && "Names help matching most — father name carries strong weight"}
              {step === 2 && "Descriptions help reviewers tell similar cases apart"}
              {step === 3 && (kind === "missing" ? "When and how did the person go missing?" : "When and how was the person found?")}
              {step === 4 && "More specific locations (tehsil, city, village) give stronger matching evidence"}
              {step === 5 && "Kept private — never shown in public search results"}
              {step === 6 && "Check everything, then submit — matching runs immediately"}
            </p>
          </div>
        </header>

        <div className="p-5 grid gap-4">
          {step === 1 && (
            <div className="grid md:grid-cols-2 gap-4">
              <Field label={`${t("fullName")} ${kind === "found" ? "(if known)" : ""}`} error={errors.full_name?.message}>
                <input dir="auto" className={inputCls} disabled={nameStatus === "unknown" || nameStatus === "not_available"} placeholder="e.g. Ahmad Khan / احمد خان" {...register("full_name")} />
              </Field>
              <StatusControl label="Name status" value={nameStatus} onChange={(v) => setValue("name_status", v, { shouldValidate: true })} />
              <Field label={t("fatherName")}>
                <input dir="auto" className={inputCls} disabled={fatherStatus === "unknown" || fatherStatus === "not_available"} {...register("father_name")} />
              </Field>
              <StatusControl label="Father name status" value={fatherStatus} onChange={(v) => setValue("father_status", v, { shouldValidate: true })} />
              <Field label={t("motherName")}><input dir="auto" className={inputCls} {...register("mother_name")} /></Field>
              <div>
                <span className="block text-sm font-semibold text-[#102A43] mb-1.5">Gender</span>
                <input type="hidden" {...register("gender")} />
                <div className="flex flex-wrap gap-2" role="group" aria-label="Gender">
                  {genderOptions.map((o) => (
                    <button key={o.v} type="button" aria-pressed={gender === o.v}
                      onClick={() => setValue("gender", o.v, { shouldValidate: true, shouldDirty: true })}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition ${gender === o.v ? "text-white shadow-card" : "bg-white text-[#1F2937] hover:border-[#0F9D8A]"}`}
                      style={gender === o.v ? { backgroundColor: TEAL, borderColor: TEAL } : { borderColor: "#CBD5E1" }}>
                      {o.label}
                    </button>
                  ))}
                </div>
                {errors.gender && <span className="text-red-700 text-sm font-medium block mt-1">{errors.gender.message}</span>}
              </div>
              <Field label={t("age")} error={errors.estimated_age?.message}>
                <input type="number" min={0} max={120} className={inputCls} disabled={ageStatus === "unknown" || ageStatus === "not_available"} {...register("estimated_age")} />
              </Field>
              <StatusControl label="Age status" value={ageStatus} onChange={(v) => setValue("age_status", v, { shouldValidate: true })} />
              <Field label="Date of Birth"><input type="date" className={inputCls} {...register("date_of_birth")} /></Field>
              <Field label="Nationality"><input className={inputCls} {...register("nationality")} /></Field>
              <Field label="Marital Status"><input className={inputCls} {...register("marital_status")} /></Field>
              <Field label="Other Known Names / Nicknames"><input dir="auto" className={inputCls} {...register("nicknames")} /></Field>
            </div>
          )}

          {step === 2 && (
            <>
              <div className="grid md:grid-cols-3 gap-4">
                <Field label="Hair Colour"><input className={inputCls} {...register("hair_colour")} /></Field>
                <Field label="Hair Description"><input className={inputCls} {...register("hair_description")} /></Field>
                <Field label="Eye Colour"><input className={inputCls} {...register("eye_colour")} /></Field>
                <Field label="Skin Tone"><input className={inputCls} {...register("skin_tone")} /></Field>
                <Field label="Identification Marks"><input dir="auto" className={inputCls} {...register("identifying_marks")} /></Field>
                <Field label="Clothing Description"><input dir="auto" className={inputCls} {...register("clothing")} /></Field>
              </div>
              <Field label="Other Physical Description"><textarea dir="auto" className={inputCls} rows={2} {...register("other_physical")} /></Field>
              <Field label="Description"><textarea dir="auto" className={inputCls} rows={3} {...register("description")} /></Field>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid md:grid-cols-2 gap-4">
                <Field label={kind === "missing" ? "Missing Date" : "Found Date"} error={errors.event_date?.message}><input type="date" className={inputCls} {...register("event_date")} /></Field>
                {kind === "found" && (
                  <Field label="Finder Type"><select className={inputCls} {...register("finder_type")}>
                    <option>Ordinary Citizen</option><option>Police</option><option>Hospital</option><option>Orphanage</option><option>Shelter Home</option><option>Authorized Organization</option><option>Other</option></select></Field>
                )}
              </div>
              <Field label="Circumstances"><textarea dir="auto" className={inputCls} rows={3} {...register("circumstances")} /></Field>
              {kind === "found" && (
                <div className="grid md:grid-cols-3 gap-4">
                  <Field label="Current Safety Status"><input className={inputCls} {...register("current_safety_status")} /></Field>
                  <Field label="Care Arrangement"><input className={inputCls} {...register("care_arrangement")} /></Field>
                  <Field label="General Care Location (area only)" hint="Exact shelter/hospital locations are never public"><input className={inputCls} {...register("general_care_location")} /></Field>
                </div>
              )}
              <Field label="Safety information (private)" hint="Anything reviewers should know about safety — never shown publicly">
                <textarea dir="auto" className={inputCls} rows={2} {...register("safety_info")} />
              </Field>
            </>
          )}

          {step === 4 && (
            <>
              <p className="text-sm text-[#64748B] flex items-start gap-2">
                <IconPin className="w-4 h-4 shrink-0 mt-0.5" />
                {ur ? "جتنا مخصوص مقام ہوگا، میل اتنا ہی مضبوط ہوگا۔" : "The more specific the location, the stronger the matching. Fill in as many levels as you know — village and union council help most."}
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                <Field label={t("province")}><input className={inputCls} {...register("province")} /></Field>
                <Field label={t("district")}><input className={inputCls} {...register("district")} /></Field>
                <Field label="Tehsil"><input className={inputCls} {...register("tehsil")} /></Field>
                <Field label={t("city")}><input className={inputCls} {...register("city")} /></Field>
                <Field label="Town"><input className={inputCls} {...register("town")} /></Field>
                <Field label="Village"><input className={inputCls} {...register("village")} /></Field>
                <Field label="Union Council"><input className={inputCls} {...register("union_council")} /></Field>
                {kind === "missing" && (
                  <Field label="General Last-Seen Location"><input dir="auto" className={inputCls} {...register("last_seen_location")} /></Field>
                )}
              </div>
              <Field label="Location Detail" hint={kind === "missing" ? "Street, landmark or area detail — exact private addresses are never public" : "Street, landmark or area detail"}>
                <textarea dir="auto" className={inputCls} rows={2} {...register("location_detail")} />
              </Field>
            </>
          )}

          {step === 5 && (
            <>
              <div className="grid md:grid-cols-3 gap-4">
                <Field label={kind === "missing" ? "Reporter Full Name" : "Finder Full Name"}><input className={inputCls} {...register("reporter_name")} /></Field>
                <Field label={kind === "missing" ? "Relationship to the person" : "Relationship / how you found them"}><input className={inputCls} {...register("reporter_relationship")} /></Field>
                <Field label="Preferred Contact Method"><input className={inputCls} {...register("preferred_contact_method")} /></Field>
                <Field label="Primary Mobile Number" error={errors.primary_mobile?.message}><input className={inputCls} placeholder="03xx-xxxxxxx" {...register("primary_mobile")} /></Field>
                <Field label="Alternative Mobile"><input className={inputCls} {...register("alternative_mobile")} /></Field>
                <Field label="Email (optional)"><input className={inputCls} {...register("contact_email")} /></Field>
              </div>
              <Field label="Additional Details"><textarea dir="auto" className={inputCls} rows={2} {...register("additional_details")} /></Field>
            </>
          )}

          {step === 6 && (
            <>
              <div className="flex gap-3 rounded-2xl border p-4 text-sm" style={{ backgroundColor: "#EEF6FF", borderColor: "#BFDBFE", color: NAVY }}>
                <IconShield className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="leading-relaxed">Contact numbers stay private and are verified manually by an administrator (no OTP). Only an authorized human reviewer can confirm a match — please review your information below before submitting.</p>
              </div>
              <div className="grid gap-4">
                {reviewGroups.map((g) => (
                  <div key={g.step} className="rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#F7F9FC] border-b border-slate-200">
                      <h3 className="font-bold text-[#102A43] text-sm">{g.step}. {stepLabels[g.step - 1]}</h3>
                      <button type="button" onClick={() => goToStep(g.step)} className="text-sm font-semibold hover:underline" style={{ color: "#2563EB" }}>
                        {ur ? "ترمیم" : "Edit"}
                      </button>
                    </div>
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 px-4 py-3">
                      {g.rows.map(([k, v]) => (
                        <div key={k} className="flex flex-col">
                          <dt className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">{k}</dt>
                          <dd dir="auto" className="text-sm font-medium text-[#1F2937] leading-relaxed">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <div className="grid gap-3">
                <h3 className="font-bold text-[#102A43] flex items-center gap-2"><IconCheck className="w-5 h-5" /> Consent &amp; Declaration</h3>
                <label className="flex gap-3 items-start text-[#1F2937] bg-[#F7F9FC] rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:border-[#0F9D8A] transition">
                  <input type="checkbox" className="mt-1 w-4 h-4 accent-[#0F9D8A]" {...register("consent_given")} />
                  <span>I consent to FindBack Pakistan storing this information for matching and authorized review. {errors.consent_given && <span className="text-red-700 font-medium block mt-0.5">{errors.consent_given.message}</span>}</span>
                </label>
                <label className="flex gap-3 items-start text-[#1F2937] bg-[#F7F9FC] rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:border-[#0F9D8A] transition">
                  <input type="checkbox" className="mt-1 w-4 h-4 accent-[#0F9D8A]" {...register("accuracy_declaration")} />
                  <span>I declare this information is accurate to the best of my knowledge. {errors.accuracy_declaration && <span className="text-red-700 font-medium block mt-0.5">{errors.accuracy_declaration.message}</span>}</span>
                </label>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Sticky action bar */}
      <div className="sticky bottom-3 z-20">
        <div className="fb-card shadow-lift px-4 py-3 flex flex-wrap items-center gap-2.5">
          <p className="text-sm font-semibold text-[#102A43] me-auto">
            {ur ? `مرحلہ ${step} از 6` : `Step ${step} of 6`}
            {draftSavedAt && <span className="block sm:inline sm:ms-2 text-xs font-medium" style={{ color: TEAL }}>{ur ? `مسودہ محفوظ ${draftSavedAt}` : `Draft saved ${draftSavedAt}`}</span>}
          </p>
          <button type="button" className={btnGhost} disabled={step === 1 || busy} onClick={() => goToStep(Math.max(1, step - 1))}>
            {ur ? "پچھلا" : "Previous"}
          </button>
          <button type="button" className={btnGhost} disabled={busy} onClick={saveDraft}>
            {ur ? "مسودہ محفوظ کریں" : "Save Draft"}
          </button>
          {step < 6 ? (
            <button type="button" className={btnCls + " px-6"} disabled={busy} onClick={nextStep}>
              {step === 5 ? (ur ? "اگلا: جائزہ" : "Next: Review") : (ur ? "اگلا" : "Next")}
            </button>
          ) : (
            <button type="submit" className={btnCls + " px-7 py-3 text-base"} disabled={busy}>
              {busy ? <><Spinner /> {t("loading")}</> : (ur ? "جمع کریں" : t("submit"))}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
