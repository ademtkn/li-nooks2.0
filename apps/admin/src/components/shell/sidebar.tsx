"use client";

import { BrandMark } from "@/components/brand-mark";
import { isNavActive, navGroups } from "@/components/shell/nav";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/cn";
import Link from "next/link";

export function Sidebar({ open, pathname }: { open: boolean; pathname: string }) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-dark-deep text-brand-on-dark transition-transform lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex items-center gap-3 px-4 py-4">
        <BrandMark />
        <div>
          <p className="text-sm font-semibold leading-tight">Li-Nooks</p>
          <p className="text-xs text-white/60">Yönetim</p>
        </div>
      </div>
      <Separator />
      <nav aria-label="Ana menü" className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wide text-white/40">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isNavActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white",
                        active && "bg-white/10 text-white",
                      )}
                    >
                      <Icon
                        className={cn("h-4 w-4", active ? "text-brand-accent" : "text-white/70")}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <p className="px-4 py-3 text-xs text-white/40">admin.li-nooks.kg · mock</p>
    </aside>
  );
}
