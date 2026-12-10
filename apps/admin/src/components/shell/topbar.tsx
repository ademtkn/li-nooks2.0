"use client";

import { isNavActive, navGroups } from "@/components/shell/nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clearSessionCookie } from "@/lib/session";
import { mockAdmin } from "@/mocks/auth";
import { ThemeToggle } from "@linooks/ui/components";
import { ChevronRight, LogOut, Menu } from "lucide-react";
import Link from "next/link";

export function Topbar({ onMenu, pathname }: { onMenu: () => void; pathname: string }) {
  const section = navGroups
    .flatMap((group) => group.items)
    .find((item) => isNavActive(pathname, item.href));
  const child = pathname.endsWith("/new")
    ? "Yeni kitap"
    : pathname.endsWith("/edit")
      ? "Book Studio"
      : null;
  return (
    <header className="sticky top-0 z-20 flex min-h-20 items-center gap-4 border-b border-slate-200 bg-white px-4 sm:px-8 xl:px-10">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenu}
        aria-label="Menüyü aç"
        aria-haspopup="dialog"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <nav aria-label="İçerik yolu" className="flex min-w-0 items-center gap-2 text-[13px]">
        <Link href="/" className="hidden text-slate-500 sm:inline">
          Çalışma alanı
        </Link>
        <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
        <span className="truncate font-medium">{section?.label ?? "Yönetim"}</span>
        {child && (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="hidden font-medium sm:inline">{child}</span>
          </>
        )}
      </nav>
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
        <span className="hidden xl:inline-flex">
          <Badge tone="info">Demo</Badge>
        </span>
        <ThemeToggle lightLabel="Açık görünüme geç" darkLabel="Koyu görünüme geç" />
        <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 md:flex">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xs font-semibold">
            LN
          </span>
          <div className="text-left">
            <p className="text-xs font-semibold leading-5">{mockAdmin.name}</p>
            <p className="text-[11px] text-slate-500">Yönetici · Demo</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Oturumu kapat"
          title="Oturumu kapat"
          onClick={async () => {
            await fetch("/api/store-session", {
              method: "DELETE",
              credentials: "same-origin",
            }).catch(() => undefined);
            clearSessionCookie();
            window.location.assign("/login");
          }}
        >
          <LogOut className="h-[18px] w-[18px]" />
        </Button>
      </div>
    </header>
  );
}
