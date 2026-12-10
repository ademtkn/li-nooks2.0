import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, symlink } from "node:fs/promises";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MAX_MEDIA_BYTES, MediaService, sniffUploadType } from "./media.service";

const mockSend = jest.fn();
const mockDestroy = jest.fn();

const png = Buffer.from("89504e470d0a1a0a0000000d494844520000000100000001", "hex");

describe("MediaService private gateway", () => {
  let directory: string;
  let media: MediaService;
  const configuration = () => ({
    MEDIA_DIRECTORY: directory,
    MEDIA_STORAGE: "local",
    MEDIA_SIGNING_SECRET: "synthetic-media-secret-".repeat(4),
    MEDIA_BASE_URL: "http://127.0.0.1:3001/api/v1/media",
    MEDIA_URL_TTL_SECONDS: 120,
  });

  beforeEach(() => {
    directory = resolve(__dirname, "../../../.runtime/media-tests", randomUUID());
    media = new MediaService(new ConfigService(configuration()));
    mockSend.mockReset();
    mockSend.mockRejectedValue(new Error("Unexpected S3 operation in unit test"));
    mockDestroy.mockReset();
    // Spy on the installed SDK class instead of relying on a virtual package resolution.
    jest
      .spyOn(S3Client.prototype, "send")
      .mockImplementation(((command: unknown) => mockSend(command)) as S3Client["send"]);
    jest.spyOn(S3Client.prototype, "destroy").mockImplementation(() => mockDestroy());
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await rm(directory, { recursive: true, force: true });
  });

  function capability(key: string) {
    const url = new URL(media.sign(key));
    return {
      expires: url.searchParams.get("expires"),
      signature: url.searchParams.get("signature"),
    };
  }

  it("writes private files and returns only a short-lived signed gateway URL", async () => {
    const key = await media.put(png, "image/png", "book-page");
    expect(key).toMatch(/^book-page-[a-f0-9-]+\.png$/);
    const url = new URL(media.sign(key));
    expect(url.pathname).toBe(`/api/v1/media/${key}`);
    expect(
      Number(url.searchParams.get("expires")) - Math.floor(Date.now() / 1_000),
    ).toBeLessThanOrEqual(120);
    expect(url.searchParams.get("signature")).toMatch(/^[a-f0-9]{64}$/);
    const object = await media.read(
      key,
      url.searchParams.get("expires"),
      url.searchParams.get("signature"),
    );
    expect(object).toEqual({ body: png, contentType: "image/png" });
    expect((await stat(resolve(directory, key))).mode & 0o077).toBe(0);
    expect((await stat(directory)).mode & 0o077).toBe(0);
    expect(await readFile(resolve(directory, key))).toEqual(png);
  });

  it("requires a capability before looking up private objects", async () => {
    await expect(media.read("missing.png", undefined, undefined)).rejects.toThrow(
      ForbiddenException,
    );
    const token = capability("missing.png");
    await expect(media.read("missing.png", token.expires, token.signature)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("rejects signatures copied to a different object or expiry", async () => {
    const key = await media.put(png, "image/png");
    const token = capability(key);
    await expect(media.read("another.png", token.expires, token.signature)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      media.read(key, String(Number(token.expires) + 1), token.signature),
    ).rejects.toThrow(ForbiddenException);
    await expect(media.read(key, token.expires, "0".repeat(64))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("expires access at the expiry second", () => {
    const now = Date.now();
    jest.spyOn(Date, "now").mockReturnValue(now);
    const token = capability("book.png");
    jest.spyOn(Date, "now").mockReturnValue(Number(token.expires) * 1_000);
    expect(() => media.verify("book.png", token.expires, token.signature)).toThrow(
      ForbiddenException,
    );
  });

  it.each([
    "../secret.png",
    "folder/file.png",
    "%2e%2e.png",
    "https://example.invalid/book.png",
    "a.svg?x=1",
    "file.html",
    "BOOK.PNG",
    "a\\b.png",
  ])("rejects an unsafe or remote key: %s", (key) =>
    expect(() => media.sign(key)).toThrow(BadRequestException),
  );

  it.each([undefined, "", "not-a-signature", "ab", ["0".repeat(64)]])(
    "rejects missing or malformed signature query values",
    (signature) =>
      expect(() => media.verify("book.png", "9999999999", signature)).toThrow(ForbiddenException),
  );

  it("rejects symlink files instead of following paths outside the media directory", async () => {
    await mkdir(directory, { recursive: true });
    await symlink(resolve(__dirname, "media.service.ts"), resolve(directory, "linked.png"));
    const token = capability("linked.png");
    await expect(media.read("linked.png", token.expires, token.signature)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("deletes only the private object and treats missing objects idempotently", async () => {
    const key = await media.put(png, "image/png");
    await expect(media.exists(key)).resolves.toBe(true);
    await media.delete(key);
    await expect(media.exists(key)).resolves.toBe(false);
    await expect(media.delete(key)).resolves.toBeUndefined();
    const token = capability(key);
    await expect(media.read(key, token.expires, token.signature)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("rejects empty, oversized or falsely labeled media", async () => {
    await expect(media.put(Buffer.alloc(0), "image/png")).rejects.toThrow(BadRequestException);
    await expect(media.put(Buffer.alloc(MAX_MEDIA_BYTES + 1), "image/png")).rejects.toThrow(
      PayloadTooLargeException,
    );
    await expect(media.put(Buffer.from("<script>alert(1)</script>"), "image/png")).rejects.toThrow(
      BadRequestException,
    );
    await expect(media.put(png, "image/jpeg")).rejects.toThrow(BadRequestException);
  });

  it("permits server seed SVGs with signed access while rejecting active SVG content", async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>',
    );
    const key = await media.put(svg, "image/svg+xml", "seed");
    const token = capability(key);
    expect((await media.read(key, token.expires, token.signature)).contentType).toBe(
      "image/svg+xml",
    );
    await expect(
      media.put(Buffer.from('<svg onload="alert(1)"/>'), "image/svg+xml"),
    ).rejects.toThrow(BadRequestException);
    expect(sniffUploadType(svg)).toBeNull();
  });

  it("stores and serves trusted MP4 objects with signed access", async () => {
    const mp4 = Buffer.from("000000186674797069736f6d0000020069736f6d6d703432", "hex");
    const key = await media.put(mp4, "video/mp4", "video");
    expect(key).toMatch(/\.mp4$/);
    const token = capability(key);
    await expect(media.read(key, token.expires, token.signature)).resolves.toEqual({
      body: mp4,
      contentType: "video/mp4",
    });
    await expect(media.put(png, "video/mp4")).rejects.toThrow(BadRequestException);
  });

  it("fetches S3 objects through the same signed gateway without a public bucket URL", async () => {
    const s3 = new MediaService(
      new ConfigService({
        ...configuration(),
        MEDIA_STORAGE: "s3",
        S3_BUCKET: "synthetic-private-bucket",
        S3_REGION: "eu-north-1",
      }),
    );
    // Fail before the first operation if another SDK instance ever bypasses the local spy.
    const client = Reflect.get(s3, "s3") as S3Client;
    expect(client).toBeInstanceOf(S3Client);
    expect(jest.isMockFunction(client.send)).toBe(true);
    mockSend.mockResolvedValueOnce({});
    const key = await s3.put(png, "image/png");
    expect(mockSend.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    expect(mockSend.mock.calls[0][0]).toMatchObject({
      input: { Bucket: "synthetic-private-bucket", Key: key, ContentType: "image/png" },
    });
    const url = new URL(s3.sign(key));
    expect(url.hostname).toBe("127.0.0.1");
    mockSend.mockResolvedValueOnce({ Body: Readable.from([png]), ContentLength: png.length });
    await expect(
      s3.read(key, url.searchParams.get("expires"), url.searchParams.get("signature")),
    ).resolves.toEqual({ body: png, contentType: "image/png" });
    expect(mockSend.mock.calls[1][0]).toBeInstanceOf(GetObjectCommand);
    mockSend.mockResolvedValueOnce({});
    await s3.delete(key);
    expect(mockSend.mock.calls[2][0]).toBeInstanceOf(DeleteObjectCommand);
    expect(mockSend.mock.calls[2][0]).toMatchObject({ input: { Key: key } });
    mockSend.mockResolvedValueOnce({ ContentLength: png.length });
    await expect(s3.exists(key)).resolves.toBe(true);
    expect(mockSend.mock.calls[3][0]).toBeInstanceOf(HeadObjectCommand);
    expect(mockSend.mock.calls[3][0]).toMatchObject({ input: { Key: key } });
    s3.onModuleDestroy();
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it("returns null only for nullable media references", () => {
    expect(media.signNullable(null)).toBeNull();
    expect(media.signNullable(undefined)).toBeNull();
    expect(() => media.signNullable("")).toThrow(BadRequestException);
  });

  it("rejects unbounded capability lifetimes at configuration time", () => {
    expect(
      () => new MediaService(new ConfigService({ ...configuration(), MEDIA_URL_TTL_SECONDS: 901 })),
    ).toThrow("Invalid private media configuration");
  });
});
