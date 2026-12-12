"use client";

import { useI18n } from "@/i18n/client";
import { studentText } from "@/lib/student-copy";
import { Button } from "@linooks/ui/components";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useStudentProfile } from "./student-hooks";

/**
 * One bottom panel for UI-12 and UI-21: it opens over whichever tab the child is on and, when it
 * closes, leaves that tab untouched. Native <dialog> gives focus containment and Escape.
 */
export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locale } = useI18n();
  const profile = useStudentProfile();
  const dialog = useRef<HTMLDialogElement>(null);
  const text = (key: Parameters<typeof studentText>[1]) => studentText(locale, key);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape is handled natively by <dialog>; the click only closes on the backdrop.
    <dialog
      ref={dialog}
      data-theme="light"
      className="kid-sheet"
      aria-labelledby="kid-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="kid-sheet-inner">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="kid-sheet-title" className="text-xl font-black">
              {text("sheetTitle")}
            </h2>
            <p className="text-sm font-bold text-[var(--lk-muted)]">{profile.name}</p>
          </div>
          <Button variant="outline" size="sm" onClick={onClose} className="min-h-touch">
            {text("close")}
          </Button>
        </div>
        <ul className="mt-5 grid gap-3">
          <li>
            <Button asChild variant="navy" className="w-full">
              <Link href="/kid/profile" onClick={onClose}>
                {text("myProfile")}
              </Link>
            </Button>
          </li>
          <li>
            <Button asChild variant="sky" className="w-full">
              <Link href="/kid/settings" onClick={onClose}>
                {text("settings")}
              </Link>
            </Button>
          </li>
        </ul>
      </div>
    </dialog>
  );
}
