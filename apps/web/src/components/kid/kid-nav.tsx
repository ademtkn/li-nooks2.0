"use client";

import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { studentText } from "@/lib/student-copy";
import { Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";
import { useKidApiSession } from "./kid-session";
import { ProfileSheet } from "./profile-sheet";
import { useStudentProfile } from "./student-hooks";

const paths = {
  browse: "M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  search:
    "M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.3 4.3-1.4 1.4-4.3-4.3A7.5 7.5 0 1 1 10.5 3m0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11",
  library:
    "M12 21s-7.5-4.6-9.5-9.2C1.2 8.7 3 5.5 6.2 5.5c1.9 0 3.2 1 3.8 2.1.6-1.1 1.9-2.1 3.8-2.1 3.2 0 5 3.2 3.7 6.3C19.5 16.4 12 21 12 21",
  assignments:
    "M9 2h6a1 1 0 0 1 1 1v1h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V3a1 1 0 0 1 1-1m1 2v2h4V4zM7 11h10v2H7zm0 4h7v2H7z",
} as const;

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d={paths[name]} />
    </svg>
  );
}

function NavLink({
  href,
  icon,
  label,
  current,
}: { href: string; icon: keyof typeof paths; label: string; current: boolean }) {
  return (
    <Link href={href} className="kid-nav-item" aria-current={current ? "page" : undefined}>
      <Icon name={icon} />
      {label}
    </Link>
  );
}

/** Browse · Search · avatar (profile sheet) · My Library · Assignments. */
export function KidNav({ path }: { path: string }) {
  const { locale } = useI18n();
  const profile = useStudentProfile();
  const session = useKidApiSession();
  const [open, setOpen] = useState(false);
  const text = (key: Parameters<typeof studentText>[1]) => studentText(locale, key);
  if (USE_API && session.status !== "ready") return null;
  let avatar: ReactNode;
  if (profile.avatarUrl) {
    avatar = <img src={profile.avatarUrl} alt="" width={56} height={56} />;
  } else {
    avatar = (
      <Mascot
        as={Image}
        pose="wave"
        width={112}
        sizes="56px"
        style={{ objectPosition: "50% 8%" }}
      />
    );
  }
  return (
    <>
      <nav aria-label={text("navLabel")} className="kid-nav">
        <ul>
          <li>
            <NavLink
              href="/kid/home"
              icon="browse"
              label={text("navBrowse")}
              current={path === "/kid/home" || path.startsWith("/kid/book/")}
            />
          </li>
          <li>
            <NavLink
              href="/kid/explore"
              icon="search"
              label={text("navSearch")}
              current={path === "/kid/explore"}
            />
          </li>
          <li>
            <button
              type="button"
              className="kid-nav-item"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-label={`${text("navProfile")}: ${profile.name}`}
              onClick={() => setOpen(true)}
            >
              <span className="kid-nav-avatar">{avatar}</span>
            </button>
          </li>
          <li>
            <NavLink
              href="/kid/library"
              icon="library"
              label={text("navLibrary")}
              current={path === "/kid/library"}
            />
          </li>
          <li>
            <NavLink
              href="/kid/assignments"
              icon="assignments"
              label={text("navAssignments")}
              current={path === "/kid/assignments"}
            />
          </li>
        </ul>
      </nav>
      <ProfileSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
