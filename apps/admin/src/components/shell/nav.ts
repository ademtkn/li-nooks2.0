import {
  BarChart3,
  Building2,
  Coins,
  CreditCard,
  Languages,
  Layers,
  LayoutDashboard,
  Library,
  type LucideIcon,
  Mail,
  PanelsTopLeft,
  PenLine,
  School,
  Shapes,
  Smartphone,
  Store,
  Tags,
  Ticket,
  Wallet,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const navGroups: { label: string; items: NavItem[] }[] = [
  { label: "Genel", items: [{ href: "/", label: "Özet", icon: LayoutDashboard }] },
  { label: "İçerik", items: [{ href: "/books", label: "Kitaplar", icon: Library }] },
  {
    label: "Araçlar",
    items: [
      { href: "/tools/languages", label: "Diller", icon: Languages },
      { href: "/tools/levels", label: "Seviyeler", icon: Layers },
      { href: "/tools/categories", label: "Kategoriler", icon: Shapes },
      { href: "/tools/authors", label: "Yazarlar", icon: PenLine },
      { href: "/tools/publishers", label: "Yayınevleri", icon: Building2 },
      { href: "/tools/topics", label: "Konular", icon: Tags },
      { href: "/tools/store-items", label: "Mağaza", icon: Store },
    ],
  },
  { label: "Kurum", items: [{ href: "/schools", label: "Kurumlar", icon: School }] },
  {
    label: "Gelir",
    items: [
      { href: "/plans", label: "Planlar", icon: CreditCard },
      { href: "/coupons", label: "Kuponlar", icon: Ticket },
      { href: "/coin-settings", label: "Coin", icon: Coins },
      { href: "/wallet", label: "Cüzdan", icon: Wallet },
    ],
  },
  {
    label: "Sistem",
    items: [
      { href: "/app-versions", label: "Sürümler", icon: Smartphone },
      { href: "/home-sections", label: "Ana sayfa", icon: PanelsTopLeft },
    ],
  },
  {
    label: "İletişim",
    items: [
      { href: "/messages", label: "Mesajlar", icon: Mail },
      { href: "/reports", label: "Raporlar", icon: BarChart3 },
    ],
  },
];

export function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
