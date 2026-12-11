import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { constants, existsSync, readFileSync } from "node:fs";
import { mkdir, open, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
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
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
  PayloadTooLargeException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024;

const contentTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  svg: "image/svg+xml",
  csv: "text/csv",
} as const;

export type MediaContentType = (typeof contentTypes)[keyof typeof contentTypes];

function defaultDirectory(): string {
  // Works for the bundled dist entry point, source execution and tests alike.
  let directory = __dirname;
  while (dirname(directory) !== directory) {
    const manifest = join(directory, "package.json");
    if (existsSync(manifest)) {
      try {
        if (JSON.parse(readFileSync(manifest, "utf8")).name === "@linooks/api") {
          return join(directory, ".runtime", "media");
        }
      } catch {
        // Continue looking up the module's ancestors, never use request-controlled paths.
      }
    }
    directory = dirname(directory);
  }
  throw new Error("Cannot locate the API media directory");
}

export function sniffUploadType(buffer: Buffer): Exclude<MediaContentType, "image/svg+xml"> | null {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    buffer.length >= 12 &&
    buffer.readUInt32BE(0) >= 12 &&
    buffer.readUInt32BE(0) <= buffer.length &&
    buffer.toString("ascii", 4, 8) === "ftyp" &&
    [...buffer.subarray(8, 12)].every((byte) => byte >= 0x20 && byte <= 0x7e) &&
    buffer.toString("ascii", 8, 12).trim().length > 0
  ) {
    return "video/mp4";
  }
  if (
    (buffer.length >= 10 && buffer.toString("ascii", 0, 3) === "ID3") ||
    (buffer.length >= 4 &&
      buffer[0] === 0xff &&
      (buffer[1] & 0xe0) === 0xe0 &&
      (buffer[1] & 0x06) !== 0 &&
      (buffer[1] & 0x18) !== 0x08 &&
      (buffer[2] & 0xf0) !== 0 &&
      (buffer[2] & 0xf0) !== 0xf0 &&
      (buffer[2] & 0x0c) !== 0x0c)
  ) {
    return "audio/mpeg";
  }
  return null;
}

@Injectable()
export class MediaService implements OnModuleDestroy {
  private readonly directory: string;
  private readonly secret: string;
  private readonly baseUrl: string;
  private readonly ttl: number;
  private readonly bucket?: string;
  private readonly s3?: S3Client;

  constructor(@Inject(ConfigService) config: ConfigService) {
    this.directory = resolve(config.get<string>("MEDIA_DIRECTORY") ?? defaultDirectory());
    this.secret = config.getOrThrow<string>("MEDIA_SIGNING_SECRET");
    this.baseUrl = config.getOrThrow<string>("MEDIA_BASE_URL").replace(/\/+$/, "");
    this.ttl = Number(config.get<number>("MEDIA_URL_TTL_SECONDS") ?? 300);
    const base = new URL(this.baseUrl);
    if (
      this.secret.length < 64 ||
      !Number.isInteger(this.ttl) ||
      this.ttl < 1 ||
      this.ttl > 900 ||
      !["http:", "https:"].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash
    ) {
      throw new Error("Invalid private media configuration");
    }
    if (config.get<string>("MEDIA_STORAGE") === "s3") {
      this.bucket = config.getOrThrow<string>("S3_BUCKET");
      this.s3 = new S3Client({ region: config.getOrThrow<string>("S3_REGION") });
    }
  }

  validateKey(key: string): string {
    if (
      typeof key !== "string" ||
      key.length > 200 ||
      !/^[a-z0-9][a-z0-9-]*\.(?:png|jpg|webp|mp3|mp4|svg|csv)$/.test(key)
    ) {
      throw new BadRequestException("Invalid private media key");
    }
    return key;
  }

  sign(key: string): string {
    this.validateKey(key);
    const expires = Math.floor(Date.now() / 1_000) + this.ttl;
    return `${this.baseUrl}/${key}?expires=${expires}&signature=${this.signature(key, expires)}`;
  }

  signNullable(key: string | null | undefined): string | null {
    return key == null ? null : this.sign(key);
  }

  verify(key: string, expires: unknown, signature: unknown): number {
    try {
      this.validateKey(key);
    } catch {
      throw new ForbiddenException("Invalid media capability");
    }
    const now = Math.floor(Date.now() / 1_000);
    if (
      typeof expires !== "string" ||
      !/^\d{1,12}$/.test(expires) ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/.test(signature)
    ) {
      throw new ForbiddenException("Invalid media capability");
    }
    const expiry = Number(expires);
    if (!Number.isSafeInteger(expiry) || expiry <= now || expiry > now + 900) {
      throw new ForbiddenException("Media capability has expired or is invalid");
    }
    const supplied = Buffer.from(signature, "hex");
    const expected = Buffer.from(this.signature(key, expiry), "hex");
    if (!timingSafeEqual(supplied, expected)) {
      throw new ForbiddenException("Invalid media capability");
    }
    return expiry;
  }

  async put(buffer: Buffer, contentType: MediaContentType, prefix = "books"): Promise<string> {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new BadRequestException("Media file is empty");
    }
    if (buffer.length > MAX_MEDIA_BYTES) throw new PayloadTooLargeException();
    if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(prefix)) {
      throw new BadRequestException("Invalid media prefix");
    }
    const extension = Object.entries(contentTypes).find(([, value]) => value === contentType)?.[0];
    if (!extension) throw new BadRequestException("Unsupported media type");
    if (
      contentType !== "image/svg+xml" &&
      contentType !== "text/csv" &&
      sniffUploadType(buffer) !== contentType
    ) {
      throw new BadRequestException("Media content does not match its type");
    }
    // SVG is reserved for trusted, server-generated seed illustrations. Multipart never accepts it.
    if (
      contentType === "image/svg+xml" &&
      (!buffer.toString("utf8").includes("<svg") ||
        /<!DOCTYPE|<!ENTITY|<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=/i.test(
          buffer.toString("utf8"),
        ))
    ) {
      throw new BadRequestException("Unsafe seed illustration");
    }
    const key = this.validateKey(`${prefix}-${randomUUID()}.${extension}`);
    if (this.s3) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: contentType,
          ServerSideEncryption: "AES256",
        }),
      );
    } else {
      await mkdir(this.directory, { recursive: true, mode: 0o700 });
      await writeFile(join(this.directory, key), buffer, { flag: "wx", mode: 0o600 });
    }
    return key;
  }

  async read(
    key: string,
    expires: unknown,
    signature: unknown,
  ): Promise<{ body: Buffer; contentType: MediaContentType }> {
    this.verify(key, expires, signature);
    const extension = key.slice(key.lastIndexOf(".") + 1) as keyof typeof contentTypes;
    let body: Buffer;
    try {
      if (this.s3) {
        const object = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
        if (!object.Body) throw new NotFoundException("Media not found");
        if (object.ContentLength && object.ContentLength > MAX_MEDIA_BYTES) {
          throw new PayloadTooLargeException();
        }
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of object.Body as AsyncIterable<Uint8Array>) {
          size += chunk.length;
          if (size > MAX_MEDIA_BYTES) throw new PayloadTooLargeException();
          chunks.push(Buffer.from(chunk));
        }
        body = Buffer.concat(chunks);
      } else {
        const file = await open(
          join(this.directory, key),
          constants.O_RDONLY | constants.O_NOFOLLOW,
        );
        try {
          const stat = await file.stat();
          if (!stat.isFile() || stat.size > MAX_MEDIA_BYTES) {
            throw new NotFoundException("Media not found");
          }
          body = await file.readFile();
        } finally {
          await file.close();
        }
      }
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        (error as { code?: string })?.code === "ENOENT" ||
        (error as { code?: string })?.code === "ELOOP" ||
        (error as { name?: string })?.name === "NoSuchKey"
      ) {
        throw new NotFoundException("Media not found");
      }
      throw error;
    }
    return { body, contentType: contentTypes[extension] };
  }

  async delete(key: string): Promise<void> {
    this.validateKey(key);
    if (this.s3) {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } else {
      try {
        await unlink(join(this.directory, key));
      } catch (error: unknown) {
        if ((error as { code?: string })?.code !== "ENOENT") throw error;
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    this.validateKey(key);
    try {
      if (this.s3) {
        const object = await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
        return (
          object.ContentLength !== undefined &&
          object.ContentLength > 0 &&
          object.ContentLength <= MAX_MEDIA_BYTES
        );
      }
      const file = await open(join(this.directory, key), constants.O_RDONLY | constants.O_NOFOLLOW);
      try {
        const details = await file.stat();
        return details.isFile() && details.size > 0 && details.size <= MAX_MEDIA_BYTES;
      } finally {
        await file.close();
      }
    } catch (error: unknown) {
      if (
        ["ENOENT", "ELOOP"].includes((error as { code?: string })?.code ?? "") ||
        ["NotFound", "NoSuchKey"].includes((error as { name?: string })?.name ?? "")
      )
        return false;
      throw error;
    }
  }

  onModuleDestroy(): void {
    this.s3?.destroy();
  }

  private signature(key: string, expires: number): string {
    return createHmac("sha256", this.secret).update(`${key}\n${expires}`).digest("hex");
  }
}
