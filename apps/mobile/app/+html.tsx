import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

/** Expo web accessibility defaults; native screens use the same 48pt controls. */
export default function Html({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#16257D" />
        <ScrollViewStyleReset />
        <style>
          {
            ":focus-visible{outline:3px solid #C08A00!important;outline-offset:3px}body{background:#16257D}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms!important;transition-duration:0.01ms!important;scroll-behavior:auto!important}}"
          }
        </style>
      </head>
      <body>{children}</body>
    </html>
  );
}
