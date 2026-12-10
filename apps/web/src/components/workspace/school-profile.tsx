"use client";

import { useI18n } from "@/i18n/client";
import type { WorkspaceRole } from "@/lib/workspace-store";
import { Badge, Button, Input } from "@linooks/ui/components";
import { useRef, useState } from "react";
import { useWorkspace } from "./provider";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  useWorkspaceText,
  workspaceErrorKey,
} from "./shared-ui";

async function readRasterLogo(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 2 * 1024 * 1024 ||
    file.size === 0
  )
    throw new Error("invalid image");
  const image = await createImageBitmap(file);
  if (!image.width || !image.height) {
    image.close();
    throw new Error("invalid image");
  }
  image.close();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("invalid image"));
    reader.onerror = () => reject(new Error("invalid image"));
    reader.readAsDataURL(file);
  });
}

export function WorkspaceProfile({ role }: { role: WorkspaceRole }) {
  const { state, store, actor } = useWorkspace(role);
  const t = useWorkspaceText();
  const { locale } = useI18n();
  const [name, setName] = useState(state.school.name);
  const [email, setEmail] = useState(state.schoolContact.email ?? "");
  const [phone, setPhone] = useState(state.schoolContact.phone ?? "");
  const [logoUrl, setLogoUrl] = useState(state.school.logoUrl);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [loadingLogo, setLoadingLogo] = useState(false);
  const logoRequest = useRef(0);
  const reset = () => {
    logoRequest.current++;
    setLoadingLogo(false);
    setName(state.school.name);
    setEmail(state.schoolContact.email ?? "");
    setPhone(state.schoolContact.phone ?? "");
    setLogoUrl(state.school.logoUrl);
    setNotice("");
    setError(false);
  };
  return (
    <>
      <WorkspaceHeading title={t("profileSettings")} description={t("schoolProfileLead")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <WorkspaceSection title={t("schoolContact")}>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (loadingLogo) return;
              try {
                store.updateSchool(actor, {
                  name: name.trim(),
                  email: email.trim() || null,
                  phone: phone.trim() || null,
                  logoUrl,
                });
                setNotice(t("schoolProfileSaved"));
                setError(false);
              } catch (caught) {
                setNotice(t(workspaceErrorKey(caught)));
                setError(true);
              }
            }}
          >
            <Input
              label={t("schoolName")}
              required
              value={name}
              maxLength={120}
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
            <Input
              label={t("phone")}
              type="tel"
              value={phone}
              maxLength={30}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="off"
            />
            <div className="rounded-xl border border-[var(--lk-border)] p-5">
              <p className="mb-4 text-sm font-semibold">{t("schoolLogo")}</p>
              {logoUrl ? (
                <img
                  src={logoUrl}
                  width={120}
                  height={120}
                  alt={t("logoAlt", { name })}
                  className="mb-5 h-32 w-32 rounded-xl bg-[var(--lk-surface-muted)] object-contain p-3"
                />
              ) : (
                <p className="mb-5 text-sm text-[var(--lk-muted)]">{t("noLogo")}</p>
              )}
              <Input
                label={t("schoolLogo")}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hint={t("schoolLogoHint")}
                disabled={loadingLogo}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  const request = ++logoRequest.current;
                  setLoadingLogo(true);
                  setNotice("");
                  try {
                    const value = await readRasterLogo(file);
                    if (request !== logoRequest.current) return;
                    setLogoUrl(value);
                    setError(false);
                    setNotice(t("schoolLogoReady"));
                  } catch {
                    if (request === logoRequest.current) {
                      setNotice(t("schoolLogoInvalid"));
                      setError(true);
                    }
                  } finally {
                    if (request === logoRequest.current) setLoadingLogo(false);
                  }
                }}
              />
              {logoUrl && (
                <Button
                  className="mt-4"
                  variant="outline"
                  onClick={() => {
                    logoRequest.current++;
                    setLoadingLogo(false);
                    setLogoUrl(null);
                    setNotice("");
                  }}
                >
                  {t("removeLogo")}
                </Button>
              )}
            </div>
            <p className="text-xs leading-6 text-[var(--lk-muted)]">{t("profileNotice")}</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={loadingLogo} loading={loadingLogo}>
                {t("save")}
              </Button>
              <Button variant="outline" onClick={reset}>
                {t("reset")}
              </Button>
            </div>
            {notice && <WorkspaceNotice error={error}>{notice}</WorkspaceNotice>}
          </form>
        </WorkspaceSection>
        <WorkspaceSection title={t("demoIdentity")}>
          <Badge tone="info">{t("schoolManager")}</Badge>
          <dl className="mt-6 space-y-5 text-sm">
            <div>
              <dt className="text-[var(--lk-muted)]">{t("displayName")}</dt>
              <dd className="mt-2 font-semibold">{state.profile.name}</dd>
            </div>
            <div>
              <dt className="text-[var(--lk-muted)]">{t("schoolName")}</dt>
              <dd className="mt-2 font-semibold">{state.school.name}</dd>
            </div>
            <div>
              <dt className="text-[var(--lk-muted)]">{t("language")}</dt>
              <dd className="mt-2 font-semibold">
                {t(locale === "en" ? "english" : locale === "ru" ? "russian" : "kyrgyz")}
              </dd>
            </div>
          </dl>
        </WorkspaceSection>
      </div>
      <WorkspaceDemoNote />
    </>
  );
}
