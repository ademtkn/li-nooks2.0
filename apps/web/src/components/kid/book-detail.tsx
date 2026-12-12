"use client";

import { useI18n } from "@/i18n/client";
import { localeNames } from "@/i18n/config";
import { USE_API } from "@/lib/kid-api-config";
import { quizText } from "@/lib/quiz-copy";
import { studentText } from "@/lib/student-copy";
import type { BookDetail } from "@linooks/contracts";
import { Badge, Button, Card } from "@linooks/ui/components";
import Link from "next/link";
import { ApiSessionControls } from "./api-session";
import { StoryIcon } from "./kid-icons";
import { KidShell } from "./kid-shell";
import { useFavorites } from "./student-hooks";

export function BookDetailScreen({ book }: { book: BookDetail }) {
  const { t, locale } = useI18n();
  const favorites = useFavorites();
  const favorite = favorites.has(book.id);
  return (
    <KidShell path={`/kid/book/${book.id}`}>
      <ApiSessionControls />
      <div className="mx-auto grid max-w-5xl gap-8 py-3 sm:py-7 md:grid-cols-[280px_1fr] md:items-start md:gap-12">
        <div data-theme="light" className="kid-card mx-auto w-48 p-4 sm:w-60 md:w-full">
          <img
            src={book.coverUrl}
            alt=""
            width={300}
            height={400}
            className="aspect-[3/4] w-full rounded-[20px] object-cover"
          />
        </div>
        <div>
          <Badge tone="info">
            <StoryIcon kind="book" className="h-4 w-4" />
            {t("kidFlow.level", { level: book.levelCode })}
          </Badge>
          <h1
            lang={book.languageCode}
            className="mt-4 text-4xl font-black leading-tight sm:text-5xl"
          >
            {book.title}
          </h1>
          <div className="mt-5 flex flex-wrap gap-2 text-sm font-extrabold">
            <span
              data-theme="light"
              className="rounded-pill bg-[var(--lk-surface)] px-4 py-2 text-[var(--lk-muted)]"
            >
              {t("kidFlow.minutes", { minutes: book.readMinutes })}
            </span>
            <span
              data-theme="light"
              className="rounded-pill bg-[var(--lk-surface)] px-4 py-2 text-[var(--lk-muted)]"
            >
              {t("kidFlow.language")}:{" "}
              <span lang={book.languageCode}>{localeNames[book.languageCode]}</span>
            </span>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild variant="gold" size="lg" className="w-full whitespace-normal sm:w-auto">
              <Link href={`/kid/reader/${book.id}`}>
                {t("kidFlow.readBook")}
                <StoryIcon kind="arrow" className="h-5 w-5" />
              </Link>
            </Button>
            <Button
              variant="sky"
              className="w-full whitespace-normal sm:w-auto"
              aria-pressed={favorite}
              onClick={() => favorites.toggle(book.id)}
            >
              {studentText(locale, favorite ? "favoriteRemove" : "favoriteAdd", {
                title: book.title,
              })}
            </Button>
          </div>
          <Card data-theme="light" className="kid-card mt-8 p-5 sm:p-6">
            <h2 className="text-xl font-black">{t("kidFlow.about")}</h2>
            <p className="mt-3 text-base leading-relaxed">{book.description?.[locale]}</p>
          </Card>
          {book.hasQuiz && (
            <Card
              data-theme="light"
              className="kid-card mt-4 flex flex-wrap items-center gap-4 p-5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--lk-surface-muted)] text-[var(--lk-accent)]">
                <StoryIcon kind="spark" className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-extrabold">{quizText(locale, "quizLabel")}</h2>
                <p className="mt-1 text-sm text-[var(--lk-muted)]">
                  {quizText(locale, "questionTotal", { count: book.quiz?.questionCount ?? 0 })}
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="min-h-touch whitespace-normal">
                <Link href={`/kid/quiz/${book.id}`}>
                  {quizText(locale, USE_API ? "quizLabel" : "goQuiz")}
                </Link>
              </Button>
            </Card>
          )}
        </div>
      </div>
    </KidShell>
  );
}
