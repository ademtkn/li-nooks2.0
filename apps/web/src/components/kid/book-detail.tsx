"use client";

import { useI18n } from "@/i18n/client";
import { localeNames } from "@/i18n/config";
import type { BookDetail } from "@linooks/contracts";
import { Button, Card } from "@linooks/ui/components";
import Link from "next/link";
import { KidShell } from "./kid-shell";

export function BookDetailScreen({ book }: { book: BookDetail }) {
  const { t, locale } = useI18n();
  return (
    <KidShell path={`/kid/book/${book.id}`}>
      <div className="mx-auto grid max-w-4xl gap-7 py-3 sm:py-7 md:grid-cols-[240px_1fr] md:items-start md:gap-10">
        <div className="mx-auto w-44 sm:w-52 md:w-full">
          <img
            src={book.coverUrl}
            alt=""
            width={300}
            height={400}
            className="aspect-[3/4] w-full rounded-card object-cover shadow-2xl"
          />
        </div>
        <div>
          <p className="mb-3 text-sm font-extrabold text-ln-gold">{t("kidFlow.fourPages")}</p>
          <h1 lang={book.languageCode} className="text-3xl font-black sm:text-4xl">
            {book.title}
          </h1>
          <div className="mt-5 flex flex-wrap gap-2 text-sm font-extrabold">
            <span className="rounded-pill bg-white/10 px-4 py-2">
              {t("kidFlow.minutes", { minutes: book.readMinutes })}
            </span>
            <span className="rounded-pill bg-white/10 px-4 py-2">
              {t("kidFlow.level", { level: book.levelCode })}
            </span>
            <span className="rounded-pill bg-white/10 px-4 py-2">
              {t("kidFlow.language")}:{" "}
              <span lang={book.languageCode}>{localeNames[book.languageCode]}</span>
            </span>
          </div>
          <Button
            asChild
            variant="gold"
            size="lg"
            className="mt-7 w-full whitespace-normal sm:w-auto"
          >
            <Link href={`/kid/reader/${book.id}`}>{t("kidFlow.readBook")}</Link>
          </Button>
          <Card className="mt-8 p-5 sm:p-6">
            <h2 className="text-xl font-black">{t("kidFlow.about")}</h2>
            <p className="mt-3 text-base leading-relaxed">{book.description?.[locale]}</p>
          </Card>
          <p className="mt-5 text-sm leading-relaxed text-white/85">{t("kidFlow.previewNotice")}</p>
        </div>
      </div>
    </KidShell>
  );
}
