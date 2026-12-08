"use client";

import { useI18n } from "@/i18n/client";
import { Button, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { KidShell } from "./kid-shell";

export function BookNotFound() {
  const { t } = useI18n();
  return (
    <KidShell path="/kid/home">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-10 text-center">
        <Mascot as={Image} pose="search" width={180} />
        <h1 className="text-3xl font-black">{t("kidFlow.notFoundTitle")}</h1>
        <p className="text-lg">{t("kidFlow.notFoundBody")}</p>
        <Button asChild variant="gold" className="whitespace-normal">
          <Link href="/kid/home">{t("kidFlow.backLibrary")}</Link>
        </Button>
      </div>
    </KidShell>
  );
}
