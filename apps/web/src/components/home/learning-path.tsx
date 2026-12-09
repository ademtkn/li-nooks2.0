import type { Translate } from "@/i18n/dictionary";
import { BookIcon, HeartIcon, StarIcon } from "../icons";

export function LearningPath({ t }: { t: Translate }) {
  const steps = [
    { key: "read", Icon: BookIcon },
    { key: "listen", Icon: HeartIcon },
    { key: "grow", Icon: StarIcon },
  ] as const;
  return (
    <section className="v2-container v2-learning-section">
      <div className="v2-section-heading">
        <p className="v2-eyebrow">{t("design.learning.eyebrow")}</p>
        <h2>{t("design.learning.title")}</h2>
        <p>{t("design.learning.description")}</p>
      </div>
      <div className="v2-learning-grid">
        {steps.map(({ key, Icon }, index) => (
          <article key={key} className="v2-learning-card">
            <div className={`v2-feature-icon v2-feature-${key}`}>
              <Icon className="h-7 w-7" />
            </div>
            <span className="v2-step-number">0{index + 1}</span>
            <h3>{t(`design.learning.${key}.title`)}</h3>
            <p>{t(`design.learning.${key}.body`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
