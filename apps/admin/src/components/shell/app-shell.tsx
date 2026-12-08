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

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeDesktopDrawer = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeDesktopDrawer);
    return () => desktop.removeEventListener("change", closeDesktopDrawer);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--lk-bg)" }}>
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        İçeriğe geç
      </a>
      <Sidebar open={open} pathname={pathname} onClose={() => setOpen(false)} />
      <div className="min-w-0 lg:pl-[272px]">
        <Topbar onMenu={() => setOpen(true)} pathname={pathname} />
        <main
          id="icerik"
          tabIndex={-1}
          className="mx-auto max-w-[1480px] px-4 py-6 sm:px-8 sm:py-8 xl:px-10"
        >
          <LibraryProvider>{children}</LibraryProvider>
        </main>
      </div>
    </div>
  );
}
