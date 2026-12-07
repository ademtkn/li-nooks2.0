import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** shadcn tarzı sınıf birleştirici: koşullu sınıflar + Tailwind çakışma çözümü. */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
