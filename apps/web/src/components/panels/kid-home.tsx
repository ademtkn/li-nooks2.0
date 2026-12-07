"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { BookSummary } from "@linooks/contracts";
import { Button, Card, Mascot } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { QueryState } from "./query-state";

function BookTile({ book }: { book: BookSummary }) {
  const { t } = useI18n();
  return (
    <li className="w-36 shrink-0 snap-start sm:w-44">
      <div className="aspect-[3/4] overflow-hidden rounded-card shadow-[4px_6px_0_rgba(8,14,70,0.35)]">
        <img src={book.coverUrl} alt="" className="h-full w-full object-cover" />
      </div>
      <p className="mt-3 text-base font-black" lang={book.languageCode}>
        {book.title}
      </p>
      <p className="text-sm font-bold text-white/85">
        {t("w126", { minutes: book.readMinutes })} · {t("kidHome.pages", { count: book.pageCount })}
      </p>
      <p className="text-xs font-bold text-ln-gold">
        {[book.hasAudio && t("kidHome.audio"), book.hasQuiz && t("kidHome.quiz")]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </li>
  );
}

export function KidHome() {
  const { t, locale } = useI18n();
  const home = useQuery({
    queryKey: ["home", locale],
    queryFn: () => api.home({ popular: t("kidHome.popular"), new: t("kidHome.new") }),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-4">
        <Image
          src="/li-nooks-logo-white.png"
          alt="Linooks"
          priority
          width={701}
          height={191}
          className="h-10 w-auto"
        />
        <Button asChild variant="white">
          <Link href="/kid">{t("kidHome.exit")}</Link>
        </Button>
      </header>
      <main id="main" className="text-lg">
        <QueryState query={home}>
          {(data) => (
            <>
              <div className="flex items-center gap-4">
                <Mascot
                  as={Image}
                  pose="wave"
                  width={256}
                  sizes="128px"
                  className="h-auto w-24 sm:w-32"
                />
                <h1 className="text-3xl font-black sm:text-4xl">
                  {t("kidHome.greeting", { name: data.greetingName })}
                </h1>
              </div>
              {data.continueReading && (
                <Card className="mt-6 flex items-center gap-4 p-4">
                  <img
                    src={data.continueReading.coverUrl}
                    alt=""
                    className="h-28 w-20 rounded-lg object-cover"
                  />
                  <div>
                    <h2 className="text-sm font-extrabold text-ln-navy/80">
                      {t("kidHome.continue")}
                    </h2>
                    <p className="text-xl font-black" lang={data.continueReading.languageCode}>
                      {data.continueReading.title}
                    </p>
                    <p className="text-sm font-bold">{t("kidHome.readerSoon")}</p>
                  </div>
                </Card>
              )}
              {data.sections.map((section) => (
                <section key={section.id} className="mt-10">
                  <h2 className="mb-4 text-2xl font-black">{section.title}</h2>
                  <ul
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: kaydırılabilir alan klavyeyle erişilebilir olmalı (axe scrollable-region-focusable)
                    tabIndex={0}
                    aria-label={section.title}
                    className="lk-scroll flex snap-x gap-5 overflow-x-auto pb-2"
                  >
                    {section.books.map((book) => (
                      <BookTile key={book.id} book={book} />
                    ))}
                  </ul>
                </section>
              ))}
              <p className="mt-10 text-center text-xs font-bold text-white/75">
                {t("common.demo")}
              </p>
            </>
          )}
        </QueryState>
      </main>
    </div>
  );
}
