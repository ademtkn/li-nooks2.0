import type { LandingBook } from "@/config/landing-books";
import type { Translate } from "@/i18n/dictionary";
import { Card, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import { BookIcon, HeartIcon, LeafIcon, MoonIcon, StarIcon } from "../icons";
import { StoreBadges } from "../store-badges";

const categories = [
  { Icon: StarIcon, color: "bg-ln-gold" },
  { Icon: HeartIcon, color: "bg-ln-blue" },
  { Icon: BookIcon, color: "bg-ln-orange" },
  { Icon: LeafIcon, color: "bg-ln-green" },
  { Icon: MoonIcon, color: "bg-ln-periwinkle" },
];

function PhoneMockup({ books, title }: { books: LandingBook[]; title: string }) {
  const shelves = [books.slice(0, 4), books.slice(5, 9)];
  return (
    <div className="relative mx-auto w-full max-w-[34rem]" aria-hidden="true">
      <div className="rounded-[2rem] bg-ln-navy-dark p-2.5 shadow-[0_24px_40px_rgba(8,14,70,0.45)] sm:p-3">
        <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-b from-ln-sky-top via-ln-sky-mid to-ln-sky-bottom px-4 pb-5 pt-4 sm:px-5">
          <div className="relative flex items-center justify-between">
            <Image
              src="/li-nooks-logo-white.png"
              alt=""
              width={701}
              height={191}
              className="h-6 w-auto"
            />
            <div className="flex items-center gap-2">
              <span className="rounded-pill bg-white/15 px-3 py-1 text-[10px] font-extrabold text-white">
                3 - 5
              </span>
              <span className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-ln-blue">
                <Mascot
                  as={Image}
                  pose="peek"
                  width={64}
                  className="absolute inset-0 h-full w-full scale-150 object-cover object-top"
                />
              </span>
            </div>
          </div>
          <div className="relative mt-4 flex justify-between gap-2">
            {categories.map(({ Icon, color }) => (
              <span
                key={color}
                className={`grid h-11 w-11 place-items-center rounded-full shadow-[0_3px_0_rgba(0,0,0,0.25)] sm:h-14 sm:w-14 ${color}`}
              >
                <Icon className="h-5 w-5 text-white sm:h-7 sm:w-7" />
              </span>
            ))}
          </div>
          <p className="relative mb-2 mt-5 text-sm font-black text-white sm:text-base">{title}</p>
          <div className="relative space-y-4">
            {shelves.map((shelf) => (
              <div key={shelf[0]?.id}>
                <div className="grid grid-cols-4 items-end gap-2 px-2">
                  {shelf.map((book) => (
                    <div
                      key={book.id}
                      className="aspect-[3/4] overflow-hidden rounded-[3px] shadow-[2px_3px_0_rgba(8,14,70,0.35)]"
                    >
                      <img src={book.coverUrl} alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
                <div className="-mt-1 h-2.5 rounded bg-gradient-to-b from-ln-wood-light to-ln-wood shadow-[0_3px_0_theme(colors.ln.wood-dark)]" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <Mascot
        as={Image}
        pose="tablet"
        width={400}
        sizes="160px"
        className="absolute -bottom-10 -left-8 h-auto w-28 drop-shadow-[0_10px_16px_rgba(8,14,70,0.4)] sm:-left-14 sm:w-40"
      />
    </div>
  );
}

export function DownloadSection({ t, books }: { t: Translate; books: LandingBook[] }) {
  return (
    <section
      id="download-section"
      className="relative z-10 scroll-mt-20 px-4 pt-28 sm:px-6 sm:pt-40 lg:px-8"
    >
      <div className="relative mx-auto max-w-6xl">
        <Mascot
          as={Image}
          pose="peek"
          width={500}
          sizes="256px"
          className="pointer-events-none absolute -top-[7.6rem] right-6 z-20 h-auto w-44 sm:-top-[10.4rem] sm:right-16 sm:w-64"
        />
        <Card>
          <div className="grid items-center gap-12 p-6 pb-20 sm:p-10 sm:pb-20 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:p-14">
            <div className="text-center lg:text-left">
              <Image
                src="/home/app-icon.png"
                alt={t("home.download.iconAlt")}
                width={96}
                height={96}
                className="mx-auto mb-5 h-20 w-20 rounded-[22%] shadow-[0_6px_0_theme(colors.ln.card-edge),0_12px_20px_rgba(23,77,115,0.25)] sm:h-24 sm:w-24 lg:mx-0"
              />
              <h2 className="text-3xl font-black leading-tight tracking-[-0.02em] text-ln-navy sm:text-4xl sm:leading-tight lg:text-5xl lg:leading-tight">
                {t("home.download.title")}
              </h2>
              <p className="mx-auto mt-4 max-w-md text-base font-bold text-ln-navy/80 sm:text-lg lg:mx-0">
                {t("home.download.subtitle")}
              </p>
              <StoreBadges
                className="mt-8 justify-center lg:justify-start"
                labels={{ appStore: t("w993"), googlePlay: t("w994"), soon: t("common.soon") }}
              />
            </div>
            <PhoneMockup books={books} title={t("home.library.title")} />
          </div>
        </Card>
      </div>
    </section>
  );
}
