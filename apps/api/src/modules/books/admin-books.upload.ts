import type {} from "@fastify/multipart";
import { BadRequestException, PayloadTooLargeException } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { MAX_MEDIA_BYTES, type MediaContentType, sniffUploadType } from "../media/media.service";
import { PageMetadata } from "./admin-books.dto";

export interface UploadedFile {
  buffer: Buffer;
  contentType: MediaContentType;
}

export interface UploadedPage {
  metadata: PageMetadata;
  image: UploadedFile;
  audio?: UploadedFile;
}

const allowedFields = new Set([
  "metadata",
  "position",
  "text",
  "audioDurationMs",
  "highlightMarks",
]);

export async function readPageUpload(request: FastifyRequest): Promise<UploadedPage> {
  if (!request.isMultipart()) throw new BadRequestException("Multipart page upload is required");
  const fields: Record<string, string> = {};
  let image: UploadedFile | undefined;
  let audio: UploadedFile | undefined;
  for await (const part of request.parts({
    limits: { files: 2, fields: 6, parts: 8, fileSize: MAX_MEDIA_BYTES, fieldSize: 128 * 1024 },
  })) {
    if (part.type === "field") {
      if (
        !allowedFields.has(part.fieldname) ||
        Object.hasOwn(fields, part.fieldname) ||
        part.valueTruncated ||
        typeof part.value !== "string"
      ) {
        throw new BadRequestException("Invalid multipart page field");
      }
      fields[part.fieldname] = part.value;
      continue;
    }
    if (
      !["image", "audio"].includes(part.fieldname) ||
      (part.fieldname === "image" && image) ||
      (part.fieldname === "audio" && audio)
    ) {
      throw new BadRequestException("Invalid multipart file field");
    }
    const buffer = await part.toBuffer();
    if (part.file.truncated || buffer.length > MAX_MEDIA_BYTES)
      throw new PayloadTooLargeException();
    const contentType = sniffUploadType(buffer);
    const declared = part.mimetype.toLowerCase();
    if (
      !contentType ||
      (part.fieldname === "image" &&
        !["image/png", "image/jpeg", "image/webp"].includes(contentType)) ||
      (part.fieldname === "audio" && contentType !== "audio/mpeg") ||
      (declared !== contentType && !(declared === "audio/mp3" && contentType === "audio/mpeg"))
    ) {
      throw new BadRequestException(
        "Only matching PNG, JPEG, WebP images and MP3 audio are accepted",
      );
    }
    if (part.fieldname === "image") image = { buffer, contentType };
    else audio = { buffer, contentType };
  }
  if (!image) throw new BadRequestException("A page image is required");
  const hasMetadata = Object.hasOwn(fields, "metadata");
  if (hasMetadata && Object.keys(fields).some((field) => field !== "metadata")) {
    throw new BadRequestException("Use metadata JSON or conventional page fields, not both");
  }
  let metadata: unknown;
  try {
    metadata = hasMetadata
      ? JSON.parse(fields.metadata)
      : {
          position: Number(fields.position),
          text: fields.text ?? null,
          audioDurationMs:
            fields.audioDurationMs === undefined ? null : Number(fields.audioDurationMs),
          highlightMarks: fields.highlightMarks ? JSON.parse(fields.highlightMarks) : null,
        };
  } catch {
    throw new BadRequestException("Invalid page metadata JSON");
  }
  const parsed = new ZodValidationPipe(PageMetadata).transform(metadata);
  if (
    (parsed.audioDurationMs != null &&
      (parsed.audioDurationMs < 0 || parsed.audioDurationMs > 2_147_483_647)) ||
    (!audio && (parsed.audioDurationMs != null || parsed.highlightMarks?.length)) ||
    parsed.highlightMarks?.some(
      (mark) =>
        mark.endMs < mark.startMs ||
        (parsed.audioDurationMs != null && mark.endMs > parsed.audioDurationMs),
    )
  ) {
    throw new BadRequestException("Page audio metadata is inconsistent");
  }
  return { metadata: parsed, image, ...(audio ? { audio } : {}) };
}
