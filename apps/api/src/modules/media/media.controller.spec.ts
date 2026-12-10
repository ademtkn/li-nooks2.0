import type { FastifyReply } from "fastify";
import { PUBLIC_ROUTE } from "../auth/auth.decorators";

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
import { MediaController } from "./media.controller";
import type { MediaService } from "./media.service";

describe("MediaController", () => {
  it("exposes only a public capability route with restrictive content headers", async () => {
    const read = jest
      .fn()
      .mockResolvedValue({ body: Buffer.from("synthetic"), contentType: "image/png" });
    const controller = new MediaController({ read } as unknown as MediaService);
    const reply = {
      header: jest.fn().mockReturnThis(),
      type: jest.fn().mockReturnThis(),
      send: jest.fn(),
    };
    expect(Reflect.getMetadata(PUBLIC_ROUTE, MediaController.prototype.read)).toBe(true);
    await controller.read("book.png", "123", "signature", reply as unknown as FastifyReply);
    expect(read).toHaveBeenCalledWith("book.png", "123", "signature");
    expect(reply.header).toHaveBeenCalledWith("Cache-Control", "private, no-store");
    expect(reply.header).toHaveBeenCalledWith("Cross-Origin-Resource-Policy", "cross-origin");
    expect(reply.header).toHaveBeenCalledWith(
      "Content-Security-Policy",
      "sandbox; default-src 'none'",
    );
    expect(reply.header).toHaveBeenCalledWith("X-Content-Type-Options", "nosniff");
    expect(reply.type).toHaveBeenCalledWith("image/png");
    expect(reply.send).toHaveBeenCalledWith(Buffer.from("synthetic"));
  });
});
