import { siteConfig } from "@/config/site";
import { cn } from "@linooks/ui/components";
import Image from "next/image";

type Labels = { appStore: string; googlePlay: string; soon: string };

const badges = [
  { id: "appStore", src: "/home/appstore.png" },
  { id: "googlePlay", src: "/home/playstore.png" },
] as const;

/** Adres tanımlı değilse rozet tıklanamaz ve "Yakında" yazar. */
export function StoreBadges({ labels, className }: { labels: Labels; className?: string }) {
  return (
    <ul className={cn("flex flex-col items-center gap-4 sm:flex-row", className)}>
      {badges.map(({ id, src }) => {
        const href = siteConfig.stores[id];
        const image = (
          <Image src={src} alt={labels[id]} width={180} height={52} className="h-14 w-auto" />
        );
        return (
          <li key={id} className="flex flex-col items-center gap-1">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="block transition-transform hover:-translate-y-1 active:translate-y-0.5"
              >
                {image}
              </a>
            ) : (
              <>
                {image}
                <span className="text-xs font-extrabold text-ln-navy">{labels.soon}</span>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
