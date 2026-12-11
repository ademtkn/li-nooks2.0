"use client";
import { CredentialsForm } from "@/components/auth/credentials-form";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { ClassRoom } from "@linooks/contracts";
import { Button, Card, Input, Tabs } from "@linooks/ui/components";
import Link from "next/link";
import { useState } from "react";
import { ApiParentSessionForm, useKidApiSession } from "./api-session";

export function KidEntry() {
  const { locale } = useI18n();
  const session = useKidApiSession();
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState(false);
  const text = (key: Parameters<typeof kidApiText>[1]) => kidApiText(locale, key);
  const individual = USE_API ? (
    session.status === "ready" ? (
      <Card data-theme="light" className="space-y-5 p-6">
        <h2 className="text-xl font-bold">{session.kid?.name}</h2>
        <Button asChild variant="gold">
          <Link href="/kid/home">{text("apiLogin")}</Link>
        </Button>
      </Card>
    ) : (
      <ApiParentSessionForm />
    )
  ) : (
    <Card data-theme="light" className="p-6">
      <h2 className="text-xl font-bold">{text("individual")}</h2>
      <p className="mb-5 mt-2 text-sm leading-6 text-[var(--lk-muted)]">{text("individualLead")}</p>
      <CredentialsForm variant="student" />
    </Card>
  );
  const classroom = (
    <Card data-theme="light" className="space-y-5 p-6">
      <div>
        <h2 className="text-xl font-bold">{text("classroom")}</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--lk-muted)]">{text("classLead")}</p>
      </div>
      {USE_API ? (
        <output className="block rounded-xl bg-[var(--lk-surface-muted)] p-4 text-sm leading-7">
          {text("classUnavailable")}
        </output>
      ) : (
        <>
          <p className="text-xs leading-6 text-[var(--lk-muted)]">{text("classPreview")}</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const raw = String(new FormData(form).get("classCode") ?? "")
                .trim()
                .toUpperCase();
              const parsed = ClassRoom.shape.code.safeParse(raw);
              form.reset();
              const valid = parsed.success && ["1111", "DEMO2A"].includes(parsed.data);
              setError(!valid);
              setPreview(valid);
            }}
            className="space-y-4"
          >
            <Input
              label={text("classCode")}
              name="classCode"
              maxLength={10}
              required
              autoComplete="off"
              hint={text("demoCode")}
            />
            <Button type="submit" variant="gold" className="w-full">
              {text("previewClass")}
            </Button>
          </form>
          {error && (
            <p role="alert" className="text-sm font-bold text-[var(--lk-danger)]">
              {text("classInvalid")}
            </p>
          )}
          {preview && (
            <div className="rounded-xl border border-[var(--lk-border)] p-4">
              <p className="mb-3 font-bold">{text("profilePreview")}</p>
              <Button asChild>
                <Link href="/kid/home">{text("openPreview")}</Link>
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
  return (
    <Tabs
      label={text("individualLead")}
      items={[
        {
          value: "individual",
          label: text("individual"),
          content: (
            <div className="space-y-5">
              {individual}
              {session.status !== "ready" && (
                <Card data-theme="light" className="p-6">
                  <OAuthButtons />
                </Card>
              )}
            </div>
          ),
        },
        { value: "classroom", label: text("classroom"), content: classroom },
      ]}
    />
  );
}
