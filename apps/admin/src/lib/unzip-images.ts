/** Read image files from a ZIP (store or deflate). No extra package. */

export type ZipImage = { name: string; blob: Blob };

const IMAGE_NAME = /\.(png|jpe?g|webp|gif)$/i;

function mimeFor(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

function blobFrom(bytes: Uint8Array, type: string) {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type });
}

async function inflate(bytes: Uint8Array) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Bu tarayıcı ZIP açamıyor. Görselleri tek tek seçin.");
  }
  const source = blobFrom(bytes, "application/octet-stream").stream();
  const inflated = source.pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(inflated).arrayBuffer());
}

export function compareFileName(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export async function extractZipImages(file: File): Promise<ZipImage[]> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = -1;
  const min = Math.max(0, bytes.length - 22 - 65535);
  for (let index = bytes.length - 22; index >= min; index -= 1) {
    if (view.getUint32(index, true) === 0x06054b50) {
      eocd = index;
      break;
    }
  }
  if (eocd < 0) throw new Error("ZIP okunamadı. Görselleri tek tek seçin.");
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  if (offset === 0xffffffff) {
    throw new Error("Bu ZIP desteklenmiyor. Görselleri tek tek seçin.");
  }
  const images: ZipImage[] = [];
  for (let entry = 0; entry < count; entry += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("ZIP bozuk. Görselleri tek tek seçin.");
    }
    const method = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLen);
    const name = new TextDecoder().decode(nameBytes);
    offset += 46 + nameLen + extraLen + commentLen;
    const base = name.split("/").pop() ?? "";
    if (!base || name.includes("__MACOSX") || base.startsWith(".") || !IMAGE_NAME.test(base)) {
      continue;
    }
    if (localOffset + 30 > bytes.length) continue;
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = bytes.subarray(dataStart, dataStart + compSize);
    if (compSize > 15 * 1024 * 1024) continue;
    let raw: Uint8Array;
    if (method === 0) raw = compressed;
    else if (method === 8) raw = await inflate(compressed);
    else throw new Error("Bu ZIP yöntemi desteklenmiyor. Görselleri tek tek seçin.");
    images.push({ name: base, blob: blobFrom(raw, mimeFor(base)) });
  }
  images.sort((a, b) => compareFileName(a.name, b.name));
  return images;
}
