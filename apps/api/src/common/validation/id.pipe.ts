import { Id } from "@linooks/contracts";
import { Injectable, NotFoundException, type PipeTransform } from "@nestjs/common";
import { ContractValidationException } from "./zod-validation.pipe";

@Injectable()
export class IdPipe implements PipeTransform<unknown, number> {
  transform(value: unknown): number {
    const input = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : value;
    const result = Id.safeParse(input);
    if (!result.success) throw new ContractValidationException(result.error.issues);
    if (result.data > 2_147_483_647) throw new NotFoundException();
    return result.data;
  }
}
