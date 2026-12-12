"use client";

import { useI18n } from "@/i18n/client";
import { favoriteStore } from "@/lib/favorites-store";
import { USE_API } from "@/lib/kid-api-config";
import { studentApi } from "@/lib/student-api";
import { favoritesOf } from "@/lib/student-logic";
import { mockHome } from "@/mocks/data";
import { useQuery } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { useKidApiSession } from "./kid-session";

/** Who is reading: the chosen child in connected mode, one synthetic demo child otherwise. */
export function useStudentProfile() {
  const session = useKidApiSession();
  if (USE_API && session.kid)
    return {
      key: `kid-${session.kid.id}`,
      name: session.kid.name,
      avatarUrl: session.kid.avatarUrl,
    };
  return { key: "demo", name: mockHome({ popular: "", new: "" }).greetingName, avatarUrl: null };
}

function useScoped<T>(name: string, run: () => Promise<T>) {
  const { locale } = useI18n();
  const session = useKidApiSession();
  return useQuery({
    queryKey: USE_API
      ? ["connected", session.revision, session.kid?.id, name, locale]
      : [`demo-student-${name}`, locale],
    retry: USE_API ? false : 1,
    queryFn: run,
  });
}

export function useStudentLogs() {
  const { locale } = useI18n();
  return useScoped("logs", () => studentApi.logs(locale));
}
export function useStudentStats() {
  const { locale } = useI18n();
  return useScoped("stats", () => studentApi.stats(locale));
}
export function useStudentBooks() {
  const { locale } = useI18n();
  return useScoped("books", () => studentApi.books(locale));
}
export function useStudentAssignments() {
  return useScoped("assignments", () => studentApi.assignments());
}

/** A stable "now" for one screen visit, so counters and labels agree with each other. */
export function useNow() {
  return useState(() => new Date())[0];
}

export function useFavorites() {
  const profile = useStudentProfile();
  const map = useSyncExternalStore(
    favoriteStore.subscribe,
    favoriteStore.getSnapshot,
    favoriteStore.getServerSnapshot,
  );
  const ids = favoritesOf(map, profile.key);
  return {
    ids,
    has: (bookId: number) => ids.includes(bookId),
    toggle: (bookId: number) => favoriteStore.toggle(profile.key, bookId),
  };
}
