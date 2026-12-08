import { type ExecutionContext, createParamDecorator } from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import type { AuthenticatedRequest } from "../auth/auth.decorators";

export type KidAuthenticatedRequest = AuthenticatedRequest & { kid: KidRecord };
export const CurrentKid = createParamDecorator(
  (_data: unknown, context: ExecutionContext): KidRecord =>
    context.switchToHttp().getRequest<KidAuthenticatedRequest>().kid,
);
