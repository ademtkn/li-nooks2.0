"use client";

import "./portal.css";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useWorkspace } from "@/components/workspace/provider";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { ClientKey, MessageKey } from "@/i18n/dictionary";
import { cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { StoryIcon } from "../kid/kid-icons";

type Role = "teacher" | "deputy";
const teacherSections: {
  label: ClientKey;
  slug: string;
  icon: "grid" | "book" | "spark" | "star";
}[] = [
  { label: "workspace.overview", slug: "", icon: "grid" },
  { label: "workspace.classes", slug: "classes", icon: "grid" },
  { label: "workspace.students", slug: "students", icon: "grid" },
  { label: "workspace.reading", slug: "reading", icon: "book" },
  { label: "workspace.assignments", slug: "assignments", icon: "book" },
  { label: "workspace.quizzes", slug: "quizzes", icon: "spark" },
  { label: "workspace.library", slug: "library", icon: "book" },
  { label: "workspace.reports", slug: "reports", icon: "star" },
];
const schoolSections: typeof teacherSections = [
  { label: "workspace.overview", slug: "", icon: "grid" },
  { label: "workspace.statistics", slug: "statistics", icon: "star" },
  { label: "workspace.classes", slug: "classes", icon: "grid" },
  { label: "workspace.teachers", slug: "teachers", icon: "grid" },
  { label: "workspace.assignments", slug: "assignments", icon: "book" },
  { label: "workspace.reports", slug: "school-report", icon: "star" },
  { label: "workspace.schoolProfile", slug: "profile", icon: "grid" },
  { label: "workspace.subscription", slug: "school-subscription", icon: "spark" },
];

/** Legacy portal information architecture, with real routes and a shared branded header. */
export function PanelShell({
  locale,
  path,
  logoutHref,
  children,
  role: givenRole,
}: {
  locale: Locale;
  path?: string;
  nav?: { label: MessageKey; href?: string }[];
  logoutHref?: string;
  children: ReactNode;
  role?: Role;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname().replace(/^\/(en|ru|ky)(?=\/|$)/, "");
  const current = pathname || path || "/dashboard";
  const role = givenRole ?? (current.startsWith("/deputy-dashboard") ? "deputy" : "teacher");
  const { state } = useWorkspace(role);
  const base = role === "teacher" ? "/dashboard" : "/deputy-dashboard";
  const sections = role === "teacher" ? teacherSections : schoolSections;
  const [query, setQuery] = useState("");
  const localized = (href: string) =>
    locale === "en" ? href : `${href}${href.includes("?") ? "&" : "?"}lang=${locale}`;
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(
      localized(
        `${base}/${role === "teacher" ? "library" : "teachers"}?q=${encodeURIComponent(query.trim())}`,
      ),
    );
  }
  return (
    <div data-theme="light" className="portal-app">
      <a href="#main" className="portal-skip">
        {t("common.skip")}
      </a>
      <div className="portal-brand-strip">
        <div className="portal-container">
          <span>
            {t(role === "teacher" ? "workspace.teacherPortal" : "workspace.schoolPortal")}
          </span>
          <span className="portal-demo">
            <span aria-hidden="true">●</span>
            {t("common.demo")}
          </span>
        </div>
      </div>
      <header className="portal-header">
        <div className="portal-container portal-header-main">
          <Link href={localized(base)} aria-label="Li-Nooks" className="portal-logo">
            <Image src="/li-nooks-logo.png" width={701} height={191} priority alt="Li-Nooks" />
          </Link>
          <search className="portal-search">
            <form onSubmit={search} className="flex w-full">
              <label htmlFor={`portal-search-${role}`} className="sr-only">
                {t(role === "teacher" ? "workspace.searchLibrary" : "workspace.searchTeachers")}
              </label>
              <input
                id={`portal-search-${role}`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(
                  role === "teacher" ? "workspace.searchLibrary" : "workspace.searchTeachers",
                )}
                maxLength={120}
              />
              <button type="submit" aria-label={t("workspace.search")}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m16 16 5 5" />
                </svg>
              </button>
            </form>
          </search>
          <div className="portal-header-tools">
            <LanguageSwitcher
              locale={locale}
              path={current}
              label={t("common.language")}
              tone="light"
              compact
            />
            <details className="portal-account">
              <summary>
                <span className="portal-avatar" aria-hidden="true">
                  <StoryIcon kind="grid" className="h-5 w-5" />
                </span>
                <span>{role === "teacher" ? state.profile.name : state.school.name}</span>
                <span aria-hidden="true">⌄</span>
              </summary>
              <div className="portal-account-menu">
                <Link href={localized(`${base}/profile`)}>{t("workspace.profile")}</Link>
                {role === "teacher" && (
                  <Link href={localized(`${base}/classes`)}>{t("workspace.classSettings")}</Link>
                )}
                <Link
                  href={localized(logoutHref ?? (role === "teacher" ? "/login" : "/login-deputy"))}
                >
                  {t("panels.backToSignIn")}
                </Link>
              </div>
            </details>
          </div>
        </div>
        <div className="portal-nav-wrap">
          <nav className="portal-container portal-nav" aria-label={t("panels.navigation")}>
            {sections.map((item) => {
              const href = item.slug ? `${base}/${item.slug}` : base;
              const active = item.slug
                ? current === href || current.startsWith(`${href}/`)
                : current === base;
              return (
                <Link
                  key={item.label}
                  href={localized(href)}
                  aria-current={active ? "page" : undefined}
                  className={cn("portal-nav-link", active && "is-active")}
                >
                  <StoryIcon kind={item.icon} className="h-4 w-4" />
                  {t(item.label)}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="main" className="portal-container portal-main">
        {children}
      </main>
      <footer className="portal-container portal-footer">
        <span>Li-Nooks · {t("workspace.footer")}</span>
        <Link href="/privacy">{t("footer.privacy")}</Link>
      </footer>
    </div>
  );
}
