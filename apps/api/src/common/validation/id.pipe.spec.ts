import { BookQueryPipe } from "./contract-query.pipe";
import { IdPipe } from "./id.pipe";

describe("Shared contract HTTP conversion", () => {
  const id = new IdPipe();
  it.each(["1", "42", 2])("accepts positive ID %s", (value) =>
    expect(id.transform(value)).toBe(Number(value)),
  );
  it.each(["1x", "1.5", "-1", "0", ["1"], null, "1e2"])("rejects malformed IDs %s", (value) =>
    expect(() => id.transform(value)).toThrow(),
  );
  it("coerces categoryId without copying the contract or accepting partial integers", () => {
    const pipe = new BookQueryPipe();
    expect(pipe.transform({ categoryId: "2", page: "3", perPage: "10", language: "ky" })).toEqual({
      categoryId: 2,
      page: 3,
      perPage: 10,
      language: "ky",
    });
    expect(() => pipe.transform({ categoryId: "2x" })).toThrow();
    expect(() => pipe.transform({ categoryId: ["2"] })).toThrow();
    expect(() => pipe.transform({ page: "1e100" })).toThrow();
  });
});
