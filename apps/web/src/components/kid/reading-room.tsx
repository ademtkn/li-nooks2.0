"use client";
import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { readingRoom } from "@/lib/reading-room";
import type { Locale } from "@linooks/contracts";
import { ageGroups } from "@linooks/ui";
import { Badge, Button, Card, Input, Select } from "@linooks/ui/components";
import Link from "next/link";
import { useState } from "react";
import { ApiReadingRoom } from "./api-reading-room";
import { StoryIcon } from "./kid-icons";
import { KidShell } from "./kid-shell";

export function ReadingRoom() {
  return USE_API ? <ApiReadingRoom /> : <PracticeReadingRoom />;
}
function PracticeReadingRoom() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [language, setLanguage] = useState("");
  const [age, setAge] = useState("");
  const [quiz, setQuiz] = useState(false);
  const results = readingRoom(
    { q, language: language ? (language as Locale) : undefined, page: 1, perPage: 100 },
    age || undefined,
    quiz,
  );
  function reset() {
    setQ("");
    setLanguage("");
    setAge("");
    setQuiz(false);
  }
  return (
    <KidShell path="/kid/explore" libraryLink={false}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-widest text-[var(--lk-highlight)]">
            {t("readingRoom.eyebrow")}
          </p>
          <h1 className="text-3xl font-black sm:text-5xl">{t("readingRoom.title")}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--lk-muted)]">
            {t("readingRoom.description")}
          </p>
        </div>
        <Badge tone="info">{t("readingRoom.count", { count: results.meta.total })}</Badge>
      </div>
      <Card data-theme="light" className="kid-card mb-8 p-5 sm:p-6">
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
          <Input
            label={t("readingRoom.search")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={120}
            type="search"
            placeholder={t("readingRoom.placeholder")}
          />
          <Select
            label={t("readingRoom.language")}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={[
              { value: "", label: t("readingRoom.allLanguages") },
              { value: "ky", label: "Кыргызча" },
              { value: "ru", label: "Русский" },
              { value: "en", label: "English" },
            ]}
          />
          <Select
            label={t("readingRoom.age")}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            options={[
              { value: "", label: t("readingRoom.allAges") },
              ...ageGroups.map((value) => ({
                value,
                label: t("home.library.years", { range: value }),
              })),
            ]}
          />
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[var(--lk-control-border)] px-4 text-sm font-extrabold">
            <input
              type="checkbox"
              checked={quiz}
              onChange={(e) => setQuiz(e.target.checked)}
              className="h-5 w-5 accent-[var(--lk-highlight)]"
            />
            {t("readingRoom.withQuiz")}
          </label>
        </div>
      </Card>
      <output className="sr-only">{t("readingRoom.count", { count: results.meta.total })}</output>
      {results.data.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {results.data.map((book) => (
            <li key={book.id}>
              <Link
                href={`/kid/book/${book.id}`}
                data-theme="light"
                className="kid-card group block h-full p-3 transition-transform duration-200 motion-safe:hover:-translate-y-1"
              >
                <img
                  src={book.coverUrl}
                  width={300}
                  height={400}
                  alt=""
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
                <div className="px-1 pb-2">
                  <div className="mt-4 flex items-center justify-between gap-2 text-[10px] font-extrabold tracking-wider text-[var(--lk-muted)]">
                    <span>
                      {book.languageCode.toUpperCase()} · {book.levelCode}
                    </span>
                    {book.hasQuiz && (
                      <StoryIcon kind="spark" className="h-4 w-4 text-[var(--lk-highlight)]" />
                    )}
                  </div>
                  <h2
                    lang={book.languageCode}
                    className="mt-2 min-h-12 text-base font-extrabold leading-snug group-hover:underline"
                  >
                    {book.title}
                  </h2>
                  <p className="mt-3 flex items-center gap-2 text-xs text-[var(--lk-muted)]">
                    <StoryIcon kind="book" className="h-4 w-4" />
                    {t("kidFlow.fourPages")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Card data-theme="light" className="kid-card p-8 text-center">
          <h2 className="text-2xl font-extrabold">{t("readingRoom.empty")}</h2>
          <p className="my-4 text-[var(--lk-muted)]">{t("readingRoom.emptyHelp")}</p>
          <Button variant="gold" onClick={reset}>
            {t("readingRoom.reset")}
          </Button>
        </Card>
      )}
    </KidShell>
  );
}
