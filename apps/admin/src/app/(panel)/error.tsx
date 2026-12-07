"use client";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Sayfa açılamadı</h1>
      <button
        type="button"
        className="rounded-md bg-brand-accent px-4 py-2 text-sm font-semibold text-brand-dark"
        onClick={reset}
      >
        Yeniden dene
      </button>
    </div>
  );
}
