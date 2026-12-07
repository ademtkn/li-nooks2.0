import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Assignment,
  BookSummary,
  ClassRoom,
  HomePayload,
  LoginResponse,
  SchoolStats,
  TeacherDashboardStats,
  UpgradeOptions,
  listResponse,
} from "@linooks/contracts";
import * as mocks from "./data";

test("every mock matches the shared contract", () => {
  for (const book of mocks.mockBooks) BookSummary.parse(book);
  HomePayload.parse(mocks.mockHome({ popular: "Popular", new: "New" }));
  listResponse(ClassRoom).parse(mocks.mockClasses);
  listResponse(Assignment).parse(mocks.mockAssignments);
  TeacherDashboardStats.parse(mocks.mockTeacherStats);
  SchoolStats.parse(mocks.mockSchoolStats);
  LoginResponse.parse(mocks.mockLogin("demo", "teacher"));
  const features = { free: [], individual: [], class: [], school: [] };
  UpgradeOptions.parse(
    mocks.mockUpgradeOptions({ free: "F", individual: "P", class: "C", school: "S", features }),
  );
});

test("every age group on the landing page has books", () => {
  for (const age of ["3-5", "6-8", "9-11", "12-14"]) {
    assert.ok(
      mocks.mockBooks.some((book) => book.ageRating === age),
      age,
    );
  }
});
