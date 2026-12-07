"use client";

import { useI18n } from "@/i18n/client";
import { Button, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main id="main" className="lk-page grid place-items-center px-6 text-center">
      <title>{`${t("notFound.title")} — li-nooks`}</title>
      <div className="flex flex-col items-center gap-5">
        <Mascot as={Image} pose="sad" width={288} className="h-auto w-56 sm:w-72" />
        <h1 className="text-3xl font-black">{t("notFound.title")}</h1>
        <Button asChild variant="gold" size="lg">
          <Link href="/">{t("w533")}</Link>
        </Button>
      </div>
    </main>
  );
}
