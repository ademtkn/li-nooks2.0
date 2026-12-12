"use client";
import { useI18n } from "@/i18n/client";
import { kidApi } from "@/lib/kid-api-client";
import { kidApiText } from "@/lib/kid-api-copy";
import type { Locale } from "@linooks/contracts";
import { Button, Card, Input, Select } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  ApiErrorNotice,
  ApiSessionControls,
  ApiSessionGate,
  useKidApiSession,
} from "./api-session";
import { KidShell } from "./kid-shell";

export function ApiReadingRoom() {
  return (
    <ApiSessionGate path="/kid/explore">
      <ConnectedRoom />
    </ApiSessionGate>
  );
}
function ConnectedRoom() {
  const { t, locale } = useI18n();
  const session = useKidApiSession();
  const [q, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: [
      "connected",
      session.revision,
      session.kid?.id,
      "catalog",
      q,
      language,
      page,
      locale,
    ],
    queryFn: () =>
      kidApi.books(
        { q, language: language ? (language as Locale) : undefined, page, perPage: 20 },
        locale,
      ),
    retry: false,
    refetchOnWindowFocus: false,
  });
  return (
    <KidShell path="/kid/explore" libraryLink={false}>
      <ApiSessionControls />
      <h1 className="text-3xl font-extrabold">{kidApiText(locale, "actualLibrary")}</h1>
      <Card data-theme="light" className="kid-card my-6 grid gap-4 p-5 sm:grid-cols-2">
        <Input
          type="search"
          label={t("readingRoom.search")}
          value={q}
          maxLength={120}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
        />
        <Select
          label={t("readingRoom.language")}
          value={language}
          onChange={(event) => {
            setLanguage(event.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: t("readingRoom.allLanguages") },
            { value: "en", label: "English" },
            { value: "ru", label: "Русский" },
            { value: "ky", label: "Кыргызча" },
          ]}
        />
      </Card>
      {query.isPending ? (
        <output>{kidApiText(locale, "loading")}</output>
      ) : query.isError ? (
        <ApiErrorNotice
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      ) : (
        <>
          <output className="mb-5 block text-sm">
            {t("readingRoom.count", { count: query.data.meta.total })}
          </output>
          {!query.data.data.length && (
            <Card data-theme="light" className="kid-card p-8 text-center">
              {kidApiText(locale, "empty")}
            </Card>
          )}
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {query.data.data.map((book) => (
              <li key={book.id}>
                <Link
                  href={`/kid/book/${book.id}`}
                  data-theme="light"
                  className="kid-card block h-full p-3"
                >
                  <img
                    src={book.coverUrl}
                    alt=""
                    width={240}
                    height={320}
                    className="aspect-[3/4] w-full rounded-xl object-cover"
                  />
                  <h2 lang={book.languageCode} className="mt-3 font-bold">
                    {book.title}
                  </h2>
                  <p className="mt-2 text-xs text-[var(--lk-muted)]">
                    {book.languageCode.toUpperCase()} ·{" "}
                    {kidApiText(locale, "pages", { count: book.pageCount })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              {t("reader.previous")}
            </Button>
            <span>
              {page} / {Math.max(1, query.data.meta.totalPages)}
            </span>
            <Button
              variant="gold"
              disabled={page >= query.data.meta.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              {t("reader.next")}
            </Button>
          </div>
        </>
      )}
    </KidShell>
  );
}
