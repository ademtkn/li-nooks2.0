import { ApiError, type ErrorCode } from "@linooks/contracts";
import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import { ContractValidationException } from "../validation/zod-validation.pipe";

const clientErrors: Record<number, { code: ErrorCode; message: string }> = {
  400: { code: "VALIDATION_ERROR", message: "Invalid request" },
  401: { code: "UNAUTHENTICATED", message: "Authentication required" },
  402: { code: "PAYMENT_REQUIRED", message: "Payment required" },
  403: { code: "FORBIDDEN", message: "Access denied" },
  404: { code: "NOT_FOUND", message: "Resource not found" },
  409: { code: "CONFLICT", message: "Request conflicts with current state" },
  429: { code: "RATE_LIMITED", message: "Too many requests" },
};

function exceptionStatus(exception: unknown): number {
  const value =
    exception instanceof HttpException
      ? exception.getStatus()
      : typeof exception === "object" && exception !== null && "statusCode" in exception
        ? exception.statusCode
        : 500;
  return typeof value === "number" && Number.isInteger(value) && value >= 400 && value <= 599
    ? value
    : 500;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const reply = http.getResponse<FastifyReply>();
    const request = http.getRequest<FastifyRequest>();
    const status = exceptionStatus(exception);
    const fallback =
      status < 500
        ? { code: "VALIDATION_ERROR" as const, message: "Invalid request" }
        : { code: "INTERNAL" as const, message: "Internal server error" };
    const descriptor = clientErrors[status] ?? fallback;
    const payload = ApiError.parse({
      error: {
        ...descriptor,
        ...(exception instanceof ContractValidationException
          ? { message: "Request validation failed", details: exception.details }
          : {}),
        requestId: request.id,
      },
    });

    reply.header("x-request-id", request.id).status(status).send(payload);
  }
}
