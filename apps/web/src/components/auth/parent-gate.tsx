"use client";

import { useI18n } from "@/i18n/client";
import { Button } from "@linooks/ui/components";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Field } from "./field";

const digit = () => 6 + Math.floor(Math.random() * 4);
const newQuestion = () => ({ a: digit(), b: digit() });

/**
 * Veli kapısı: ayar, kayıt ve ödeme adımları bunun arkasında durur.
 * Ara çözüm (çarpma sorusu) — mobil şartname S-90'daki veli şifresi doğrulaması
 * API hazır olunca bunun yerini alır.
 */
export function ParentGate({
  label,
  variant = "white",
  className,
  children,
}: {
  label: string;
  variant?: "white" | "gold" | "sky" | "navy";
  className?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // Soru yalnızca açılışta üretilir: sunucu ve istemci çıktısı aynı kalsın.
  const [question, setQuestion] = useState<ReturnType<typeof newQuestion> | null>(null);
  const [passed, setPassed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!question || !dialog.current?.open) return;
    if (passed) title.current?.focus();
    else dialog.current.querySelector<HTMLInputElement>("input")?.focus();
  }, [passed, question]);

  function open() {
    setQuestion(newQuestion());
    setPassed(false);
    setError("");
    dialog.current?.showModal();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = Number(new FormData(event.currentTarget).get("answer"));
    event.currentTarget.reset();
    if (question && answer === question.a * question.b) {
      setPassed(true);
      return;
    }
    setQuestion(newQuestion());
    setError(t("gate.wrong"));
  }

  return (
    <>
      <Button variant={variant} className={className} onClick={open} aria-haspopup="dialog">
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => {
          setPassed(false);
          setQuestion(null);
          setError("");
        }}
        className="ln-light max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-white p-6 text-ln-navy backdrop:bg-black/60"
      >
        <h2 ref={title} id={titleId} tabIndex={-1} className="mb-4 text-center text-2xl font-black">
          {passed ? label : t("gate.title")}
        </h2>
        <p className="mb-4 text-center text-xs font-bold text-ln-navy/80">{t("gate.demoNotice")}</p>
        {passed && children}
        {!passed && question && (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-center text-sm font-bold">{t("gate.help")}</p>
            <Field
              name="answer"
              inputMode="numeric"
              autoComplete="off"
              label={t("gate.question", question)}
              error={error || undefined}
            />
            <Button type="submit" variant="navy" className="w-full">
              {t("gate.continue")}
            </Button>
          </form>
        )}
        <form method="dialog" className="mt-4 flex justify-center">
          <button type="submit" className="min-h-touch px-6 font-extrabold underline">
            {t("w24")}
          </button>
        </form>
      </dialog>
    </>
  );
}
