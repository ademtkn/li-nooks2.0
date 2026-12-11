import { BookListQuery, BookPage, BookUpsertRequest, Id } from "@linooks/contracts";
import type { output } from "zod";

/** Drafts may have zero pages; BookDetail is reserved for readable, published books. */
export const AdminBookResult = Id.transform((id) => ({ id }));
export const AdminBookMetadata = BookUpsertRequest.extend({
  id: Id,
  language: BookListQuery.shape.language.unwrap(),
});
export const PublishBookRequest = BookUpsertRequest.pick({ status: true }).extend({
  status: BookUpsertRequest.shape.status.removeDefault(),
});
export const TtsRequest = BookListQuery.pick({ language: true }).required();
export const PageMetadata = BookPage.omit({ imageUrl: true, audioUrl: true })
  .extend({ position: BookPage.shape.position.max(2_147_483_647) })
  .partial({ text: true, audioDurationMs: true, highlightMarks: true });

export type PageMetadata = output<typeof PageMetadata>;
export type PublishBookRequest = output<typeof PublishBookRequest>;
export type TtsRequest = output<typeof TtsRequest>;
