import type { Translate } from "@/i18n/dictionary";
import { Button, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { DownloadIcon } from "../icons";

export function Hero({ t }: { t: Translate }) {
  return (
    <section className="mx-auto px-4 pb-10 pt-24 sm:px-6 sm:pt-32 lg:pb-24 lg:pt-40 xl:max-w-[1200px]">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-6 text-center lg:text-left">
          <h1 className="text-4xl font-black leading-[1.1] tracking-[-0.02em] sm:text-5xl sm:leading-[1.1] lg:text-[2.6rem] xl:text-[3rem]">
            {t("home.hero.title")}
            <span className="block text-ln-gold">{t("home.hero.highlight")}</span>
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-white/85 sm:text-lg sm:leading-relaxed lg:leading-relaxed lg:mx-0 lg:text-xl">
            {t("home.hero.description")}
          </p>
          <div className="flex flex-col justify-center gap-4 pt-2 sm:flex-row lg:justify-start">
            <Button asChild variant="gold" size="lg">
              <a href="#download-section">
                <DownloadIcon className="h-5 w-5" />
                {t("home.hero.download")}
              </a>
            </Button>
            <Button asChild variant="white" size="lg">
              <Link href="/login">{t("w1003")}</Link>
            </Button>
          </div>
          <p className="text-sm font-extrabold">
            <Link
              href="/kid"
              className="inline-flex min-h-touch items-center underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              {t("home.hero.webReading")}
            </Link>
          </p>
        </div>
        <div className="relative order-first flex justify-center lg:order-last lg:justify-end">
          <div className="absolute inset-x-8 bottom-4 h-10 rounded-[50%] bg-black/25 blur-xl" />
          <Mascot
            as={Image}
            pose="wave"
            width={620}
            alt={t("home.hero.mascotAlt")}
            priority
            sizes="(min-width: 1024px) 480px, (min-width: 640px) 320px, 224px"
            className="lk-float relative h-auto w-56 drop-shadow-[0_18px_30px_rgba(8,14,70,0.45)] sm:w-80 lg:w-[30rem]"
          />
        </div>
      </div>
    </section>
  );
}
