import { useEffect, useState } from "react";
import { api, get, errorText } from "../services/api";
import { ErrorBox, SuccessBox, Spinner } from "./ui";
import { IconCamera, IconEye } from "./icons";

interface PhotoMeta { id: string; content_type: string; size_bytes: number; original_filename: string | null }

export default function PhotoUpload({ kind, caseId }: { kind: string; caseId: string }) {
  const [photos, setPhotos] = useState<PhotoMeta[]>([]);
  const [error, setError] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const load = async () => {
    try { const r = await get<{ items: PhotoMeta[] }>(`/api/cases/${kind}/${caseId}/photos`); setPhotos(r.items); }
    catch { setPhotos([]); }
  };
  useEffect(() => { load(); }, [caseId]);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError(""); setOk("");
    const fd = new FormData(); fd.append("file", file);
    try {
      await api.post(`/api/cases/${kind}/${caseId}/photos`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setOk("Photo stored for authorized viewing. Photos are never used for matching."); await load();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const download = async (p: PhotoMeta) => {
    try {
      const r = await api.get(`/api/photos/${p.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(r.data as Blob);
      window.open(url, "_blank");
    } catch (e) { setError(errorText(e)); }
  };
  return (
    <div className="fb-card p-5 mt-4">
      <h3 className="font-bold text-navy-950 flex items-center gap-2"><IconCamera className="w-5 h-5 text-brand-600" /> Photograph (optional, authorized viewing only)</h3>
      <p className="text-sm text-muted mt-1">JPEG/PNG/WebP, max 5 MB. Photos are never used for matching or facial recognition.</p>
      <ErrorBox text={error} /><SuccessBox text={ok} />
      <label className={`mt-3 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center cursor-pointer transition ${busy ? "border-slate-200 bg-slate-50" : "border-navy-200 bg-navy-50/60 hover:border-brand-500 hover:bg-brand-50"}`}>
        {busy ? <Spinner className="w-6 h-6 text-brand-600" /> : <IconCamera className="w-7 h-7 text-navy-500" />}
        <span className="text-sm font-semibold text-navy-900">{busy ? "Uploading…" : "Choose a photo to upload"}</span>
        <span className="text-xs text-slate-500">Only authorized users can view uploaded photos</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
          onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <ul className="mt-3 grid gap-2">
        {photos.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 text-sm text-slate-800 bg-page border border-line rounded-xl px-3.5 py-2.5">
            <span className="truncate">{p.original_filename || p.id} <span className="text-slate-500">({Math.round((p.size_bytes || 0) / 1024)} KB)</span></span>
            <button className="inline-flex items-center gap-1.5 text-brand-700 font-semibold hover:underline shrink-0" onClick={() => download(p)}>
              <IconEye className="w-4 h-4" /> View
            </button>
          </li>
        ))}
      </ul>
      {photos.length === 0 && <p className="text-sm text-slate-500 mt-2">No photos uploaded.</p>}
    </div>
  );
}
