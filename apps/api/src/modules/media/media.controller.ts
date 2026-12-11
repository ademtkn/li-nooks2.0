import { Controller, Get, Param, Query, Res } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { Public } from "../auth/auth.decorators";
import { MediaService } from "./media.service";

@Controller("media")
export class MediaController {
  constructor(private readonly media: MediaService) {}

  /** The signed capability grants read access to this single private object until expiry. */
  @Public()
  @Get(":key")
  async read(
    @Param("key") key: string,
    @Query("expires") expires: unknown,
    @Query("signature") signature: unknown,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const object = await this.media.read(key, expires, signature);
    reply
      .header("Cache-Control", "private, no-store")
      // Only a verified, expiring capability reaches this response. Web/admin
      // render this private object from origins different from the API.
      .header("Cross-Origin-Resource-Policy", "cross-origin")
      .header("Content-Security-Policy", "sandbox; default-src 'none'")
      .header("X-Content-Type-Options", "nosniff")
      .header(
        "Content-Disposition",
        `${object.contentType === "text/csv" ? "attachment" : "inline"}; filename="${key}"`,
      )
      .type(object.contentType)
      .send(object.body);
  }
}
