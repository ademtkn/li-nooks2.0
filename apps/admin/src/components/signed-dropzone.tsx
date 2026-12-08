"use client";

import { cn } from "@/lib/cn";
import { type UploadTicket, requestSignedUpload } from "@/mocks/uploads";
import { type ChangeEvent, useState } from "react";

export function SignedDropzone({
  label,
  hint,
  accept,
  onSigned,
  compact = false,
}: {
  label: string;
  hint: string;
  accept: string;
  onSigned: (ticket: UploadTicket, file: File) => void;
  compact?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(true);
    setError(null);
    try {
      const ticket = await requestSignedUpload({
        name: file.name,
        type: file.type,
        size: file.size,
      });
      onSigned(ticket, file);
    } catch {
      setError("İmzalı adres alınamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-card border border-dashed border-slate-300 bg-slate-50 text-center hover:border-brand-accent",
        compact ? "px-3 py-3" : "px-4 py-8",
      )}
    >
      <span className="text-sm font-medium text-brand-text">{label}</span>
      <span className="max-w-md text-xs text-slate-500">{hint}</span>
      <input className="sr-only" type="file" accept={accept} onChange={onChange} />
      {pending ? <span className="text-xs text-slate-600">İmzalı adres hazırlanıyor…</span> : null}
      {error ? <span className="text-xs text-brand-danger">{error}</span> : null}
    </label>
  );
}
