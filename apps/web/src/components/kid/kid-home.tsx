"use client";

import { QueryState } from "@/components/panels/query-state";
import { useI18n } from "@/i18n/client";
import { readerApi } from "@/lib/reader-api";
import type { BookSummary } from "@linooks/contracts";
import { Button, Card, Mascot } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { KidShell } from "./kid-shell";

function BookTile({ book }: { book: BookSummary }) {
  const { t } = useI18n();
  return (
    <li className="w-36 shrink-0 snap-start sm:w-44">
      <Link
        href={`/kid/book/${book.id}`}
        aria-label={t("kidFlow.openBook", { title: book.title })}
        className="group block min-h-touch rounded-card pb-3"
      >
        <div className="aspect-[3/4] overflow-hidden rounded-card shadow-lg motion-safe:transition-transform motion-safe:group-hover:-translate-y-1">
          <img
            src={book.coverUrl}
            alt=""
            className="h-full w-full object-cover"
            width={300}
            height={400}
          />
        </div>
        <h3 className="mt-3 text-base font-black group-hover:underline" lang={book.languageCode}>
          {book.title}
        </h3>
        <p className="mt-1 text-sm font-bold text-white/85">
          {t("kidFlow.minutes", { minutes: book.readMinutes })} · {book.languageCode.toUpperCase()}
        </p>
        <p className="mt-1 text-xs font-extrabold text-ln-gold">{t("kidFlow.fourPages")}</p>
      </Link>
    </li>
  );
}

export function KidHome() {
  const { t, locale } = useI18n();
  const home = useQuery({
    queryKey: ["demo-reader-home", locale],
    queryFn: () => readerApi.home({ popular: t("kidHome.popular"), new: t("kidHome.new") }),
  });
  return (
    <KidShell path="/kid/home" libraryLink={false}>
      <QueryState query={home}>
        {(data) => (
          <>
            <div className="flex items-center gap-4 sm:gap-6">
              <Mascot
                as={Image}
                pose="wave"
                width={256}
                sizes="128px"
                className="h-auto w-24 sm:w-32"
              />
              <div>
                <p className="mb-1 text-sm font-extrabold uppercase tracking-wide text-ln-gold">
                  {t("kidFlow.library")}
                </p>
                <h1 className="text-3xl font-black sm:text-4xl">
                  {t("kidHome.greeting", { name: data.greetingName })}
                </h1>
                <p className="mt-2 text-base text-white/85">{t("kidFlow.shelfHint")}</p>
              </div>
            </div>
            {data.continueReading && (
              <Card className="mt-7 flex flex-wrap items-center gap-4 p-5 sm:gap-6 sm:p-6">
                <img
                  src={data.continueReading.coverUrl}
                  alt=""
                  width={90}
                  height={120}
                  className="h-28 w-20 rounded-lg object-cover sm:h-32 sm:w-24"
                />
                <div className="min-w-0 flex-1 basis-40">
                  <h2 className="text-sm font-extrabold text-ln-navy/80">
                    {t("kidHome.continue")}
                  </h2>
                  <p
                    className="mt-1 text-xl font-black sm:text-2xl"
                    lang={data.continueReading.languageCode}
                  >
                    {data.continueReading.title}
                  </p>
                  <p className="mt-2 text-sm font-bold">{t("kidFlow.fourPages")}</p>
                </div>
                <Button asChild variant="gold" className="w-full whitespace-normal sm:w-auto">
                  <Link href={`/kid/reader/${data.continueReading.id}`}>
                    {t("kidFlow.readBook")}
                  </Link>
                </Button>
              </Card>
            )}
            {data.sections.map((section) => (
              <section key={section.id} className="mt-10" aria-labelledby={`shelf-${section.id}`}>
                <h2 id={`shelf-${section.id}`} className="mb-5 text-2xl font-black">
                  {section.title}
                </h2>
                <ul className="lk-scroll flex snap-x gap-5 overflow-x-auto px-1 pb-3 pt-2 sm:gap-7">
                  {section.books.map((book) => (
                    <BookTile key={book.id} book={book} />
                  ))}
                </ul>
                <div className="lk-plank" aria-hidden="true" />
              </section>
            ))}
          </>
        )}
      </QueryState>
    </KidShell>
  );
}
