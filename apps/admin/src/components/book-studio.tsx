"use client";

import { PageHeader } from "@/components/page-header";
import { SignedDropzone } from "@/components/signed-dropzone";
import { StudioAudio } from "@/components/studio-audio";
import { StudioPages } from "@/components/studio-pages";
import { StudioPublish } from "@/components/studio-publish";
import { StudioQuiz } from "@/components/studio-quiz";
import { StudioTtsPanel } from "@/components/studio-tts-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  type PageAudio,
  type StudioForm,
  collectErrors,
  collectQuizErrors,
  emptyForm,
  formFromBook,
  toLibraryBook,
} from "@/lib/book-form";
import { cn } from "@/lib/cn";
import { bookStatusLabel, bookStatusTone, formatDate, nowOffset } from "@/lib/format";
import { useLibrary } from "@/lib/library";
import type { LibraryBook } from "@/lib/library-types";
import {
  type StudioPersisted,
  type StudioStep,
  draftKey,
  readDraft,
  writeDraft,
} from "@/lib/studio-draft";
import { publicationBlockers } from "@/lib/studio-preflight";
import { authors, categories, languages, levels, publishers, topics } from "@/mocks/fixtures";
import type { UploadTicket } from "@/mocks/uploads";
import type { Category, Locale } from "@linooks/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

const STEPS: { id: StudioStep; title: string; hint: string }[] = [
  { id: 1, title: "Genel Bilgiler", hint: "Zorunlu alanlar" },
  { id: 2, title: "Sayfalar", hint: "Sıra ve metin" },
  { id: 3, title: "Ses", hint: "Yükle veya TTS" },
  { id: 4, title: "Quiz", hint: "En fazla 20 soru" },
  { id: 5, title: "Yayınla", hint: "Kontrol ve kayıt" },
];

const LOCALES: { id: Locale; label: string }[] = [
  { id: "ky", label: "Кыргызча" },
  { id: "ru", label: "Русский" },
  { id: "en", label: "English" },
];

const fieldClass =
  "flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-brand-text";

function categoryLabel(category: Category) {
  return category.title.ky || category.title.en || category.title.ru || "Kategori";
}

export function BookStudio({ book }: { book?: LibraryBook }) {
  const router = useRouter();
  const library = useLibrary();
  const [step, setStep] = useState<StudioStep>(1);
  const [form, setForm] = useState<StudioForm>(() => (book ? formFromBook(book) : emptyForm()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [assignedId, setAssignedId] = useState<number | null>(book?.id ?? null);
  const [locale, setLocale] = useState<Locale>("ky");
  const [categoryDraft, setCategoryDraft] = useState("");
  const [topicDraft, setTopicDraft] = useState("");
  const [coverPreview, setCoverPreview] = useState<string | null>(book?.coverUrl ?? null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [quizAlert, setQuizAlert] = useState(false);
  const loadedFor = useRef<number | "new" | null>(null);
  const stepContent = useRef<HTMLElement>(null);
  const previousStep = useRef<StudioStep>(step);

  useEffect(() => {
    if (previousStep.current !== step) stepContent.current?.focus();
    previousStep.current = step;
  }, [step]);

  useEffect(() => {
    if (!library.ready) return;
    const token = book?.id ?? "new";
    if (loadedFor.current === token) return;
    loadedFor.current = token;
    const saved = readDraft(draftKey(book?.id));
    if (saved) {
      const listWon = Boolean(book && saved.savedAt && book.updatedAt > saved.savedAt);
      setForm(listWon && book ? { ...saved.form, status: book.status } : saved.form);
      setStep(saved.step);
      setNotice(saved.savedAt ? `Taslak açıldı · ${formatDate(saved.savedAt)}` : "Taslak açıldı.");
    }
    setReady(true);
  }, [library.ready, book]);

  useEffect(() => {
    if (!ready) return;
    const handle = window.setTimeout(() => {
      writeDraft(draftKey(book?.id ?? assignedId ?? undefined), snapshot(step, form));
    }, 400);
    return () => window.clearTimeout(handle);
  }, [form, step, ready, book?.id, assignedId]);

  function snapshot(nextStep: StudioStep, nextForm: StudioForm): StudioPersisted {
    return { step: nextStep, form: nextForm, savedAt: nowOffset() };
  }

  function remember(nextStep: StudioStep, message: string) {
    const wrote = writeDraft(
      draftKey(book?.id ?? assignedId ?? undefined),
      snapshot(nextStep, form),
    );
    setNotice(wrote ? message : "Taslak sığmadı. Bu tarayıcının kaydı dolu.");
  }

  function go(next: StudioStep) {
    if (step === 1 && next > 1) {
      const nextErrors = collectErrors(form);
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setNotice("Adım 1'deki kırmızı alanları düzeltin.");
        return;
      }
    }
    if (next === 5 && step !== 5 && form.quiz.questions.length > 0) {
      const quizErrors = collectQuizErrors(form.quiz, book?.id ?? assignedId ?? 1);
      if (Object.keys(quizErrors).length > 0) {
        setQuizAlert(true);
        setStep(4);
        remember(4, "Quiz hatalarını düzeltin.");
        return;
      }
    }
    setErrors({});
    setQuizAlert(false);
    setStep(next);
    remember(next, "Taslak kaydedildi.");
  }

  function saveCatalog(message = "Taslak kaydedildi.", selectedStatus = false) {
    const id =
      book?.id ?? assignedId ?? library.books.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const nextForm = selectedStatus ? form : { ...form, status: "draft" as const };
    const wrote = writeDraft(
      draftKey(book?.id ?? assignedId ?? undefined),
      snapshot(step, nextForm),
    );
    const bookErrors = collectErrors(nextForm);
    const quizErrors = collectQuizErrors(nextForm.quiz, id);
    if (nextForm.status === "published") {
      const blockers = publicationBlockers(nextForm, id);
      if (blockers.length > 0) {
        setNotice(blockers[0].detail);
        setErrors(bookErrors);
        setQuizAlert(true);
        return;
      }
    }
    if (Object.keys(bookErrors).length > 0 || Object.keys(quizErrors).length > 0) {
      setErrors(bookErrors);
      setQuizAlert(true);
      setNotice(
        wrote
          ? "Taslak bu tarayıcıya yazıldı. Kırmızı alanları düzeltin."
          : "Taslak sığmadı. Bu tarayıcının kaydı dolu.",
      );
      return;
    }
    const previous = book ?? library.books.find((item) => item.id === id) ?? null;
    const next = toLibraryBook(nextForm, id, previous);
    if (!next) {
      setErrors(collectErrors(form));
      setQuizAlert(true);
      setNotice("Taslak bu tarayıcıya yazıldı. Listeye almak için kırmızı alanları düzeltin.");
      return;
    }
    library.upsert(next);
    writeDraft(draftKey(next.id), snapshot(step, nextForm));
    setForm(nextForm);
    setAssignedId(next.id);
    setErrors({});
    setQuizAlert(false);
    setNotice(message);
    if (!book) {
      try {
        localStorage.removeItem(draftKey());
      } catch {
        /* The editor still works without storage. */
      }
      router.replace(`/books/${next.id}/edit`);
    }
  }

  function setAudioUrl(pageId: string, url: string) {
    setAudioUrls((current) => {
      const previous = current[pageId];
      if (previous && previous !== url && previous.startsWith("blob:")) {
        URL.revokeObjectURL(previous);
      }
      if (!url) {
        if (!previous) return current;
        const next = { ...current };
        delete next[pageId];
        return next;
      }
      return { ...current, [pageId]: url };
    });
  }

  function setPageAudio(pageId: string, audio: PageAudio) {
    setForm((current) => ({
      ...current,
      pages: current.pages.map((page) => (page.id === pageId ? { ...page, audio } : page)),
    }));
  }

  function finishTts(pageId: string, assetKey: string) {
    setForm((current) => ({
      ...current,
      pages: current.pages.map((page) =>
        page.id === pageId && page.audio?.assetKey === assetKey && page.audio.ttsStatus === "queued"
          ? { ...page, audio: { ...page.audio, ttsStatus: "ready" } }
          : page,
      ),
    }));
  }

  function setAudioDuration(pageId: string, assetKey: string, durationLabel: string) {
    setForm((current) => ({
      ...current,
      pages: current.pages.map((page) =>
        page.id === pageId && page.audio?.assetKey === assetKey
          ? { ...page, audio: { ...page.audio, durationLabel } }
          : page,
      ),
    }));
  }

  function patch(partial: Partial<StudioForm>, ...clear: string[]) {
    setForm((current) => ({ ...current, ...partial }));
    if (clear.length === 0) return;
    setErrors((current) => {
      const next = { ...current };
      for (const key of clear) delete next[key];
      return next;
    });
  }

  const allCategories = [...categories, ...form.extraCategories];
  const allTopics = [...topics, ...form.extraTopics];

  function addCategory() {
    const name = categoryDraft.trim();
    if (!name) return;
    if (form.categoryIds.length >= 10) {
      setErrors((current) => ({ ...current, categoryIds: "En fazla 10 kategori seçilebilir." }));
      return;
    }
    const id = Math.max(0, ...allCategories.map((item) => item.id)) + 1;
    const created = {
      id,
      title: { ky: name, ru: name, en: name },
      iconUrl: null,
      order: 99,
    } satisfies Category;
    patch(
      {
        extraCategories: [...form.extraCategories, created],
        categoryIds: [...form.categoryIds, id],
      },
      "categoryIds",
    );
    setCategoryDraft("");
  }

  function addTopic() {
    const title = topicDraft.trim();
    if (!title) return;
    if (form.topicIds.length >= 20) {
      setErrors((current) => ({ ...current, topicIds: "En fazla 20 konu seçilebilir." }));
      return;
    }
    const id = Math.max(0, ...allTopics.map((item) => item.id)) + 1;
    patch(
      {
        extraTopics: [...form.extraTopics, { id, title }],
        topicIds: [...form.topicIds, id],
      },
      "topicIds",
    );
    setTopicDraft("");
  }

  function onCover(ticket: UploadTicket, file: File) {
    patch(
      {
        cover: { fileName: ticket.fileName, assetKey: ticket.assetKey, queued: ticket.queued },
      },
      "coverAssetKey",
    );
    setCoverPreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={book ? book.title : "Book Studio"}
        description={
          book
            ? "Kitabınızı beş adımda düzenleyin. Demo taslağı bu tarayıcıda saklanır."
            : "Kitabınızı beş adımda hazırlayın. Demo taslağı bu tarayıcıda saklanır."
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/books">Kitaplar</Link>
            </Button>
            <Badge tone={bookStatusTone(form.status)}>{bookStatusLabel(form.status)}</Badge>
          </>
        }
      />
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <p className="font-medium">KİTAP OLUŞTURMA</p>
          <p>
            Adım {step} / {STEPS.length}
          </p>
        </div>
        <ol className="admin-studio-steps" aria-label="Book Studio adımları">
          {STEPS.map((item) => {
            const current = step === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={current ? "step" : undefined}
                  onClick={() => go(item.id)}
                  className={cn("admin-step")}
                >
                  <span className="block text-xs text-slate-500">Adım {item.id}</span>
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="block text-xs text-slate-500">{item.hint}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <progress
          className="admin-progress"
          value={step}
          max={STEPS.length}
          aria-label="Studio adım ilerlemesi"
        />
      </div>

      {step === 3 && process.env.NEXT_PUBLIC_USE_MOCKS === "false" && <StudioTtsPanel />}

      <form
        method="post"
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          saveCatalog();
        }}
      >
        <section
          ref={stepContent}
          tabIndex={-1}
          aria-label={STEPS[step - 1].title}
          className="admin-card min-w-0 p-5 sm:p-8"
        >
          {step === 1 ? (
            <GeneralStep
              form={form}
              errors={errors}
              categories={allCategories}
              topics={allTopics}
              locale={locale}
              categoryDraft={categoryDraft}
              topicDraft={topicDraft}
              coverPreview={coverPreview}
              onLocale={setLocale}
              onCategoryDraft={setCategoryDraft}
              onTopicDraft={setTopicDraft}
              onAddCategory={addCategory}
              onAddTopic={addTopic}
              onCover={onCover}
              onPatch={patch}
            />
          ) : null}
          {step === 2 ? (
            <div className="space-y-3">
              {book && form.pages.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Katalogda {book.pageCount} sayfa yazılı. Kayıtlı görsel yok. Görsel eklenince
                  sayfa sayısı, eklenenlerin adedi olur.
                </p>
              ) : null}
              <StudioPages
                pages={form.pages}
                previews={previews}
                onPages={(pages) => patch({ pages })}
                onPreview={(id, url) => setPreviews((current) => ({ ...current, [id]: url }))}
                onForget={(id) => {
                  setPreviews((current) => {
                    const next = { ...current };
                    const url = next[id];
                    if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
                    delete next[id];
                    return next;
                  });
                  setAudioUrl(id, "");
                }}
              />
            </div>
          ) : null}
          {step === 3 ? (
            <StudioAudio
              pages={form.pages}
              audioUrls={audioUrls}
              onAudio={setPageAudio}
              onFinish={finishTts}
              onDuration={setAudioDuration}
              onAudioUrl={setAudioUrl}
            />
          ) : null}
          {step === 4 ? (
            <StudioQuiz
              quiz={form.quiz}
              bookId={book?.id ?? assignedId ?? 1}
              showErrors={quizAlert}
              onQuiz={(update) =>
                setForm((current) => ({ ...current, quiz: update(current.quiz) }))
              }
            />
          ) : null}
          {step === 5 ? (
            <StudioPublish
              form={form}
              bookId={book?.id ?? assignedId ?? 1}
              bookErrors={errors}
              onStatus={(status) => patch({ status })}
              onPublishAt={(publishAt) => patch({ publishAt })}
              onPublish={() =>
                saveCatalog("Demo katalog kaydı güncellendi. Canlı yayın yapılmadı.", true)
              }
            />
          ) : null}
        </section>

        <div className="admin-card sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-4 shadow-lg sm:px-6">
          <Button
            type="button"
            variant="outline"
            disabled={step === 1}
            onClick={() => go((step - 1) as StudioStep)}
          >
            Geri
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-slate-500" aria-live="polite">
              {notice}
            </p>
            <Button type="submit" variant="secondary">
              Taslak olarak kaydet
            </Button>
            <Button
              type="button"
              disabled={step === 5}
              onClick={() => go((step + 1) as StudioStep)}
            >
              İleri
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function GeneralStep({
  form,
  errors,
  categories: categoryOptions,
  topics: topicOptions,
  locale,
  categoryDraft,
  topicDraft,
  coverPreview,
  onLocale,
  onCategoryDraft,
  onTopicDraft,
  onAddCategory,
  onAddTopic,
  onCover,
  onPatch,
}: {
  form: StudioForm;
  errors: Record<string, string>;
  categories: Category[];
  topics: { id: number; title: string }[];
  locale: Locale;
  categoryDraft: string;
  topicDraft: string;
  coverPreview: string | null;
  onLocale: (locale: Locale) => void;
  onCategoryDraft: (value: string) => void;
  onTopicDraft: (value: string) => void;
  onAddCategory: () => void;
  onAddTopic: () => void;
  onCover: (ticket: UploadTicket, file: File) => void;
  onPatch: (partial: Partial<StudioForm>, ...clear: string[]) => void;
}) {
  const active = form.status === "published";
  return (
    <div className="space-y-4">
      {Object.keys(errors).length > 0 ? (
        <p className="text-sm text-brand-danger">Kırmızı alanları düzeltin.</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Başlık" error={errors.title}>
          <input
            className={controlClass(errors.title)}
            value={form.title}
            aria-label="Başlık"
            aria-invalid={Boolean(errors.title)}
            onChange={(event) => onPatch({ title: event.target.value }, "title")}
          />
        </Field>
        <Field label="Dil" error={errors.languageId}>
          <select
            className={controlClass(errors.languageId)}
            aria-label="Dil"
            aria-invalid={Boolean(errors.languageId)}
            value={form.languageId ?? ""}
            onChange={(event) => {
              const value = Number(event.target.value);
              onPatch({ languageId: value || null }, "languageId");
            }}
          >
            <option value="">Seçin</option>
            {languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Seviye" error={errors.levelId}>
          <select
            className={controlClass(errors.levelId)}
            aria-label="Seviye"
            aria-invalid={Boolean(errors.levelId)}
            value={form.levelId ?? ""}
            onChange={(event) => {
              const level = levels.find((item) => item.id === Number(event.target.value));
              onPatch(
                {
                  levelId: level?.id ?? null,
                  ageRating: level ? `${level.minAge}–${level.maxAge}` : form.ageRating,
                },
                "levelId",
                "ageRating",
              );
            }}
          >
            <option value="">Seçin</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Yaş grubu" error={errors.ageRating}>
          <input
            className={controlClass(errors.ageRating)}
            value={form.ageRating}
            aria-label="Yaş grubu"
            aria-invalid={Boolean(errors.ageRating)}
            placeholder="6–8"
            onChange={(event) => onPatch({ ageRating: event.target.value }, "ageRating")}
          />
        </Field>
        <Field label="Yazar" error={errors.authorId}>
          <select
            className={controlClass(errors.authorId)}
            aria-label="Yazar"
            value={form.authorId ?? ""}
            onChange={(event) => {
              const value = Number(event.target.value);
              onPatch({ authorId: value || null }, "authorId");
            }}
          >
            <option value="">Yok</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Yayınevi" error={errors.publisher}>
          <input
            className={controlClass(errors.publisher)}
            list="studio-publishers"
            aria-label="Yayınevi"
            value={form.publisher}
            onChange={(event) => onPatch({ publisher: event.target.value }, "publisher")}
          />
          <datalist id="studio-publishers">
            {publishers.map((publisher) => (
              <option key={publisher.id} value={publisher.name} />
            ))}
          </datalist>
        </Field>
        <Field label="Yıl" error={errors.year}>
          <input
            className={controlClass(errors.year)}
            inputMode="numeric"
            aria-label="Yıl"
            aria-invalid={Boolean(errors.year)}
            placeholder="2026"
            value={form.year}
            onChange={(event) => onPatch({ year: event.target.value }, "year")}
          />
        </Field>
        <Field label="Durum">
          <div className="flex h-10 items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={active}
              aria-label="Aktif"
              onClick={() => onPatch({ status: active ? "draft" : "published" })}
              className={cn(
                "relative h-6 w-11 rounded-full transition",
                active ? "bg-brand-success" : "bg-slate-300",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-5 w-5 rounded-full bg-white transition",
                  active ? "left-5" : "left-0.5",
                )}
              />
            </button>
            <span className="text-sm">
              {form.status === "published"
                ? "Aktif · yayında"
                : form.status === "archived"
                  ? "Pasif · arşiv"
                  : "Pasif · taslak"}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={form.status === "archived"}
              onClick={() => onPatch({ status: "archived" })}
            >
              Arşive al
            </Button>
          </div>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kategoriler" error={errors.categoryIds}>
          <ul className="max-h-40 space-y-1 overflow-auto rounded-md border border-slate-200 p-2">
            {categoryOptions.map((category) => (
              <li key={category.id}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.categoryIds.includes(category.id)}
                    onChange={() => {
                      const selected = form.categoryIds.includes(category.id)
                        ? form.categoryIds.filter((id) => id !== category.id)
                        : [...form.categoryIds, category.id].slice(0, 10);
                      onPatch({ categoryIds: selected }, "categoryIds");
                    }}
                  />
                  {categoryLabel(category)}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              className={fieldClass}
              value={categoryDraft}
              aria-label="Yeni kategori"
              placeholder="Hızlı ekle"
              onChange={(event) => onCategoryDraft(event.target.value)}
            />
            <Button type="button" variant="outline" onClick={onAddCategory}>
              Ekle
            </Button>
          </div>
        </Field>
        <Field label="Konular" error={errors.topicIds}>
          <ul className="max-h-40 space-y-1 overflow-auto rounded-md border border-slate-200 p-2">
            {topicOptions.map((topic) => (
              <li key={topic.id}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.topicIds.includes(topic.id)}
                    onChange={() => {
                      const selected = form.topicIds.includes(topic.id)
                        ? form.topicIds.filter((id) => id !== topic.id)
                        : [...form.topicIds, topic.id].slice(0, 20);
                      onPatch({ topicIds: selected }, "topicIds");
                    }}
                  />
                  {topic.title}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              className={fieldClass}
              value={topicDraft}
              aria-label="Yeni konu"
              placeholder="Hızlı ekle"
              onChange={(event) => onTopicDraft(event.target.value)}
            />
            <Button type="button" variant="outline" onClick={onAddTopic}>
              Ekle
            </Button>
          </div>
        </Field>
      </div>

      <Field label="Açıklama" error={errors.description}>
        <div className="flex gap-1">
          {LOCALES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={locale === item.id}
              onClick={() => onLocale(item.id)}
              className={cn(
                "rounded-md px-3 py-1 text-sm",
                locale === item.id ? "bg-brand-dark text-white" : "bg-slate-100 text-brand-text",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <textarea
          rows={4}
          aria-label={`Açıklama ${locale}`}
          className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
          value={form.description[locale]}
          onChange={(event) =>
            onPatch(
              { description: { ...form.description, [locale]: event.target.value } },
              "description",
            )
          }
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <div className="space-y-2">
          <SignedDropzone
            label={form.cover ? form.cover.fileName : "Kapak görseli"}
            hint="Dosya yerel önizlemeye eklenir; bu demoda sunucuya gönderilmez."
            accept="image/*"
            onSigned={onCover}
          />
          <p className="text-xs text-slate-500">
            Önizleme 3:4 çerçevede gösterilir. Otomatik kırpma sonraki sürümde kayda işlenecek;
            dosyanın kendisi şimdilik kırpılmaz.
          </p>
          {form.cover ? (
            <p className="break-all text-xs text-slate-500">
              {form.cover.queued ? "Dosya demo kuyruğunda bekliyor." : "Yerel önizleme hazır."}
            </p>
          ) : null}
        </div>
        <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-100">
          {coverPreview ? (
            <img src={coverPreview} alt="" className="aspect-[3/4] w-full object-cover" />
          ) : (
            <div className="flex aspect-[3/4] items-center justify-center px-2 text-center text-xs text-slate-500">
              Kapak önizlemesi
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error ? <p className="text-xs text-brand-danger">{error}</p> : null}
    </div>
  );
}

function controlClass(invalid?: string) {
  return cn(fieldClass, invalid && "border-brand-danger");
}
