import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
      <h1 className="text-2xl font-semibold">Sayfa yok</h1>
      <p className="text-sm text-slate-600">Bu adres yönetim panelinde tanımlı değil.</p>
      <Link className="text-sm font-medium underline" href="/">
        Özete dön
      </Link>
    </div>
  );
}
