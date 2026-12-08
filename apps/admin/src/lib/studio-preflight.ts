import { type StudioForm, collectErrors, collectQuizErrors } from "./book-form";

export type PublishCheck = {
  key: string;
  label: string;
  detail: string;
  ok: boolean;
  blocking: boolean;
  step: 1 | 2 | 3 | 4 | 5;
};

/** Only local preview publishing is enabled; missing assets cannot become published books. */
export function publicationChecks(form: StudioForm, bookId: number): PublishCheck[] {
  const metadataOk = Object.keys(collectErrors(form)).length === 0;
  const pageAssetsOk =
    form.pages.length > 0 && form.pages.every((page) => page.assetKey.trim() && !page.queued);
  const pendingAudio = form.pages.some(
    (page) =>
      page.audio &&
      (page.audio.queued || (page.audio.source === "tts" && page.audio.ttsStatus !== "ready")),
  );
  const audioCount = form.pages.filter(
    (page) =>
      page.audio &&
      !page.audio.queued &&
      (page.audio.source === "upload" || page.audio.ttsStatus === "ready"),
  ).length;
  const quizOk = Object.keys(collectQuizErrors(form.quiz, bookId)).length === 0;
  return [
    {
      key: "metadata",
      label: "Kitap bilgileri",
      detail: metadataOk
        ? "Başlık, dil, seviye ve zorunlu alanlar tamam."
        : "Genel bilgilerdeki zorunlu alanları tamamlayın.",
      ok: metadataOk,
      blocking: true,
      step: 1,
    },
    {
      key: "cover",
      label: "Kapak görseli",
      detail: form.cover?.queued
        ? "Kapak hâlâ demo kuyruğunda."
        : form.cover
          ? form.cover.fileName
          : "Yayınlamak için bir kapak ekleyin.",
      ok: Boolean(form.cover?.assetKey.trim() && !form.cover.queued),
      blocking: true,
      step: 1,
    },
    {
      key: "pages",
      label: "Kitap sayfaları",
      detail: pageAssetsOk
        ? `${form.pages.length} sayfa, sıralı görseller hazır.`
        : "En az bir sayfa ekleyin; kuyruktaki görselleri tamamlayın.",
      ok: pageAssetsOk,
      blocking: true,
      step: 2,
    },
    {
      key: "audio",
      label: "Ses önizlemesi",
      detail: pendingAudio
        ? "Bekleyen ses işlemi var; tamamlanmasını bekleyin."
        : `${audioCount} / ${form.pages.length} sayfada ses var. Ses eklemek isteğe bağlıdır.`,
      ok: !pendingAudio,
      blocking: pendingAudio,
      step: 3,
    },
    {
      key: "quiz",
      label: "Quiz kontrolü",
      detail:
        form.quiz.questions.length === 0
          ? "Quiz eklenmedi; bu adım isteğe bağlı."
          : quizOk
            ? `${form.quiz.questions.length} soru; her soruda bir doğru cevap var.`
            : "Soru, şık, doğru cevap ve puan alanlarını kontrol edin.",
      ok: quizOk,
      blocking: true,
      step: 4,
    },
  ];
}

export function publicationBlockers(form: StudioForm, bookId: number) {
  return publicationChecks(form, bookId).filter((check) => check.blocking && !check.ok);
}
