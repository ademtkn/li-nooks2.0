"use client";

import { ArrowLeftIcon } from "@/components/icons";
import { QueryState } from "@/components/panels/query-state";
import { useI18n } from "@/i18n/client";
import { type ReadingReward, kidApi } from "@/lib/kid-api-client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { quizText } from "@/lib/quiz-copy";
import { readerApi } from "@/lib/reader-api";
import { createReadingSession } from "@/lib/reading-session";
import type { BookDetail, BookPage } from "@linooks/contracts";
import { Badge, Button, Card, Mascot, Progress } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ApiErrorNotice, ApiSessionControls, useKidApiSession } from "./api-session";
import { BookNotFound } from "./book-not-found";
import { StoryIcon } from "./kid-icons";
import { KidShell } from "./kid-shell";

function ReaderBook({
  book,
  pages,
  refreshMedia,
}: { book: BookDetail; pages: BookPage[]; refreshMedia: () => void }) {
  const { t, locale } = useI18n();
  const [pageIndex, setPageIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [syncError, setSyncError] = useState<unknown>(null);
  const [syncKind, setSyncKind] = useState<"progress" | "complete">("progress");
  const [completing, setCompleting] = useState(false);
  const [reward, setReward] = useState<ReadingReward | null>(null);
  const [mediaError, setMediaError] = useState(false);
  const [reading, setReading] = useState(() =>
    USE_API
      ? createReadingSession({ bookId: book.id, locale, transport: kidApi.readingTransport() })
      : null,
  );
  const syncBlocked = useRef(false);
  const position = useRef(1);
  const mounted = useRef(true);
  position.current = pages[pageIndex]?.position ?? 1;
  const syncProgress = useCallback(async () => {
    if (!reading) return;
    try {
      await reading.progress(position.current);
      if (mounted.current) {
        setSaved(true);
        setSyncError(null);
        syncBlocked.current = false;
      }
    } catch (error) {
      if (mounted.current) {
        setSaved(false);
        setSyncError(error);
        setSyncKind("progress");
        syncBlocked.current = true;
      }
    }
  }, [reading]);
  const finishReading = useCallback(async () => {
    if (!reading) {
      setFinished(true);
      return;
    }
    setCompleting(true);
    setSyncError(null);
    setSyncKind("complete");
    try {
      const result = await reading.complete(pages.length);
      if (mounted.current) {
        setReward(result);
        setFinished(true);
        setSaved(true);
      }
    } catch (error) {
      if (mounted.current) {
        setSyncError(error);
        syncBlocked.current = true;
      }
    } finally {
      if (mounted.current) setCompleting(false);
    }
  }, [reading, pages.length]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reading?.setActive(false);
    };
  }, [reading]);
  useEffect(() => {
    if (!reading) return;
    const visibility = () => reading.setActive(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const timer = setInterval(() => {
      if (!document.hidden && !syncBlocked.current) void syncProgress();
    }, 15000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [reading, syncProgress]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Each page change saves the position also held in a ref for interval callbacks.
  useEffect(() => {
    if (reading && !finished && !syncBlocked.current) void syncProgress();
  }, [reading, finished, pageIndex, syncProgress]);
  const controlsId = useId();
  const finishedHeading = useRef<HTMLHeadingElement>(null);
  const storageKey = `linooks:demo-reader:${book.id}`;
  const page = pages[pageIndex];

  useEffect(() => {
    if (USE_API) {
      setLoaded(true);
      return;
    }
    try {
      const value = localStorage.getItem(storageKey);
      const index = value === null ? 0 : Number(value);
      if (Number.isInteger(index) && index >= 0 && index < pages.length) setPageIndex(index);
    } catch {
      // Reading works when the browser does not allow local storage.
    }
    setLoaded(true);
  }, [storageKey, pages.length]);

  useEffect(() => {
    if (!loaded || USE_API) return;
    try {
      localStorage.setItem(storageKey, String(pageIndex));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [loaded, pageIndex, storageKey]);

  const moveTo = useCallback(
    (index: number) => {
      setPageIndex(Math.min(pages.length - 1, Math.max(0, index)));
      setFinished(false);
    },
    [pages.length],
  );

  useEffect(() => {
    if (finished) finishedHeading.current?.focus();
  }, [finished]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]"))
        return;
      if (finished || completing) return;
      const active = document.activeElement;
      if (active?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        if (event.key === "ArrowRight" && pageIndex === pages.length - 1) void finishReading();
        else moveTo(pageIndex + (event.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveTo, pageIndex, finished, pages.length, completing, finishReading]);

  if (!page) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="info">{t("kidFlow.level", { level: book.levelCode })}</Badge>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl" lang={book.languageCode}>
            {book.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/kid/book/${book.id}`}
            className="inline-flex min-h-touch items-center gap-2 rounded-pill px-1 text-sm font-extrabold underline"
          >
            {t("reader.backBook")}
          </Link>
          {!finished && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-touch whitespace-normal text-xs"
              aria-expanded={controlsVisible}
              aria-controls={controlsId}
              onClick={() => setControlsVisible((value) => !value)}
            >
              <StoryIcon kind="grid" className="h-5 w-5" />
              {quizText(locale, controlsVisible ? "hideControls" : "showControls")}
            </Button>
          )}
        </div>
      </div>

      {finished ? (
        <Card className="flex flex-col items-center gap-4 px-5 py-10 text-center sm:px-10">
          <Mascot as={Image} pose="celebrate" width={180} />
          <h2 ref={finishedHeading} tabIndex={-1} className="text-3xl font-black">
            {t("reader.finishedTitle")}
          </h2>
          <p className="text-lg">
            {USE_API ? kidApiText(locale, "completeLead") : t("reader.finishedBody")}
          </p>
          {USE_API && reward && (
            <p className="text-sm font-bold">
              {kidApiText(locale, "readingReward", { coins: reward.coinsEarned })}
            </p>
          )}
          <div className="mt-3 flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
            {book.hasQuiz && (
              <Button asChild variant="gold" className="whitespace-normal">
                <Link href={`/kid/quiz/${book.id}`}>
                  {USE_API ? quizText(locale, "quizLabel") : quizText(locale, "goQuiz")}
                  <StoryIcon kind="spark" className="h-5 w-5" />
                </Link>
              </Button>
            )}
            <Button
              variant={book.hasQuiz ? "outline" : "gold"}
              className="whitespace-normal"
              onClick={() => {
                reading?.setActive(false);
                setReading(
                  USE_API
                    ? createReadingSession({
                        bookId: book.id,
                        locale,
                        transport: kidApi.readingTransport(),
                      })
                    : null,
                );
                syncBlocked.current = false;
                setSaved(false);
                setReward(null);
                setSyncError(null);
                setSyncKind("progress");
                setControlsVisible(true);
                moveTo(0);
              }}
            >
              {t("reader.readAgain")}
            </Button>
            <Button asChild variant="ghost" className="whitespace-normal">
              <Link href="/kid/home">{t("kidFlow.backLibrary")}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <article
          data-theme="light"
          className="overflow-hidden rounded-[28px] border border-[var(--lk-border)] bg-[var(--lk-surface)] text-[var(--lk-text)] shadow-xl"
        >
          <div className="relative">
            {mediaError && (
              <div role="alert" className="p-5 text-center">
                <p>{kidApiText(locale, "mediaError")}</p>
                <Button variant="outline" onClick={refreshMedia} className="mt-3">
                  {kidApiText(locale, "reloadMedia")}
                </Button>
              </div>
            )}
            <img
              src={page.imageUrl}
              alt={t("reader.illustration", { page: page.position, title: book.title })}
              width={1000}
              height={680}
              className="aspect-[1000/680] max-h-[48vh] w-full object-contain"
              onError={() => setMediaError(true)}
              onLoad={() => setMediaError(false)}
            />
            <div className="absolute inset-0 grid grid-cols-[30%_40%_30%] sm:hidden">
              <button
                type="button"
                disabled={pageIndex === 0 || completing}
                onClick={() => moveTo(pageIndex - 1)}
                aria-label={t("reader.previous")}
                className="relative min-h-touch disabled:opacity-25"
              >
                <span className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-[var(--lk-surface)] text-[var(--lk-text)]">
                  <ArrowLeftIcon className="h-5 w-5" />
                </span>
              </button>
              <button
                type="button"
                aria-label={quizText(locale, controlsVisible ? "hideControls" : "showControls")}
                aria-expanded={controlsVisible}
                aria-controls={controlsId}
                onClick={() => setControlsVisible((value) => !value)}
                className="min-h-touch"
              />
              <button
                type="button"
                onClick={() =>
                  pageIndex === pages.length - 1 ? void finishReading() : moveTo(pageIndex + 1)
                }
                aria-label={pageIndex === pages.length - 1 ? t("reader.finish") : t("reader.next")}
                className="relative min-h-touch"
              >
                <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-[var(--lk-surface)] text-[var(--lk-text)]">
                  <ArrowLeftIcon className="h-5 w-5 rotate-180" />
                </span>
              </button>
            </div>
          </div>
          <section
            aria-labelledby="story-text-heading"
            className="border-t border-[var(--lk-border)] px-5 py-6 sm:px-10 sm:py-8"
          >
            <h2 id="story-text-heading" className="sr-only">
              {t("reader.story")}
            </h2>
            <p
              lang={book.languageCode}
              className="text-xl font-bold leading-relaxed sm:text-2xl sm:leading-relaxed"
            >
              {page.text}
            </p>
          </section>
        </article>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--lk-muted)]">
        <p>{USE_API ? kidApiText(locale, "readingHint") : t("reader.audioNotice")}</p>
        {saved && <p>{USE_API ? kidApiText(locale, "progressSaved") : t("reader.saved")}</p>}
      </div>

      {completing && (
        <output className="mt-5 block text-center font-bold">{kidApiText(locale, "saving")}</output>
      )}
      {syncError != null && (
        <div className="mt-5">
          <ApiErrorNotice
            error={syncError}
            retry={() => {
              syncBlocked.current = false;
              if (syncKind === "complete") void finishReading();
              else void syncProgress();
            }}
          />
          <p className="mt-2 text-xs text-[var(--lk-muted)]">{kidApiText(locale, "queueHint")}</p>
        </div>
      )}
      {!finished && (
        <div
          id={controlsId}
          hidden={!controlsVisible}
          className="relative z-10 mt-6 rounded-card border border-[var(--lk-border)] bg-[var(--lk-surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-[var(--lk-text)] shadow-lg sm:sticky sm:bottom-3 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <output
              aria-live="polite"
              aria-atomic="true"
              className="text-sm font-extrabold sm:text-base"
            >
              {t("reader.pageCount", { page: page.position, total: pages.length })}
            </output>
            <nav aria-label={t("reader.progress")} className="flex gap-1">
              {pages.map((item, index) => (
                <button
                  type="button"
                  key={item.position}
                  aria-label={t("reader.jump", { page: item.position })}
                  aria-current={index === pageIndex ? "page" : undefined}
                  onClick={() => moveTo(index)}
                  className={`grid min-h-touch min-w-touch place-items-center rounded-full border text-sm font-black motion-safe:transition-colors motion-safe:duration-150 ${index === pageIndex ? "border-[var(--lk-highlight)] bg-[var(--lk-highlight)] text-[var(--lk-on-highlight)]" : "border-[var(--lk-control-border)] bg-[var(--lk-surface-raised)] text-[var(--lk-text)]"}`}
                >
                  {item.position}
                </button>
              ))}
            </nav>
          </div>
          <div className="mb-4">
            <Progress label={t("reader.progress")} value={page.position} max={pages.length} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Button
              variant="white"
              disabled={pageIndex === 0 || completing}
              onClick={() => moveTo(pageIndex - 1)}
              className="whitespace-normal px-3 text-sm sm:text-base"
            >
              <ArrowLeftIcon className="h-5 w-5 shrink-0" />
              {t("reader.previous")}
            </Button>
            <Button
              variant="gold"
              onClick={() =>
                pageIndex === pages.length - 1 ? void finishReading() : moveTo(pageIndex + 1)
              }
              className="whitespace-normal px-3 text-sm sm:text-base"
            >
              {pageIndex === pages.length - 1 ? t("reader.finish") : t("reader.next")}
              <ArrowLeftIcon className="h-5 w-5 shrink-0 rotate-180" />
            </Button>
          </div>
          <p className="mt-4 hidden text-center text-xs font-medium text-[var(--lk-muted)] sm:block">
            {t("reader.keyboard")}
          </p>
          <p className="mt-4 text-center text-xs leading-relaxed text-[var(--lk-muted)] sm:hidden">
            {quizText(locale, "tapHint")}
          </p>
        </div>
      )}
    </div>
  );
}

export function ReaderScreen({ book }: { book: BookDetail }) {
  const { locale } = useI18n();
  const session = useKidApiSession();
  const query = useQuery({
    queryKey: USE_API
      ? ["connected", session.revision, session.kid?.id, "pages", book.id, locale]
      : ["demo-reader-pages", book.id],
    queryFn: () => readerApi.pages(book.id, window.location.origin, locale),
    retry: USE_API ? false : 1,
    refetchOnWindowFocus: false,
  });
  if (query.data?.length === 0) return <BookNotFound />;
  return (
    <KidShell path={`/kid/reader/${book.id}`}>
      <ApiSessionControls />
      {USE_API && query.isError ? (
        <ApiErrorNotice
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      ) : (
        <QueryState query={query}>
          {(pages) => (
            <ReaderBook
              key={book.id}
              book={book}
              pages={pages}
              refreshMedia={() => {
                void query.refetch();
              }}
            />
          )}
        </QueryState>
      )}
    </KidShell>
  );
}
