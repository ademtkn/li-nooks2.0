"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clearSessionCookie } from "@/lib/session";
import { mockAdmin } from "@/mocks/auth";
import { LogOut, Menu } from "lucide-react";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenu}
        aria-label="Menüyü aç"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <p className="text-sm font-medium text-brand-text lg:hidden">Li-Nooks</p>
      <div className="ml-auto flex items-center gap-3">
        <Badge tone="info">Mock</Badge>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium leading-tight">{mockAdmin.name}</p>
          <p className="text-xs text-slate-500">{mockAdmin.email}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            clearSessionCookie();
            window.location.assign("/login");
          }}
        >
          <LogOut className="h-4 w-4" />
          Çıkış
        </Button>
      </div>
    </header>
  );
}
