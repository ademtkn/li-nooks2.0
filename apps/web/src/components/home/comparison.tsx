import type { Translate } from "@/i18n/dictionary";
import { Card, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import { CheckIcon, CrossIcon } from "../icons";

const rows = [
  "languages",
  "books",
  "search",
  "parental",
  "voice",
  "progress",
  "ease",
  "badges",
] as const;

export function Comparison({ t }: { t: Translate }) {
  return (
    <section className="v2-comparison relative z-10 py-12 sm:py-20" aria-labelledby="compare-title">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 xl:max-w-[1200px]">
        <div className="mb-2 text-center">
          <h2
            id="compare-title"
            className="mb-3 text-2xl font-black tracking-[-0.02em] sm:text-4xl"
          >
            {t("home.compare.title")}
          </h2>
          <p className="text-sm text-white/85 sm:text-base">{t("home.compare.subtitle")}</p>
        </div>
        <div className="relative mt-36 sm:mt-40">
          <Mascot
            as={Image}
            pose="tablet"
            width={400}
            sizes="208px"
            className="pointer-events-none absolute -top-[8.8rem] right-4 z-20 h-auto w-36 sm:-top-[10.6rem] sm:w-52 lg:right-16"
          />
          <Card className="overflow-hidden">
            <section
              // biome-ignore lint/a11y/noNoninteractiveTabindex: kaydırılabilir alan klavyeyle erişilebilir olmalı (axe scrollable-region-focusable)
              tabIndex={0}
              aria-label={t("home.compare.title")}
              className="overflow-x-auto focus-visible:-outline-offset-4"
            >
              <table className="w-full min-w-[680px] text-left">
                <caption className="sr-only">{t("home.compare.subtitle")}</caption>
                <thead>
                  <tr className="bg-ln-navy text-white">
                    <th
                      scope="col"
                      className="px-4 py-4 text-sm font-extrabold sm:px-6 sm:text-base"
                    >
                      {t("home.compare.aspect")}
                    </th>
                    <th
                      scope="col"
                      className="bg-ln-gold px-4 py-4 text-center text-lg font-black text-ln-navy-dark sm:px-6 sm:text-xl"
                    >
                      Linooks
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 text-sm font-extrabold sm:px-6 sm:text-base"
                    >
                      {t("home.compare.others")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row}
                      className="border-b border-ln-line odd:bg-ln-tint even:bg-white last:border-b-0"
                    >
                      <th
                        scope="row"
                        className="px-4 py-3.5 text-sm font-extrabold text-ln-navy sm:px-6 sm:text-base"
                      >
                        {t(`home.compare.${row}.label`)}
                      </th>
                      <td className="bg-ln-gold-soft/70 px-4 py-3.5 sm:px-6">
                        <div className="flex items-start gap-2 text-xs font-bold text-ln-navy-dark sm:text-sm">
                          <CheckIcon className="h-5 w-5 shrink-0" />
                          <span>{t(`home.compare.${row}.us`)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 sm:px-6">
                        <div className="flex items-start gap-2 text-xs font-semibold text-ln-navy/80 sm:text-sm">
                          <CrossIcon className="h-5 w-5 shrink-0" />
                          <span>{t(`home.compare.${row}.them`)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </Card>
        </div>
      </div>
    </section>
  );
}
