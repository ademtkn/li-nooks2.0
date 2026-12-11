"use client";

import { BrandMark } from "@/components/brand-mark";
import { isNavActive, navGroups } from "@/components/shell/nav";
import { BookOpen, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

function Navigation({ pathname, onClose }: { pathname: string; onClose?: () => void }) {
  const apiStore =
    process.env.NEXT_PUBLIC_USE_MOCKS === "false" && isNavActive(pathname, "/tools/store-items");
  const apiStudio =
    process.env.NEXT_PUBLIC_USE_MOCKS === "false" &&
    (pathname === "/books/new" || /^\/books\/[^/]+\/edit\/?$/.test(pathname));
  return (
    <>
      <div className="flex min-h-24 items-center gap-3 border-b border-white/[0.08] px-6">
        <BrandMark className="h-10 w-10 !text-[#65d6c2]" />
        <div>
          <p className="text-lg font-semibold tracking-tight text-white">
            Li-Nooks <span className="font-normal text-white/60">Studio</span>
          </p>
          <p className="mt-0.5 text-[11px] font-medium tracking-wide text-[#8b9ab5]">
            İÇERİK VE KURUM YÖNETİMİ
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü kapat"
            className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav aria-label="Ana menü" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8190ab]">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isNavActive(pathname, item.href) ? "page" : undefined}
                      className="admin-nav-link"
                      onClick={onClose}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#92e5d8]">
          <BookOpen className="h-4 w-4" />
          {apiStore
            ? "API mağaza çalışma alanı"
            : apiStudio
              ? "Studio ve API ses alanı"
              : "Demo çalışma alanı"}
        </div>
        <p className="mt-2 text-[11px] leading-5 text-[#9cabc3]">
          {apiStore
            ? "Mağaza değişiklikleri API veritabanına kaydedilir. Book Studio ve diğer yönetim ekranları yerel demodur."
            : apiStudio
              ? "API ses kartındaki işler sunucuya kaydedilir. Kitap editörü ve yerel önizleme bu tarayıcıda saklanır."
              : "Değişiklikler bu tarayıcıda saklanır. Canlı içerik ve ödemeler etkilenmez."}
        </p>
      </div>
    </>
  );
}

export function Sidebar({
  open,
  pathname,
  onClose,
}: { open: boolean; pathname: string; onClose: () => void }) {
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = drawer.current;
    if (open && !element?.open) element?.showModal();
    else if (!open && element?.open) element.close();
  }, [open]);
  return (
    <>
      <aside className="admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col lg:flex">
        <Navigation pathname={pathname} />
      </aside>
      <dialog
        ref={drawer}
        className="admin-sidebar admin-drawer fixed inset-y-0 left-0 m-0 h-[100dvh] max-h-none w-[min(320px,90vw)] max-w-none flex-col border-0 p-0 backdrop:bg-[#10182b]/60 lg:hidden"
        aria-label="Yönetim menüsü"
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClose={onClose}
      >
        <Navigation pathname={pathname} onClose={onClose} />
      </dialog>
    </>
  );
}
