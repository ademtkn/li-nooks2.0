import type { Translate } from "@/i18n/dictionary";
import { Button, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { BookIcon, CheckIcon, StarIcon } from "../icons";

export function Hero({ t }: { t: Translate }) {
  return (
    <section className="v2-hero v2-container">
      <div className="v2-hero-copy">
        <p className="v2-eyebrow">
          <span className="v2-status-dot" />
          {t("design.hero.eyebrow")}
        </p>
        <h1>
          {t("design.hero.title")}
          <span>{t("design.hero.highlight")}</span>
        </h1>
        <p className="v2-hero-description">{t("design.hero.description")}</p>
        <div className="v2-hero-actions">
          <Button asChild variant="gold" size="lg">
            <Link href="/kid">
              <BookIcon className="h-5 w-5" />
              {t("design.hero.cta")}
              <span aria-hidden="true">↗</span>
            </Link>
          </Button>
          <Button asChild variant="white" size="lg">
            <Link href="/login">{t("design.hero.adult")}</Link>
          </Button>
        </div>
        <div className="v2-hero-assurance">
          <span>
            <CheckIcon className="h-4 w-4" />
            {t("design.hero.safe")}
          </span>
          <span>
            <CheckIcon className="h-4 w-4" />
            {t("design.hero.languages")}
          </span>
        </div>
      </div>
      <div className="v2-hero-scene">
        <div className="v2-mascot-halo" />
        <span aria-hidden="true" className="v2-scene-star v2-scene-star-one">
          ✦
        </span>
        <span aria-hidden="true" className="v2-scene-star v2-scene-star-two">
          ✦
        </span>
        <div className="v2-language-chip">
          KY <span>·</span> RU <span>·</span> EN
        </div>
        <Mascot
          as={Image}
          pose="wave"
          width={620}
          alt={t("home.hero.mascotAlt")}
          priority
          sizes="(min-width: 1024px) 440px, 300px"
          className="v2-hero-owl"
        />
        <div className="v2-reading-chip">
          <span className="v2-chip-icon">
            <BookIcon className="h-6 w-6" />
          </span>
          <div>
            <strong>{t("design.hero.story")}</strong>
            <span>{t("design.hero.journey")}</span>
          </div>
          <StarIcon className="h-5 w-5" />
        </div>
      </div>
    </section>
  );
}
