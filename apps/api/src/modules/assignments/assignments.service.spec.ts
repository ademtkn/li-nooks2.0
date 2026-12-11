import { Assignment } from "@linooks/contracts";
import { assignmentDueDate, assignmentState } from "./assignments.service";

describe("child assignment dates and status", () => {
  const now = new Date("2026-12-12T12:00:00Z");
  it("preserves an absent date as null instead of 1970", () => {
    expect(assignmentDueDate(null)).toBeNull();
    expect(assignmentState("assigned", null, now)).toBe("assigned");
  });
  it("derives overdue only for unfinished assignments", () => {
    const past = new Date("2026-12-11T12:00:00Z");
    expect(assignmentState("assigned", past, now)).toBe("overdue");
    expect(assignmentState("in_progress", past, now)).toBe("overdue");
    expect(assignmentState("completed", past, now)).toBe("completed");
  });
  it("formats real dates for the shared DTO and rejects invalid values", () => {
    expect(Assignment.shape.dueDate.parse(assignmentDueDate(now))).toBe("2026-12-12T12:00:00.000Z");
    expect(Assignment.shape.dueDate.safeParse("Invalid Date").success).toBe(false);
    expect(Assignment.shape.dueDate.safeParse("not-a-date").success).toBe(false);
    expect(() => assignmentDueDate(new Date(Number.NaN))).toThrow(RangeError);
  });
});
