import React from "react";

export default function StatusCard({ title, value, ok, icon, accent = "brand" }: {
  title: string; value: string; ok: boolean; icon?: React.ReactNode; accent?: "brand" | "navy" | "amber";
}) {
  const chip = accent === "amber" ? "bg-amber-100 text-warning" : accent === "navy" ? "bg-navy-50 text-navy-700" : "bg-brand-50 text-brand-700";
  const bar = accent === "amber" ? "bg-warning" : accent === "navy" ? "bg-navy-900" : "bg-brand-600";
  return (
    <div className="fb-card p-5 hover:shadow-lift transition animate-fadeUp relative overflow-hidden">
      <span className={`absolute inset-y-0 start-0 w-1 ${bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 ps-1">
        <p className="text-sm font-semibold text-muted">{title}</p>
        {icon && <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${chip}`}>{icon}</span>}
      </div>
      <p className={`text-3xl font-extrabold tracking-tight mt-1 ps-1 tabular-nums ${ok ? "text-navy-950" : "text-error"}`}>{value}</p>
    </div>
  );
}
