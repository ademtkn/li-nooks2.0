"use client";

import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { LibraryProvider } from "@/lib/library";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname) setOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-slate-100">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        İçeriğe geç
      </a>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-brand-dark/40 lg:hidden"
          aria-label="Menüyü kapat"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <Sidebar open={open} pathname={pathname} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setOpen(true)} />
        <main id="icerik" className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <LibraryProvider>{children}</LibraryProvider>
        </main>
      </div>
    </div>
  );
}
