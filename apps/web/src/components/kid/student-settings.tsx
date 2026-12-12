"use client";

import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { studentText } from "@/lib/student-copy";
import { Card } from "@linooks/ui/components";
import { ApiSessionControls, ApiSessionGate } from "./api-session";
import { KidShell } from "./kid-shell";

function SettingsContent() {
  const { locale } = useI18n();
  const text = (key: Parameters<typeof studentText>[1], params?: Record<string, string | number>) =>
    studentText(locale, key, params);
  return (
    <KidShell path="/kid/settings" libraryLink={false}>
      <ApiSessionControls />
      <h1 className="mb-6 text-3xl font-black sm:text-5xl">{text("settingsTitle")}</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card data-theme="light" className="kid-card p-6">
          <h2 className="text-xl font-black">{text("language")}</h2>
          <p className="mb-4 mt-2 text-sm text-[var(--lk-muted)]">{text("languageHelp")}</p>
          <LanguageSwitcher
            locale={locale}
            path="/kid/settings"
            label={text("languageHelp")}
            tone="light"
            className="[&_a]:inline-flex [&_a]:min-h-touch [&_a]:min-w-touch [&_a]:items-center [&_a]:justify-center"
          />
        </Card>
        <Card data-theme="light" className="kid-card p-6">
          <h2 className="text-xl font-black">{text("about")}</h2>
          <p className="mt-2 text-sm text-[var(--lk-muted)]">
            {text("aboutBody", { mode: text(USE_API ? "modeConnected" : "modeDemo") })}
          </p>
        </Card>
      </div>
    </KidShell>
  );
}

export function StudentSettings() {
  return (
    <ApiSessionGate path="/kid/settings">
      <SettingsContent />
    </ApiSessionGate>
  );
}
