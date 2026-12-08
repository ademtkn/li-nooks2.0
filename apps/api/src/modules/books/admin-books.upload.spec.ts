import { BadRequestException, PayloadTooLargeException } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { MAX_MEDIA_BYTES } from "../media/media.service";
import { readPageUpload } from "./admin-books.upload";

jest.mock(
  "@aws-sdk/client-s3",
  () => ({
    S3Client: jest.fn(),
    PutObjectCommand: jest.fn(),
    GetObjectCommand: jest.fn(),
    DeleteObjectCommand: jest.fn(),
  }),
  { virtual: true },
);

const png = Buffer.from("89504e470d0a1a0a0000000d494844520000000100000001", "hex");
const image = (buffer = png, mimetype = "image/png", fieldname = "image") => ({
  type: "file",
  fieldname,
  mimetype,
  file: { truncated: false },
  toBuffer: jest.fn().mockResolvedValue(buffer),
});
const field = (fieldname: string, value: string) => ({
  type: "field",
  fieldname,
  value,
  valueTruncated: false,
});

function request(parts: unknown[], multipart = true) {
  const iterate = jest.fn(async function* () {
    yield* parts;
  });
  return {
    request: { isMultipart: () => multipart, parts: iterate } as unknown as FastifyRequest,
    iterate,
  };
}

describe("readPageUpload", () => {
  it("validates shared page metadata and hard multipart limits before storage writes", async () => {
    const { request: input, iterate } = request([
      field("metadata", JSON.stringify({ position: 1, text: "Synthetic story" })),
      image(),
    ]);
    const result = await readPageUpload(input);
    expect(result.metadata).toEqual({ position: 1, text: "Synthetic story" });
    expect(result.image).toEqual({ buffer: png, contentType: "image/png" });
    expect(iterate).toHaveBeenCalledWith({
      limits: { files: 2, fields: 6, parts: 8, fileSize: MAX_MEDIA_BYTES, fieldSize: 128 * 1024 },
    });
  });

  it("accepts conventional position/text fields in any multipart order", async () => {
    const input = request([
      image(),
      field("position", "2"),
      field("text", "Synthetic page"),
    ]).request;
    expect((await readPageUpload(input)).metadata).toMatchObject({
      position: 2,
      text: "Synthetic page",
      audioDurationMs: null,
      highlightMarks: null,
    });
  });

  it("accepts MP3 audio only with valid audio metadata", async () => {
    const mp3 = Buffer.from("49443304000000000000", "hex");
    const input = request([
      field(
        "metadata",
        JSON.stringify({
          position: 1,
          text: "Synthetic",
          audioDurationMs: 100,
          highlightMarks: [{ startMs: 0, endMs: 100, text: "Synthetic" }],
        }),
      ),
      image(),
      image(mp3, "audio/mpeg", "audio"),
    ]).request;
    expect((await readPageUpload(input)).audio?.contentType).toBe("audio/mpeg");
  });

  it("rejects audio durations beyond PostgreSQL int4 before any storage writes", async () => {
    const mp3 = Buffer.from("49443304000000000000", "hex");
    const input = (audioDurationMs: number) =>
      request([
        field("metadata", JSON.stringify({ position: 1, audioDurationMs })),
        image(),
        image(mp3, "audio/mpeg", "audio"),
      ]).request;
    await expect(readPageUpload(input(2_147_483_647))).resolves.toMatchObject({
      metadata: { audioDurationMs: 2_147_483_647 },
    });
    await expect(readPageUpload(input(2_147_483_648))).rejects.toThrow(BadRequestException);
  });

  it.each([
    [field("metadata", "{"), image()],
    [field("metadata", JSON.stringify({ position: 0 })), image()],
    [field("metadata", JSON.stringify({ position: 1 })), field("position", "2"), image()],
    [field("position", "1"), field("position", "2"), image()],
    [field("position", "1"), field("unexpected", "value"), image()],
    [field("position", "1")],
    [field("position", "1"), image(), image()],
    [field("position", "1"), image(Buffer.from("<svg/>"), "image/svg+xml")],
    [field("position", "1"), image(png, "image/jpeg")],
    [field("position", "1"), image(Buffer.from("<script/>"), "image/png")],
    [
      field("position", "1"),
      image(Buffer.from("000000186674797069736f6d0000020069736f6d6d703432", "hex"), "video/mp4"),
    ],
    [field("metadata", JSON.stringify({ position: 1, audioDurationMs: 50 })), image()],
  ])("rejects malformed, conflicting or unsafe multipart uploads", async (...parts) => {
    await expect(readPageUpload(request(parts).request)).rejects.toThrow(BadRequestException);
  });

  it("rejects truncated or oversized files", async () => {
    const truncated = image();
    truncated.file.truncated = true;
    await expect(
      readPageUpload(request([field("position", "1"), truncated]).request),
    ).rejects.toThrow(PayloadTooLargeException);
    await expect(
      readPageUpload(
        request([field("position", "1"), image(Buffer.alloc(MAX_MEDIA_BYTES + 1))]).request,
      ),
    ).rejects.toThrow(PayloadTooLargeException);
  });

  it("requires multipart encoding", async () => {
    await expect(readPageUpload(request([], false).request)).rejects.toThrow(BadRequestException);
  });
});
