"use client";

import type { LandingBook } from "@/config/landing-books";
import { useI18n } from "@/i18n/client";
import { ageGroups } from "@linooks/ui";
import { Button, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export function Library({ books }: { books: LandingBook[] }) {
  const { t } = useI18n();
  const [age, setAge] = useState<(typeof ageGroups)[number]>(ageGroups[0]);
  const visible = books.filter((book) => book.ageRating === age);

  return (
    <section className="v2-library relative z-10 py-12 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="v2-section-heading relative mb-8 text-center sm:mb-10">
          <h2 className="mb-3 text-2xl font-black tracking-[-0.02em] sm:text-4xl">
            {t("home.library.title")}
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base sm:leading-relaxed">
            {t("home.library.description")}
            <br />
            {t("home.library.lead")}{" "}
            <span className="font-extrabold text-ln-gold">{t("home.library.app")}</span>{" "}
            {t("home.library.tail")}
          </p>
        </div>

        <fieldset className="mb-10 min-w-0">
          <legend className="sr-only">{t("home.library.ageFilter")}</legend>
          <div className="lk-scroll flex justify-start gap-3 overflow-x-auto px-1 pb-2 sm:justify-center">
            {ageGroups.map((group) => (
              <Button
                key={group}
                size="sm"
                variant={group === age ? "sky" : "white"}
                aria-pressed={group === age}
                onClick={() => setAge(group)}
              >
                {t("home.library.years", { range: group.replace("-", " - ") })}
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="relative">
          <Mascot
            as={Image}
            pose="books"
            width={400}
            sizes="224px"
            className="pointer-events-none absolute bottom-3 right-4 z-20 hidden h-auto w-44 md:block lg:-right-6 lg:w-56"
          />
          <ul
            // biome-ignore lint/a11y/noNoninteractiveTabindex: kaydırılabilir alan klavyeyle erişilebilir olmalı (axe scrollable-region-focusable)
            tabIndex={0}
            aria-label={t("home.library.title")}
            aria-live="polite"
            className="lk-scroll flex snap-x items-end gap-4 overflow-x-auto px-3 pt-4 sm:gap-6 md:pr-52 lg:pr-72"
          >
            {visible.map((book, index) => (
              <li
                key={book.id}
                className="lk-rise w-32 shrink-0 snap-start transition-transform hover:-translate-y-2 sm:w-40"
                style={{ animationDelay: `${60 * index}ms` }}
              >
                <div className="aspect-[3/4] overflow-hidden rounded-md border-l-4 border-black/20 shadow-[4px_6px_0_rgba(8,14,70,0.35)]">
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    lang={book.languageCode}
                    className="h-full w-full object-cover"
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="v2-shelf-line" />
        </div>
        <p className="mt-5 text-center text-xs font-bold text-white/75">
          {t("home.library.sample")}
          <Link className="v2-text-link" href="/kid/home">
            {t("design.library.browse")} <span aria-hidden="true">↗</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
