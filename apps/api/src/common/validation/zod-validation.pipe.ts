import type { ApiError } from "@linooks/contracts";
import { BadRequestException, Injectable, type PipeTransform } from "@nestjs/common";
import type { ZodIssue, ZodType, output } from "zod";

type ValidationDetails = NonNullable<ApiError["error"]["details"]>;

const issueMessages: Record<ZodIssue["code"], string> = {
  invalid_type: "Invalid value type",
  invalid_literal: "Unsupported value",
  custom: "Invalid value",
  invalid_union: "Invalid value",
  invalid_union_discriminator: "Unsupported value",
  invalid_enum_value: "Unsupported value",
  unrecognized_keys: "Unexpected fields",
  invalid_arguments: "Invalid arguments",
  invalid_return_type: "Invalid value",
  invalid_date: "Invalid date",
  invalid_string: "Invalid string format",
  too_small: "Value is too short or too small",
  too_big: "Value is too long or too large",
  invalid_intersection_types: "Invalid value",
  not_multiple_of: "Invalid number",
  not_finite: "Number must be finite",
};

/** Retains field paths without echoing credentials or user-supplied values. */
export class ContractValidationException extends BadRequestException {
  readonly details: ValidationDetails;

  constructor(issues: ZodIssue[]) {
    super("Request validation failed");
    this.details = issues.slice(0, 20).map((issue) => ({
      ...(issue.path.length > 0 ? { field: issue.path.join(".").slice(0, 200) } : {}),
      message: issueMessages[issue.code],
    }));
  }
}

@Injectable()
export class ZodValidationPipe<T extends ZodType> implements PipeTransform<unknown, output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): output<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new ContractValidationException(result.error.issues);
    }
    return result.data;
  }
}
