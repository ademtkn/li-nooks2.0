import { siteConfig } from "@/config/site";
import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import Image from "next/image";
import Link from "next/link";
import { ClockIcon, FacebookIcon, InstagramIcon, MailIcon, PinIcon, YoutubeIcon } from "./icons";

const socialNetworks = [
  { id: "facebook", label: "Facebook", Icon: FacebookIcon },
  { id: "instagram", label: "Instagram", Icon: InstagramIcon },
  { id: "youtube", label: "YouTube", Icon: YoutubeIcon },
] as const;

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const social = socialNetworks.flatMap((network) => {
    const href = siteConfig.social[network.id];
    return href ? [{ ...network, href }] : [];
  });

  return (
    <footer className="relative z-10 px-4 pb-8 pt-16 sm:px-6 sm:pt-20 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Image
              src="/li-nooks-logo-white.png"
              alt="Linooks"
              width={701}
              height={191}
              className="h-11 w-auto"
            />
            <p className="mt-4 max-w-xs text-sm text-white/85">{t("home.download.subtitle")}</p>
          </div>
          <div>
            <h2 className="mb-4 text-lg font-black">{t("footer.contact")}</h2>
            <ul className="space-y-3 text-sm font-bold text-white/90">
              <li className="flex items-center gap-3">
                <MailIcon className="h-5 w-5 text-ln-gold" />
                <a className="hover:underline" href={`mailto:${siteConfig.contactEmail}`}>
                  {siteConfig.contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <PinIcon className="h-5 w-5 text-ln-gold" />
                {t("footer.location")}
              </li>
              <li className="flex items-center gap-3">
                <ClockIcon className="h-5 w-5 text-ln-gold" />
                {t("footer.support")}
              </li>
            </ul>
          </div>
          <div>
            <nav className="flex flex-col items-start gap-3 text-sm font-bold text-white/90">
              <Link className="hover:underline" href="/pricing">
                {t("footer.pricing")}
              </Link>
              <Link className="hover:underline" href="/privacy">
                {t("footer.privacy")}
              </Link>
              <Link className="hover:underline" href="/terms">
                {t("footer.terms")}
              </Link>
            </nav>
            {social.length > 0 && (
              <>
                <h2 className="mb-4 mt-8 text-lg font-black">{t("footer.follow")}</h2>
                <ul className="flex gap-3">
                  {social.map(({ id, label, Icon, href }) => (
                    <li key={id}>
                      <a
                        className="lk-btn lk-btn-sky h-11 min-h-11 w-11 p-0"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                      >
                        <Icon className="h-5 w-5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
        <p className="mt-12 border-t border-white/15 pt-6 text-center text-xs font-semibold text-white/75">
          © {new Date().getFullYear()} Linooks
        </p>
      </div>
    </footer>
  );
}
