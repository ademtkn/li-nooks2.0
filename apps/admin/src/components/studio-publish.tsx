"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StudioForm } from "@/lib/book-form";
import { cn } from "@/lib/cn";
import { publicationChecks } from "@/lib/studio-preflight";
import type { BookStatus } from "@linooks/contracts";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { useState } from "react";

const STATUSES: { id: BookStatus; label: string; detail: string }[] = [
  { id: "draft", label: "Taslak", detail: "Hazırlamaya devam edin" },
  { id: "published", label: "Yayında", detail: "Demo katalogda gösterin" },
  { id: "archived", label: "Arşiv", detail: "Aktif katalogdan kaldırın" },
];

export function StudioPublish({
  form,
  bookId,
  bookErrors,
  onStatus,
  onPublishAt,
  onPublish,
}: {
  form: StudioForm;
  bookId: number;
  bookErrors: Record<string, string>;
  onStatus: (status: BookStatus) => void;
  onPublishAt: (value: string) => void;
  onPublish: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const checks = publicationChecks(form, bookId);
  const blockers = checks.filter((check) => check.blocking && !check.ok);
  const label =
    form.status === "published"
      ? "Yayınla"
      : form.status === "archived"
        ? "Arşive taşı"
        : "Taslak olarak kaydet";
  return (
    <div className="space-y-7">
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-slate-50 text-brand-accent">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Son kontrol</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            İçerik durumunu seçin ve hazırlık kontrolünü gözden geçirin. İşlem yalnızca bu
            tarayıcıdaki demo kataloğu günceller.
          </p>
        </div>
      </div>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
        <section aria-label="Yayın öncesi kontroller" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Hazırlık listesi</h3>
            <Badge tone={blockers.length === 0 ? "good" : "warn"}>
              {blockers.length === 0 ? "Kontroller tamam" : `${blockers.length} eksik`}
            </Badge>
          </div>
          <ul className="space-y-3">
            {checks.map((check) => (
              <li
                key={check.key}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 p-4"
              >
                {check.ok ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-accent" />
                ) : (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-danger" />
                )}
                <div>
                  <p className="text-sm font-semibold">{check.label}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{check.detail}</p>
                  {!check.ok && (
                    <p className="mt-1 text-xs font-semibold text-brand-danger">
                      Adım {check.step} içinde tamamlayın.
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {Object.keys(bookErrors).length > 0 && (
            <p role="alert" className="text-sm text-brand-danger">
              Genel bilgilerdeki işaretli alanları düzeltin.
            </p>
          )}
        </section>
        <div className="space-y-6 rounded-2xl bg-slate-50 p-5">
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">Katalog durumu</legend>
            {STATUSES.map((item) => (
              <label
                key={item.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3",
                  form.status === item.id ? "border-brand-accent" : "border-slate-200",
                )}
              >
                <input
                  className="mt-1"
                  type="radio"
                  name="publication-status"
                  value={item.id}
                  checked={form.status === item.id}
                  onChange={() => onStatus(item.id)}
                />
                <span>
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="block text-xs text-slate-500">{item.detail}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block space-y-2 text-sm">
            <span className="font-medium">Planlı tarih notu</span>
            <input
              type="datetime-local"
              aria-label="Planlı yayın tarihi"
              className="w-full rounded-xl border border-slate-200 bg-white px-3"
              value={form.publishAt}
              onChange={(event) => onPublishAt(event.target.value)}
            />
            <span className="block text-xs leading-5 text-slate-500">
              Bu tarih yalnızca taslak notudur. Otomatik yayın zamanlayıcısı bağlı değildir.
            </span>
          </label>
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              if (form.status === "published" && blockers.length > 0) {
                onPublish();
                return;
              }
              setConfirm(true);
            }}
          >
            {label}
          </Button>
          <p className="text-xs leading-5 text-slate-500">
            Bu işlem yalnızca demo kataloğu günceller; canlı yayın veya ücretli işlem yapılmaz.
          </p>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title={
          form.status === "published"
            ? "Demo katalogda yayınlansın mı?"
            : "Katalog kaydı güncellensin mi?"
        }
        body={`«${form.title.trim()}» yalnız bu tarayıcıda güncellenir. Canlı platform etkilenmez.`}
        confirmLabel={label}
        onConfirm={() => {
          setConfirm(false);
          onPublish();
        }}
        onClose={() => setConfirm(false)}
      />
    </div>
  );
}
