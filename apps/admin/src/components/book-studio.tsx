"use client";

import { LaterNote, PageHeader } from "@/components/page-header";
import { SignedDropzone } from "@/components/signed-dropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { authors, languages, levels } from "@/mocks/fixtures";
import type { UploadTicket } from "@/mocks/uploads";
import { type ReactNode, useEffect, useState } from "react";

const STEPS = [
  { id: 1, title: "Genel Bilgiler", hint: "BookUpsertRequest" },
  { id: 2, title: "Sayfalar", hint: "Görsel + sıra" },
  { id: 3, title: "Ses", hint: "Dosya + TTS" },
  { id: 4, title: "Quiz", hint: "En fazla 20 soru" },
  { id: 5, title: "Yayınla", hint: "Kontrol" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

type StudioDraft = {
  step: StepId;
  cover: UploadTicket | null;
  pages: UploadTicket[];
  audio: UploadTicket | null;
};

const STORAGE_KEY = "ln_book_studio_draft";
const EMPTY: StudioDraft = { step: 1, cover: null, pages: [], audio: null };

function isStep(value: unknown): value is StepId {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isTicket(value: unknown): value is UploadTicket {
  if (!value || typeof value !== "object") return false;
  const ticket = value as UploadTicket;
  return typeof ticket.assetKey === "string" && typeof ticket.fileName === "string";
}

function readDraft(): StudioDraft | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StudioDraft>;
    if (!isStep(value.step)) return null;
    return {
      step: value.step,
      cover: isTicket(value.cover) ? value.cover : null,
      pages: Array.isArray(value.pages) ? value.pages.filter(isTicket) : [],
      audio: isTicket(value.audio) ? value.audio : null,
    };
  } catch {
    return null;
  }
}

const fieldClass =
  "flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-brand-text disabled:cursor-not-allowed disabled:bg-slate-50";

export function BookStudio() {
  const [draft, setDraft] = useState<StudioDraft>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDraft(readDraft() ?? EMPTY);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, status: "draft" }));
  }, [draft, ready]);

  function go(step: StepId) {
    setDraft((current) => ({ ...current, step }));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Book Studio"
        description="Beş adımlık çerçeve. Alanlar Hafta 2–4'te doldurulacak. Taslak bu tarayıcıda durur."
        actions={<Badge tone="warn">Taslak</Badge>}
      />
      <ol className="grid gap-2 sm:grid-cols-5">
        {STEPS.map((step) => {
          const current = draft.step === step.id;
          return (
            <li key={step.id}>
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                onClick={() => go(step.id)}
                className={cn(
                  "w-full rounded-md border px-3 py-2 text-left",
                  current ? "border-brand-accent bg-white" : "border-slate-200 bg-white/70",
                )}
              >
                <span className="block text-xs text-slate-500">Adım {step.id}</span>
                <span className="block text-sm font-medium">{step.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="rounded-card border border-slate-200 bg-white p-5">
        {draft.step === 1 ? (
          <GeneralStep
            cover={draft.cover}
            onCover={(cover) => setDraft((c) => ({ ...c, cover }))}
          />
        ) : null}
        {draft.step === 2 ? (
          <PagesStep
            pages={draft.pages}
            onAdd={(ticket) => setDraft((c) => ({ ...c, pages: [...c.pages, ticket] }))}
            onMove={(index, direction) =>
              setDraft((current) => {
                const pages = current.pages.slice();
                const target = index + direction;
                const item = pages[index];
                if (!item || target < 0 || target >= pages.length) return current;
                pages.splice(index, 1);
                pages.splice(target, 0, item);
                return { ...current, pages };
              })
            }
            onRemove={(assetKey) =>
              setDraft((current) => ({
                ...current,
                pages: current.pages.filter((page) => page.assetKey !== assetKey),
              }))
            }
          />
        ) : null}
        {draft.step === 3 ? (
          <AudioStep audio={draft.audio} onAudio={(audio) => setDraft((c) => ({ ...c, audio }))} />
        ) : null}
        {draft.step === 4 ? <QuizStep /> : null}
        {draft.step === 5 ? <PublishStep draft={draft} /> : null}
      </section>

      <div className="flex justify-between">
        <Button
          variant="outline"
          disabled={draft.step === 1}
          onClick={() => go((draft.step - 1) as StepId)}
        >
          Geri
        </Button>
        <Button disabled={draft.step === 5} onClick={() => go((draft.step + 1) as StepId)}>
          İleri
        </Button>
      </div>
    </div>
  );
}

function GeneralStep({
  cover,
  onCover,
}: { cover: UploadTicket | null; onCover: (ticket: UploadTicket) => void }) {
  return (
    <div className="space-y-4">
      <LaterNote>Genel alanlar kilitli. Kayıt Hafta 2'de POST /admin/books ile açılır.</LaterNote>
      <fieldset disabled className="grid gap-4 sm:grid-cols-2">
        <Field label="Başlık">
          <input className={fieldClass} placeholder="Hafta 2" />
        </Field>
        <Field label="Dil">
          <select className={fieldClass} defaultValue="">
            <option value="">Seçin</option>
            {languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Seviye">
          <select className={fieldClass} defaultValue="">
            <option value="">Seçin</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Yaş">
          <input className={fieldClass} placeholder="3-5" />
        </Field>
        <Field label="Yazar">
          <select className={fieldClass} defaultValue="">
            <option value="">Seçin</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Yayınevi">
          <input className={fieldClass} placeholder="Hafta 2" />
        </Field>
        <Field label="Yıl">
          <input className={fieldClass} inputMode="numeric" placeholder="2026" />
        </Field>
        <Field label="Seri">
          <input className={fieldClass} placeholder="Hafta 2" />
        </Field>
        <Field label="Kategoriler">
          <input className={fieldClass} placeholder="En fazla 10" />
        </Field>
        <Field label="Konular">
          <input className={fieldClass} placeholder="En fazla 20" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Açıklama (KY / RU / EN)">
            <textarea
              disabled
              rows={3}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              placeholder="Üç dil Hafta 2'de"
            />
          </Field>
        </div>
      </fieldset>
      <SignedDropzone
        label={cover ? cover.fileName : "Kapak görseli"}
        hint="Dosya tarayıcıda kalır. Mock, S3'e imzalı PUT adresi döner ve göndermez."
        accept="image/*"
        onSigned={onCover}
      />
      {cover ? <TicketLine ticket={cover} /> : null}
    </div>
  );
}

function PagesStep({
  pages,
  onAdd,
  onMove,
  onRemove,
}: {
  pages: UploadTicket[];
  onAdd: (ticket: UploadTicket) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (assetKey: string) => void;
}) {
  return (
    <div className="space-y-4">
      <LaterNote>
        Sürükle-bırak sıralama Hafta 2. Şimdilik yukarı ve aşağı. Uç: POST /admin/books/{"{id}"}
        /pages
      </LaterNote>
      <SignedDropzone
        label="Sayfa görseli ekle"
        hint="Her dosya için imzalı adres alınır. 8 MB üstü kuyruk olarak işaretlenir."
        accept="image/*"
        onSigned={onAdd}
      />
      {pages.length === 0 ? (
        <p className="text-sm text-slate-500">Henüz sayfa yok.</p>
      ) : (
        <ol className="space-y-2">
          {pages.map((page, index) => (
            <li
              key={page.assetKey}
              className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2"
            >
              <span className="w-6 text-sm text-slate-500">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{page.fileName}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
              >
                Yukarı
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={index === pages.length - 1}
                onClick={() => onMove(index, 1)}
              >
                Aşağı
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onRemove(page.assetKey)}>
                Sil
              </Button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function AudioStep({
  audio,
  onAudio,
}: { audio: UploadTicket | null; onAudio: (ticket: UploadTicket) => void }) {
  return (
    <div className="space-y-4">
      <LaterNote>TTS kuyruğu Hafta 3. Uç: POST /admin/books/{"{id}"}/pages/tts</LaterNote>
      <SignedDropzone
        label={audio ? audio.fileName : "Ses dosyası"}
        hint="Ses buradan S3 imzalı adrese gidecek. Mock gönderim yapmaz."
        accept="audio/*"
        onSigned={onAudio}
      />
      {audio ? <TicketLine ticket={audio} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium">TTS dili</span>
          <select disabled className={fieldClass} defaultValue="ky">
            <option value="ky">Кыргызча</option>
            <option value="ru">Русский</option>
            <option value="en">English</option>
          </select>
        </label>
        <Button disabled>TTS kuyruğuna al</Button>
      </div>
    </div>
  );
}

function QuizStep() {
  return (
    <div className="space-y-3">
      <LaterNote>Quiz oluşturucu Hafta 4. Sözleşme: QuizUpsertRequest, en fazla 20 soru.</LaterNote>
      <p className="text-sm text-slate-600">Henüz soru yok.</p>
      <Button disabled>Soru ekle</Button>
    </div>
  );
}

function PublishStep({ draft }: { draft: StudioDraft }) {
  const rows = [
    ["Kapak", draft.cover ? draft.cover.assetKey : "Yok"],
    ["Sayfa", String(draft.pages.length)],
    ["Ses", draft.audio ? "Var" : "Yok"],
    ["Quiz", "Hafta 4"],
    ["Durum", "Taslak"],
  ];
  return (
    <div className="space-y-4">
      <LaterNote>Yayın Hafta 4. Uç: POST /admin/books/{"{id}"}/publish</LaterNote>
      <dl className="grid gap-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-md bg-slate-50 px-3 py-2">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="truncate text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Button disabled>Yayınla</Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </div>
  );
}

function TicketLine({ ticket }: { ticket: UploadTicket }) {
  return (
    <p className="break-all text-xs text-slate-500">
      {ticket.queued ? "Kuyruk (mock)" : "İmzalı PUT hazır, gönderilmedi"} · {ticket.assetKey}
    </p>
  );
}
