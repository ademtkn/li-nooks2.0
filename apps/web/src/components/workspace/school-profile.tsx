"use client";
import { useI18n } from "@/i18n/client";
import type { WorkspaceRole } from "@/lib/workspace-store";
import { Button, Input, Select } from "@linooks/ui/components";
import { useState } from "react";
import { useWorkspace } from "./provider";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  useWorkspaceText,
  workspaceErrorKey,
} from "./shared-ui";

export function WorkspaceProfile({ role }: { role: WorkspaceRole }) {
  const { state, store, actor } = useWorkspace(role);
  const t = useWorkspaceText();
  const { locale: currentLocale } = useI18n();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email ?? "");
  const [locale, setLocale] = useState(state.profile.locale);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const reset = () => {
    setName(state.profile.name);
    setEmail(state.profile.email ?? "");
    setLocale(state.profile.locale);
    setNotice("");
  };
  return (
    <>
      <WorkspaceHeading title={t("profile")} description={t("profileLead")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <WorkspaceSection title={t("account")}>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              try {
                store.updateProfile(actor, {
                  name: name.trim(),
                  email: email.trim() || null,
                  locale,
                });
                setNotice(t("saved"));
                setError(false);
              } catch (caught) {
                setNotice(t(workspaceErrorKey(caught)));
                setError(true);
              }
            }}
          >
            <Input
              label={t("displayName")}
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
            />
            <Input
              label={t("email")}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
            />
            <Select
              label={t("locale")}
              value={locale}
              onChange={(event) => setLocale(event.target.value as typeof locale)}
            >
              <option value="en">{t("english")}</option>
              <option value="ru">{t("russian")}</option>
              <option value="ky">{t("kyrgyz")}</option>
            </Select>
            <p className="text-xs leading-6 text-[var(--lk-muted)]">{t("profileNotice")}</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit">{t("save")}</Button>
              <Button variant="outline" onClick={reset}>
                {t("reset")}
              </Button>
            </div>
            {notice && <WorkspaceNotice error={error}>{notice}</WorkspaceNotice>}
          </form>
        </WorkspaceSection>
        <WorkspaceSection title={t("demoIdentity")}>
          <dl className="space-y-5 text-sm">
            <div>
              <dt className="text-[var(--lk-muted)]">{t("role")}</dt>
              <dd className="mt-2 font-semibold">
                {t(role === "deputy" ? "schoolManager" : "teacherRole")}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--lk-muted)]">{t("school")}</dt>
              <dd className="mt-2 font-semibold">
                {t("school")} · {actor.schoolId}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--lk-muted)]">{t("language")}</dt>
              <dd className="mt-2 font-semibold">
                {t(
                  currentLocale === "en"
                    ? "english"
                    : currentLocale === "ru"
                      ? "russian"
                      : "kyrgyz",
                )}
              </dd>
            </div>
          </dl>
        </WorkspaceSection>
      </div>
      <WorkspaceDemoNote />
    </>
  );
}
