import type { Role } from "@linooks/contracts";
import { type ExecutionContext, SetMetadata, createParamDecorator } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import type { AuthPrincipal } from "./auth.service";

export const PUBLIC_ROUTE = "linooks:public";
export const REQUIRED_ROLES = "linooks:roles";
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
export const Roles = (...roles: Role[]) => SetMetadata(REQUIRED_ROLES, roles);
export type AuthenticatedRequest = FastifyRequest & { auth: AuthPrincipal };
export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().auth,
);
