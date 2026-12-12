"use client";

import { QueryState } from "@/components/panels/query-state";
import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { quizText } from "@/lib/quiz-copy";
import { readerApi } from "@/lib/reader-api";
import type { BookSummary } from "@linooks/contracts";
import { Badge, Button, Card, Mascot } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import {
  ApiErrorNotice,
  ApiSessionControls,
  ApiSessionGate,
  useKidApiSession,
} from "./api-session";
import { StoryIcon } from "./kid-icons";
import { KidShell } from "./kid-shell";

function BookTile({ book }: { book: BookSummary }) {
  const { t, locale } = useI18n();
  return (
    <li className="w-40 shrink-0 snap-start sm:w-48">
      <Link
        href={`/kid/book/${book.id}`}
        aria-label={t("kidFlow.openBook", { title: book.title })}
        data-theme="light"
        className="kid-card group block min-h-touch p-3 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:-translate-y-1"
      >
        <div className="aspect-[3/4] overflow-hidden rounded-[18px] bg-[var(--lk-surface-muted)]">
          <img
            src={book.coverUrl}
            alt=""
            className="h-full w-full object-cover"
            width={300}
            height={400}
          />
        </div>
        <h3
          className="mt-4 min-h-12 text-base font-extrabold leading-snug group-hover:underline"
          lang={book.languageCode}
        >
          {book.title}
        </h3>
        <p className="mt-2 text-xs font-medium text-[var(--lk-muted)]">
          {t("kidFlow.minutes", { minutes: book.readMinutes })} · {book.languageCode.toUpperCase()}
        </p>
        {book.hasQuiz && (
          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lk-accent)]">
            <StoryIcon kind="spark" className="h-4 w-4" />
            {quizText(locale, "quizLabel")}
          </span>
        )}
      </Link>
    </li>
  );
}

export function KidHome() {
  return (
    <ApiSessionGate path="/kid/home">
      <KidHomeContent />
    </ApiSessionGate>
  );
}
function KidHomeContent() {
  const { t, locale } = useI18n();
  const session = useKidApiSession();
  const home = useQuery({
    queryKey: USE_API
      ? ["connected", session.revision, session.kid?.id, "home", locale]
      : ["demo-reader-home", locale],
    retry: USE_API ? false : 1,
    queryFn: () => readerApi.home({ popular: t("kidHome.popular"), new: t("kidHome.new") }, locale),
  });
  return (
    <KidShell path="/kid/home" libraryLink={false}>
      <ApiSessionControls />
      {USE_API && home.isError ? (
        <ApiErrorNotice
          error={home.error}
          retry={() => {
            void home.refetch();
          }}
        />
      ) : (
        <QueryState query={home}>
          {(data) => (
            <>
              <Card data-theme="light" className="kid-card relative overflow-hidden p-6 sm:p-9">
                <div
                  aria-hidden="true"
                  className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[var(--lk-accent)] opacity-10"
                />
                <div className="relative flex items-center justify-between gap-4 sm:gap-6">
                  <div className="max-w-xl">
                    <Badge tone="info">
                      {USE_API
                        ? kidApiText(locale, "actualLibrary")
                        : quizText(locale, "libraryCount", {
                            count: new Set(
                              data.sections.flatMap((section) =>
                                section.books.map((book) => book.id),
                              ),
                            ).size,
                          })}
                    </Badge>
                    <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">
                      {t("kidHome.greeting", { name: data.greetingName })}
                    </h1>
                    <p className="mt-3 text-base leading-relaxed text-[var(--lk-muted)] sm:text-lg">
                      {quizText(locale, "libraryLead")}
                    </p>
                  </div>
                  <Mascot
                    as={Image}
                    pose="wave"
                    width={256}
                    sizes="128px"
                    className="h-auto w-24 shrink-0 sm:w-44"
                  />
                </div>
                {data.continueReading && (
                  <div className="relative mt-7 flex flex-wrap items-center gap-4 rounded-card border border-[var(--lk-border)] bg-[var(--lk-bg)] p-4 sm:gap-6 sm:p-5">
                    <img
                      src={data.continueReading.coverUrl}
                      alt=""
                      width={90}
                      height={120}
                      className="h-24 w-16 rounded-xl object-cover sm:h-28 sm:w-20"
                    />
                    <div className="min-w-0 flex-1 basis-40">
                      <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--lk-accent)]">
                        {quizText(locale, "featured")}
                      </h2>
                      <p
                        className="mt-1 text-xl font-black sm:text-2xl"
                        lang={data.continueReading.languageCode}
                      >
                        {data.continueReading.title}
                      </p>
                      <p className="mt-2 text-sm text-[var(--lk-muted)]">
                        {t("kidFlow.minutes", { minutes: data.continueReading.readMinutes })}
                      </p>
                    </div>
                    <Button asChild variant="gold" className="w-full whitespace-normal sm:w-auto">
                      <Link href={`/kid/reader/${data.continueReading.id}`}>
                        {t("kidFlow.readBook")}
                        <StoryIcon kind="arrow" className="h-5 w-5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </Card>
              {USE_API && !data.sections.some((section) => section.books.length) && (
                <Card data-theme="light" className="kid-card mt-6 p-6 text-center">
                  {kidApiText(locale, "empty")}
                </Card>
              )}
              {data.sections.map((section) => (
                <section key={section.id} className="mt-10" aria-labelledby={`shelf-${section.id}`}>
                  <h2
                    id={`shelf-${section.id}`}
                    className="mb-5 text-2xl font-extrabold sm:text-3xl"
                  >
                    {section.title}
                  </h2>
                  <ul
                    aria-label={quizText(locale, "shelfLabel", { title: section.title })}
                    className="flex snap-x gap-4 overflow-x-auto px-1 pb-4 pt-2 sm:gap-5"
                  >
                    {section.books.map((book) => (
                      <BookTile key={book.id} book={book} />
                    ))}
                  </ul>
                </section>
              ))}
            </>
          )}
        </QueryState>
      )}
    </KidShell>
  );
}
