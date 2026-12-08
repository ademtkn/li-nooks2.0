import { LOCALE_PARAM, type Locale, localeNames, locales } from "@/i18n/config";
import { cn } from "@linooks/ui/components";

/**
 * Düz bağlantılar: JS olmadan çalışır, tam sayfa yükler (önbellekte eski dil kalmaz)
 * ve middleware seçimi çereze yazar.
 */
export function LanguageSwitcher({
  locale,
  path,
  label,
  tone = "dark",
  compact = false,
  className,
}: {
  locale: Locale;
  path: string;
  label: string;
  tone?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex items-center gap-1 rounded-pill p-1",
        tone === "dark" ? "bg-white/10" : "bg-slate-100",
        className,
      )}
    >
      {locales.map((code) => {
        const active = code === locale;
        return (
          <a
            key={code}
            href={`${path}?${LOCALE_PARAM}=${code}`}
            hrefLang={code}
            lang={code}
            aria-current={active ? "true" : undefined}
            className={cn(
              "inline-flex min-h-12 min-w-12 items-center justify-center rounded-pill px-2.5 py-1.5 text-xs font-extrabold transition-colors",
              !compact && "md:px-4 md:text-sm",
              tone === "dark" &&
                (active ? "bg-white text-ln-navy" : "text-white/90 hover:bg-white/15"),
              tone === "light" &&
                (active ? "bg-ln-navy text-white" : "text-slate-700 hover:bg-white"),
            )}
          >
            <span className={compact ? undefined : "md:hidden"}>
              {code.toUpperCase()}
              <span className="sr-only"> {localeNames[code]}</span>
            </span>
            {!compact && <span className="hidden md:inline">{localeNames[code]}</span>}
          </a>
        );
      })}
    </nav>
  );
}
