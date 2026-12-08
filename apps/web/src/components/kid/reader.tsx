"use client";

import { ArrowLeftIcon } from "@/components/icons";
import { QueryState } from "@/components/panels/query-state";
import { useI18n } from "@/i18n/client";
import { readerApi } from "@/lib/reader-api";
import type { BookDetail, BookPage } from "@linooks/contracts";
import { Button, Card, Mascot } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookNotFound } from "./book-not-found";
import { KidShell } from "./kid-shell";

function ReaderBook({ book, pages }: { book: BookDetail; pages: BookPage[] }) {
  const { t } = useI18n();
  const [pageIndex, setPageIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [finished, setFinished] = useState(false);
  const finishedHeading = useRef<HTMLHeadingElement>(null);
  const storageKey = `linooks:demo-reader:${book.id}`;
  const page = pages[pageIndex];

  useEffect(() => {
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
    if (!loaded) return;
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
      const active = document.activeElement;
      if (active?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        moveTo(pageIndex + (event.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveTo, pageIndex]);

  if (!page) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-2 text-sm font-extrabold text-ln-gold">{t("kidFlow.fourPages")}</p>
          <h1 className="text-2xl font-black sm:text-3xl" lang={book.languageCode}>
            {book.title}
          </h1>
        </div>
        <Link
          href={`/kid/book/${book.id}`}
          className="inline-flex min-h-touch items-center gap-2 rounded-pill px-1 text-sm font-extrabold underline"
        >
          {t("reader.backBook")}
        </Link>
      </div>

      {finished ? (
        <Card className="flex flex-col items-center gap-4 px-5 py-10 text-center sm:px-10">
          <Mascot as={Image} pose="celebrate" width={180} />
          <h2 ref={finishedHeading} tabIndex={-1} className="text-3xl font-black">
            {t("reader.finishedTitle")}
          </h2>
          <p className="text-lg">{t("reader.finishedBody")}</p>
          <div className="mt-3 flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
            <Button variant="gold" className="whitespace-normal" onClick={() => moveTo(0)}>
              {t("reader.readAgain")}
            </Button>
            <Button asChild variant="navy" className="whitespace-normal">
              <Link href="/kid/home">{t("kidFlow.backLibrary")}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <article className="overflow-hidden rounded-card border border-ln-line bg-white text-ln-navy shadow-2xl ln-light">
          <img
            src={page.imageUrl}
            alt={t("reader.illustration", { page: page.position, title: book.title })}
            width={1000}
            height={680}
            className="aspect-[1000/680] max-h-[48vh] w-full object-contain"
          />
          <section
            aria-labelledby="story-text-heading"
            className="border-t border-ln-line px-5 py-6 sm:px-10 sm:py-8"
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white/85">
        <p>{t("reader.audioNotice")}</p>
        {saved && <p>{t("reader.saved")}</p>}
      </div>

      {!finished && (
        <div className="ln-light relative z-10 mt-6 rounded-card border border-ln-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ln-navy shadow-lg sm:sticky sm:bottom-3 sm:p-5">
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
                  className={`grid min-h-touch min-w-touch place-items-center rounded-full border-2 text-sm font-black ${index === pageIndex ? "border-ln-navy bg-ln-gold text-ln-navy-dark" : "border-ln-line bg-ln-tint text-ln-navy"}`}
                >
                  {item.position}
                </button>
              ))}
            </nav>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Button
              variant="white"
              disabled={pageIndex === 0}
              onClick={() => moveTo(pageIndex - 1)}
              className="whitespace-normal px-3 text-sm sm:text-base"
            >
              <ArrowLeftIcon className="h-5 w-5 shrink-0" />
              {t("reader.previous")}
            </Button>
            <Button
              variant="gold"
              onClick={() =>
                pageIndex === pages.length - 1 ? setFinished(true) : moveTo(pageIndex + 1)
              }
              className="whitespace-normal px-3 text-sm sm:text-base"
            >
              {pageIndex === pages.length - 1 ? t("reader.finish") : t("reader.next")}
              <ArrowLeftIcon className="h-5 w-5 shrink-0 rotate-180" />
            </Button>
          </div>
          <p className="mt-4 text-center text-xs font-bold text-ln-navy/80">
            {t("reader.keyboard")}
          </p>
        </div>
      )}
    </div>
  );
}

export function ReaderScreen({ book }: { book: BookDetail }) {
  const query = useQuery({
    queryKey: ["demo-reader-pages", book.id],
    queryFn: () => readerApi.pages(book.id, window.location.origin),
  });
  if (query.data?.length === 0) return <BookNotFound />;
  return (
    <KidShell path={`/kid/reader/${book.id}`}>
      <QueryState query={query}>
        {(pages) => <ReaderBook key={book.id} book={book} pages={pages} />}
      </QueryState>
    </KidShell>
  );
}
