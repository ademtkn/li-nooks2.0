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

let uploadSeq = 0;

/** Signed-upload ticket. Bytes are never sent. */
export function signUpload(file: { name: string; type: string; size: number }): UploadTicket {
  uploadSeq += 1;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80) || "file";
  const assetKey = `books/draft/${Date.now()}-${uploadSeq}-${safeName}`;
  const contentType = file.type || "application/octet-stream";
  return {
    fileName: file.name,
    assetKey,
    uploadUrl: `https://mock-s3.li-nooks.kg/${assetKey}?signature=mock`,
    method: "PUT",
    headers: { "Content-Type": contentType },
    expiresAt: "2026-12-08T18:00:00+06:00",
    queued: file.size > QUEUE_OVER_BYTES,
  };
}

export async function requestSignedUpload(file: {
  name: string;
  type: string;
  size: number;
}): Promise<UploadTicket> {
  await delay(120);
  return signUpload(file);
}
