import { delay } from "@/mocks/delay";

/** Files larger than this are marked queued. Bytes are never sent in the mock. */
const QUEUE_OVER_BYTES = 8 * 1024 * 1024;

export type SignedUpload = {
  assetKey: string;
  uploadUrl: string;
  method: "PUT";
  headers: { "Content-Type": string };
  expiresAt: string;
  queued: boolean;
};

export type UploadTicket = SignedUpload & { fileName: string };

export async function requestSignedUpload(file: {
  name: string;
  type: string;
  size: number;
}): Promise<UploadTicket> {
  await delay(120);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80) || "file";
  const assetKey = `books/draft/${Date.now()}-${safeName}`;
  const contentType = file.type || "application/octet-stream";
  return {
    fileName: file.name,
    assetKey,
    uploadUrl: `https://mock-s3.li-nooks.kg/${assetKey}?signature=mock`,
    method: "PUT",
    headers: { "Content-Type": contentType },
    expiresAt: "2026-12-07T18:00:00+06:00",
    queued: file.size > QUEUE_OVER_BYTES,
  };
}

/** Senkron mock imzalı yükleme bileti (Book Studio sayfa akışı). */
export function signUpload(file: {
  name: string;
  type: string;
  size: number;
}): UploadTicket {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80) || "file";
  const assetKey = `books/draft/${Date.now()}-${safeName}`;
  return {
    fileName: file.name,
    assetKey,
    uploadUrl: `https://mock-s3.li-nooks.kg/${assetKey}?signature=mock`,
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    expiresAt: "2026-12-07T18:00:00+06:00",
    queued: file.size > QUEUE_OVER_BYTES,
  };
}
