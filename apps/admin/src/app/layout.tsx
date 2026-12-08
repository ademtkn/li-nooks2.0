import { Providers } from "@/components/providers";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "@linooks/ui/styles.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: { default: "Li-Nooks Admin", template: "%s · Li-Nooks Admin" },
  description: "Li-Nooks kitap stüdyosu ve kurum yönetimi",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" data-theme="light" suppressHydrationWarning>
      <body className={`${inter.variable} admin-app font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
