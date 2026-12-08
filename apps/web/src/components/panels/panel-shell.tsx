import type { Locale } from "@/i18n/config";
import { type MessageKey, getTranslator } from "@/i18n/dictionary";
import { quizText } from "@/lib/quiz-copy";
import { Badge, cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { StoryIcon } from "../kid/kid-icons";
import { LanguageSwitcher } from "../language-switcher";

/** Adult workspaces use a quiet light canvas and a distinct navy navigation rail. */
export function PanelShell({
  locale,
  path,
  nav,
  logoutHref,
  children,
}: {
  locale: Locale;
  path: string;
  nav: { label: MessageKey; href?: string }[];
  logoutHref: string;
  children: ReactNode;
}) {
  const t = getTranslator(locale);
  const workspace = quizText(
    locale,
    path === "/deputy-dashboard" ? "schoolWorkspace" : "teacherWorkspace",
  );
  const navigation = (mobile = false) => (
    <nav
      aria-label={t("panels.navigation")}
      className={cn("flex gap-2", mobile ? "overflow-x-auto pb-1" : "flex-col")}
    >
      {nav.map((item, index) =>
        item.href ? (
          <Link
            key={item.label}
            href={item.href}
            aria-current={item.href === path ? "page" : undefined}
            className={cn(
              "flex min-h-12 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-semibold motion-safe:transition-colors",
              item.href === path
                ? "bg-[var(--lk-accent)] text-[var(--lk-on-accent)]"
                : "text-[var(--lk-muted)] hover:bg-[var(--lk-surface-raised)]",
            )}
          >
            <StoryIcon kind={index === 0 ? "grid" : "book"} className="h-5 w-5 shrink-0" />
            {t(item.label)}
          </Link>
        ) : (
          <span
            key={item.label}
            aria-disabled="true"
            className="flex min-h-12 shrink-0 items-center gap-3 rounded-xl px-4 text-sm text-[var(--lk-muted)]"
          >
            <StoryIcon kind={index === 1 ? "book" : "star"} className="h-5 w-5 shrink-0" />
            {t(item.label)}
            <small className="ml-auto rounded-md border border-[var(--lk-border)] px-1.5 py-0.5 text-[10px]">
              {t("common.soon")}
            </small>
          </span>
        ),
      )}
    </nav>
  );
  return (
    <div data-theme="light" className="min-h-screen bg-[var(--lk-bg)] text-[var(--lk-text)]">
      <aside
        data-theme="dark"
        className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-[var(--lk-border)] bg-[var(--lk-bg)] px-5 py-8 text-[var(--lk-text)] lg:flex"
      >
        <Image
          src="/li-nooks-logo-white.png"
          alt="Li-Nooks"
          priority
          width={701}
          height={191}
          className="mb-3 h-auto w-36"
        />
        <p className="text-xs font-medium text-[var(--lk-muted)]">{workspace}</p>
        <div className="mt-10">{navigation()}</div>
        <div className="mt-auto rounded-2xl border border-[var(--lk-border)] bg-[var(--lk-surface)] p-4">
          <StoryIcon kind="spark" className="mb-3 h-6 w-6 text-[var(--lk-accent)]" />
          <p className="text-sm font-semibold">{quizText(locale, "workspaceHint")}</p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--lk-muted)]">
            {t("panels.demoNote")}
          </p>
        </div>
        <Link
          href={logoutHref}
          className="mt-5 flex min-h-12 items-center gap-2 px-2 text-xs font-semibold text-[var(--lk-muted)] hover:text-[var(--lk-text)]"
        >
          <StoryIcon kind="arrow" className="h-4 w-4 rotate-180" />
          {t("panels.backToSignIn")}
        </Link>
      </aside>
      <div className="lg:pl-64">
        <header className="border-b border-[var(--lk-border)] bg-[var(--lk-surface)] px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Image
                src="/li-nooks-logo.png"
                alt="Li-Nooks"
                width={701}
                height={191}
                className="h-auto w-28 lg:hidden"
              />
              <div className="hidden lg:block">
                <p className="text-sm font-semibold">{workspace}</p>
                <p className="mt-1 text-xs text-[var(--lk-muted)]">
                  {quizText(locale, "workspaceHint")}
                </p>
              </div>
              <Badge tone="info">{t("common.demo")}</Badge>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSwitcher
                locale={locale}
                path={path}
                label={t("common.language")}
                tone="light"
                compact
                className="[&_a]:inline-flex [&_a]:min-h-12 [&_a]:min-w-12 [&_a]:items-center [&_a]:justify-center"
              />
              <Link
                href={logoutHref}
                className="inline-flex min-h-12 items-center text-xs font-semibold underline lg:hidden"
              >
                {t("panels.backToSignIn")}
              </Link>
            </div>
          </div>
          <div className="mt-4 lg:hidden">{navigation(true)}</div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
          <p className="mb-6 flex items-start gap-2 text-xs leading-relaxed text-[var(--lk-muted)] lg:hidden">
            <StoryIcon kind="spark" className="h-4 w-4 shrink-0" />
            {t("panels.demoNote")}
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
