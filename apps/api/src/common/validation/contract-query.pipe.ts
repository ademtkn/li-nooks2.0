import { BookListQuery, Pagination } from "@linooks/contracts";
import { BadRequestException, Injectable, type PipeTransform } from "@nestjs/common";
import { ContractValidationException } from "./zod-validation.pipe";

function checkWindow(query: Pagination): void {
  const offset = (query.page - 1) * query.perPage;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 2_147_483_647)
    throw new BadRequestException("Pagination is outside the supported range");
}

/** Convert transport-only numeric strings before applying the unchanged shared contract. */
@Injectable()
export class BookQueryPipe implements PipeTransform<unknown, BookListQuery> {
  transform(input: unknown): BookListQuery {
    const query = typeof input === "object" && input !== null ? { ...input } : input;
    if (
      query &&
      typeof query === "object" &&
      "categoryId" in query &&
      typeof query.categoryId === "string"
    ) {
      query.categoryId = /^[1-9]\d*$/.test(query.categoryId)
        ? Number(query.categoryId)
        : Number.NaN;
    }
    const result = BookListQuery.safeParse(query);
    if (!result.success) throw new ContractValidationException(result.error.issues);
    checkWindow(result.data);
    return result.data;
  }
}

@Injectable()
export class PaginationPipe implements PipeTransform<unknown, Pagination> {
  transform(value: unknown): Pagination {
    const result = Pagination.safeParse(value);
    if (!result.success) throw new ContractValidationException(result.error.issues);
    checkWindow(result.data);
    return result.data;
  }
}
