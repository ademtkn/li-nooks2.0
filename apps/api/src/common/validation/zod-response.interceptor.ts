import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  InternalServerErrorException,
  type NestInterceptor,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type Observable, map } from "rxjs";
import type { ZodType } from "zod";

export const RESPONSE_CONTRACT = "linooks:response-contract";

export const ZodResponse = (schema: ZodType): MethodDecorator & ClassDecorator =>
  SetMetadata(RESPONSE_CONTRACT, schema);

@Injectable()
export class ZodResponseInterceptor implements NestInterceptor {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const schema = this.reflector.getAllAndOverride<ZodType>(RESPONSE_CONTRACT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!schema) return next.handle();

    return next.handle().pipe(
      map((value: unknown) => {
        const result = schema.safeParse(value);
        if (!result.success) {
          // A server-side contract failure is never reported as a client input error.
          throw new InternalServerErrorException("Response validation failed");
        }
        return result.data;
      }),
    );
  }
}
