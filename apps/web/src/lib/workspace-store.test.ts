import assert from "node:assert/strict";
import test from "node:test";
import {
  Assignment,
  ClassRoom,
  ReportRequest,
  ReportResult,
  School,
  SchoolStats,
  TeacherDashboardStats,
} from "@linooks/contracts";
import { mockReaderBook } from "../mocks/reader";
import {
  DEMO_SCHOOL,
  DEMO_TEACHER,
  WorkspaceError,
  createWorkspaceSeed,
  createWorkspaceStore,
  reportCsv,
  schoolSubscriptionState,
} from "./workspace-store";

const errorCode = (code: string) => (error: unknown) =>
  error instanceof WorkspaceError && error.code === code;
test("scoped synthetic snapshots validate and do not expose other schools or teacher rosters", () => {
  const store = createWorkspaceStore();
  const teacher = store.view(DEMO_TEACHER);
  const school = store.view(DEMO_SCHOOL);
  assert.deepEqual(
    teacher.classes.map((row) => row.id),
    [1, 2],
  );
  assert.deepEqual(
    school.classes.map((row) => row.id),
    [1, 2, 3],
  );
  assert.equal(Object.values(school.enrollments).flat().length, 21);
  assert.ok(!JSON.stringify(teacher).includes("Other School"));
  assert.ok(!teacher.studentDetails[9001]);
  assert.ok(teacher.profile.id.includes("-"));
  assert.equal(teacher.classes[0].teacherId, 1);
  ClassRoom.array().parse(school.classes);
  Assignment.array().parse(teacher.assignments);
  SchoolStats.parse(store.schoolStats(DEMO_SCHOOL));
  TeacherDashboardStats.parse(store.teacherStats(DEMO_TEACHER));
  teacher.classes[0].name = "Changed outside store";
  assert.equal(store.view(DEMO_TEACHER).classes[0].name, "2 A");
});
test("workspace library and assignment summaries match the actual four-page reader previews", () => {
  const store = createWorkspaceStore();
  const view = store.view(DEMO_SCHOOL);
  for (const book of view.books) {
    const detail = mockReaderBook(book.id);
    assert.ok(detail);
    assert.equal(book.pageCount, detail.pageCount);
    assert.equal(book.hasAudio, detail.hasAudio);
    assert.equal(book.hasQuiz, detail.quiz !== null);
  }
  for (const assignment of view.assignments) {
    assert.equal(assignment.book.pageCount, 4);
    assert.equal(assignment.quizRequired, assignment.book.hasQuiz);
    if (!assignment.book.hasQuiz)
      assert.ok(view.assignmentKids[assignment.id].every((row) => row.quizScore === null));
  }
  for (const event of view.activities) {
    assert.ok(event.pagesRead <= 4);
    if (!view.books.find((book) => book.id === event.bookId)?.hasQuiz)
      assert.equal(event.quizScore, null);
  }
});
test("separate factories isolate demo sessions and emit updates for successful mutations", () => {
  const first = createWorkspaceStore();
  const second = createWorkspaceStore();
  let updates = 0;
  const unsubscribe = first.subscribe(() => updates++);
  const before = first.getSnapshot();
  first.createTeacher(DEMO_SCHOOL, {
    name: "Demo New Teacher",
    email: null,
    phone: null,
    schoolId: 1,
  });
  assert.notEqual(first.getSnapshot(), before);
  assert.equal(updates, 1);
  assert.equal(first.view(DEMO_SCHOOL).teachers.length, 4);
  assert.equal(second.view(DEMO_SCHOOL).teachers.length, 3);
  unsubscribe();
  first.updateProfile(DEMO_SCHOOL, { name: "Demo Manager", email: null, locale: "ky" });
  assert.equal(updates, 1);
});
test("school creates, assigns and deletes an empty class while teacher scope stays narrow", () => {
  const store = createWorkspaceStore();
  const created = store.createClass(DEMO_SCHOOL, {
    name: "Demo New Class",
    grade: "5",
    schoolId: 1,
    teacherId: 2,
    languageId: 1,
  });
  assert.equal(created.kidCount, 0);
  assert.ok(!store.view(DEMO_TEACHER).classes.some((row) => row.id === created.id));
  store.updateClass(DEMO_SCHOOL, created.id, { teacherId: 1 });
  assert.ok(store.view(DEMO_TEACHER).classes.some((row) => row.id === created.id));
  store.updateClass(DEMO_TEACHER, created.id, {
    name: "Teacher's demo class",
    grade: "6",
    languageId: 2,
  });
  assert.throws(
    () => store.updateClass(DEMO_TEACHER, created.id, { teacherId: 2 }),
    errorCode("scope"),
  );
  assert.throws(
    () =>
      store.createClass(DEMO_TEACHER, {
        name: "Invalid",
        grade: null,
        schoolId: 1,
        teacherId: 1,
        languageId: 1,
      }),
    errorCode("scope"),
  );
  store.deleteClass(DEMO_SCHOOL, created.id);
  assert.ok(!store.view(DEMO_SCHOOL).classes.some((row) => row.id === created.id));
  assert.throws(() => store.deleteClass(DEMO_SCHOOL, 1), errorCode("conflict"));
});
test("cross-school or foreign-teacher class and identity mutations are rejected", () => {
  const store = createWorkspaceStore();
  const before = structuredClone(store.getSnapshot());
  assert.throws(
    () =>
      store.createClass(DEMO_SCHOOL, {
        name: "Foreign",
        grade: null,
        schoolId: 2,
        teacherId: 90,
        languageId: 1,
      }),
    errorCode("scope"),
  );
  assert.throws(() => store.updateClass(DEMO_SCHOOL, 1, { teacherId: 90 }), errorCode("scope"));
  assert.throws(
    () => store.updateTeacher(DEMO_SCHOOL, 90, { name: "Foreign" }),
    errorCode("scope"),
  );
  assert.throws(() => store.getStudents(DEMO_TEACHER, 3), errorCode("scope"));
  assert.deepEqual(store.getSnapshot(), before);
});
test("student import is validated atomically and updates shared roster/counts without storing credentials", () => {
  const store = createWorkspaceStore();
  const before = structuredClone(store.getSnapshot());
  assert.throws(() =>
    store.importStudents(DEMO_TEACHER, {
      classId: 1,
      students: [
        { name: "Demo Good", birthYear: 2017 },
        { name: "Demo Invalid", birthYear: 1900 },
      ],
    }),
  );
  assert.deepEqual(store.getSnapshot(), before);
  const added = store.importStudents(DEMO_TEACHER, {
    classId: 1,
    students: [{ name: "Demo Imported Reader", birthYear: 2017, username: "demo-imported" }],
  });
  assert.equal(added.length, 1);
  assert.equal(store.getStudents(DEMO_TEACHER, 1).length, 9);
  assert.equal(store.schoolStats(DEMO_SCHOOL).totalKids, 22);
  const metadata = store.view(DEMO_TEACHER).studentDetails[added[0].kidId];
  assert.equal(metadata.pinReady, false);
  assert.equal(metadata.parentLinked, false);
  assert.ok(!("pin" in metadata));
  assert.ok(!("password" in metadata));
  assert.throws(
    () =>
      store.importStudents(DEMO_TEACHER, {
        classId: 1,
        students: [{ name: "Demo Duplicate", birthYear: 2017, username: "DEMO-IMPORTED" }],
      }),
    errorCode("conflict"),
  );
});
test("join approvals update roster once, rejection does not, and foreign access fails", () => {
  const store = createWorkspaceStore();
  store.decideJoinRequest(DEMO_TEACHER, 1, "approved");
  assert.equal(store.getStudents(DEMO_TEACHER, 1).length, 9);
  assert.equal(store.view(DEMO_TEACHER).joinRequests[0].status, "approved");
  assert.throws(() => store.decideJoinRequest(DEMO_TEACHER, 1, "approved"), errorCode("conflict"));
  store.decideJoinRequest(DEMO_TEACHER, 2, "rejected");
  assert.equal(store.getStudents(DEMO_TEACHER, 2).length, 7);
  const otherTeacher = { ...DEMO_TEACHER, teacherId: 2 };
  assert.throws(
    () => createWorkspaceStore().decideJoinRequest(otherTeacher, 1, "approved"),
    errorCode("scope"),
  );
});
test("password-card preview accepts only selected students in the owned class", () => {
  const store = createWorkspaceStore();
  const selected = store.passwordCardStudents(DEMO_TEACHER, { classId: 1, kidIds: [101, 103] });
  assert.deepEqual(
    selected.map((row) => row.kidId),
    [101, 103],
  );
  assert.throws(
    () => store.passwordCardStudents(DEMO_TEACHER, { classId: 1, kidIds: [301] }),
    errorCode("invalid"),
  );
  assert.throws(
    () => store.passwordCardStudents(DEMO_TEACHER, { classId: 1, kidIds: [] }),
    errorCode("invalid"),
  );
});
test("assignment creation enforces real targets, class membership and quiz availability", () => {
  const store = createWorkspaceStore();
  assert.throws(
    () => store.createAssignment(DEMO_TEACHER, { title: "No targets", bookId: 1 }),
    errorCode("invalid"),
  );
  assert.throws(
    () =>
      store.createAssignment(DEMO_TEACHER, {
        title: "Foreign targets",
        bookId: 1,
        classId: 1,
        kidIds: [301],
      }),
    errorCode("invalid"),
  );
  assert.throws(
    () =>
      store.createAssignment(DEMO_TEACHER, {
        title: "No quiz",
        bookId: 3,
        classId: 1,
        quizRequired: true,
      }),
    errorCode("invalid"),
  );
  const assignment = store.createAssignment(DEMO_TEACHER, {
    title: "Demo subset reading",
    bookId: 1,
    classId: 1,
    kidIds: [101, 102],
    quizRequired: true,
  });
  assert.deepEqual(assignment.progress, { completed: 0, total: 2 });
  assert.deepEqual(
    store.view(DEMO_TEACHER).assignmentKids[assignment.id].map((row) => row.kidId),
    [101, 102],
  );
  assert.equal(
    store.view(DEMO_SCHOOL).assignments.find((row) => row.id === assignment.id)?.title,
    "Demo subset reading",
  );
});
test("assignment edits preserve completion history and reject retargeting and foreign edits", () => {
  const store = createWorkspaceStore();
  const before = store.view(DEMO_TEACHER).assignmentKids[1];
  const edited = store.updateAssignment(DEMO_TEACHER, 1, {
    title: "Demo updated title",
    dueDate: "2026-12-20T12:00:00.000Z",
  });
  assert.equal(edited.title, "Demo updated title");
  assert.deepEqual(store.view(DEMO_TEACHER).assignmentKids[1], before);
  assert.throws(
    () => store.updateAssignment(DEMO_TEACHER, 1, { bookId: 2 }),
    errorCode("conflict"),
  );
  assert.throws(
    () => store.updateAssignment(DEMO_TEACHER, 3, { title: "Foreign" }),
    errorCode("scope"),
  );
  store.deleteAssignment(DEMO_TEACHER, 1);
  assert.ok(!store.view(DEMO_TEACHER).assignmentKids[1]);
});
test("reports filter actual event dates and classes, with precise distinct readers and score averages", () => {
  const store = createWorkspaceStore();
  const make = (preset: "today" | "month") =>
    ReportRequest.parse({
      period: { preset },
      metrics: ["books_read", "active_kids", "avg_quiz_score", "quizzes_taken"],
    });
  const today = store.report(DEMO_SCHOOL, make("today"));
  const month = store.report(DEMO_SCHOOL, make("month"));
  assert.ok(month.totals.books_read > today.totals.books_read);
  ReportResult.parse(month);
  const classReport = store.report(DEMO_SCHOOL, { ...make("month"), classId: 1 });
  const events = store
    .view(DEMO_SCHOOL)
    .activities.filter(
      (row) => row.classId === 1 && row.at >= month.period.from && row.at <= month.period.to,
    );
  const scores = events.flatMap((row) => (row.quizScore === null ? [] : [row.quizScore]));
  assert.equal(classReport.totals.active_kids, new Set(events.map((row) => row.kidId)).size);
  assert.equal(
    classReport.totals.avg_quiz_score,
    Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
  );
  const teacherReport = store.report(DEMO_SCHOOL, make("month"), "day", 2);
  const teacherClass = store.report(DEMO_SCHOOL, { ...make("month"), classId: 3 });
  assert.deepEqual(teacherReport.totals, teacherClass.totals);
  assert.throws(
    () => store.report(DEMO_TEACHER, { ...make("month"), classId: 3 }),
    errorCode("scope"),
  );
  assert.throws(
    () => store.report(DEMO_SCHOOL, { ...make("month"), schoolId: 2 }),
    errorCode("scope"),
  );
});
test("report breakdowns retain additive totals and date ranges reject invalid input", () => {
  const store = createWorkspaceStore();
  const request = ReportRequest.parse({
    period: { preset: "month" },
    metrics: ["books_read", "pages_read"],
  });
  const daily = store.report(DEMO_SCHOOL, request);
  for (const dimension of ["weekday", "category", "class", "teacher"] as const) {
    const report = store.report(DEMO_SCHOOL, request, dimension);
    assert.deepEqual(report.totals, daily.totals);
    assert.equal(
      report.rows.reduce((sum, row) => sum + row.values.books_read, 0),
      daily.totals.books_read,
    );
  }
  assert.throws(
    () =>
      store.report(DEMO_SCHOOL, {
        ...request,
        period: {
          preset: "custom",
          from: "2026-12-10T00:00:00.000Z",
          to: "2026-12-01T00:00:00.000Z",
        },
      }),
    errorCode("invalid"),
  );
  const empty = store.report(DEMO_SCHOOL, {
    ...request,
    period: { preset: "custom", from: "2020-01-01T00:00:00.000Z", to: "2020-01-02T00:00:00.000Z" },
  });
  assert.deepEqual(empty.rows, []);
  assert.equal(empty.totals.books_read, 0);
});
test("same-named classes and teachers retain separate comparison rows and metrics", () => {
  const store = createWorkspaceStore();
  const request = ReportRequest.parse({
    period: { preset: "month" },
    metrics: ["books_read", "listen_minutes", "pages_read", "active_kids"],
  });
  const values = (rows: { values: Record<string, number> }[]) =>
    rows.map((row) => JSON.stringify(row.values)).sort();
  const classes = store.view(DEMO_SCHOOL).classes;
  const expectedClasses = classes.map((row) => ({
    values: store.report(DEMO_SCHOOL, { ...request, classId: row.id }).totals,
  }));
  store.updateClass(DEMO_SCHOOL, 2, { name: classes[0].name });
  const classReport = store.report(DEMO_SCHOOL, request, "class");
  assert.equal(classReport.rows.length, classes.length);
  assert.equal(classReport.rows.filter((row) => row.label === classes[0].name).length, 2);
  assert.deepEqual(values(classReport.rows), values(expectedClasses));

  const expectedTeachers = [1, 2].map((id) => ({
    values: store.report(DEMO_SCHOOL, request, "day", id).totals,
  }));
  const name = store.view(DEMO_SCHOOL).teachers[0].name;
  store.updateTeacher(DEMO_SCHOOL, 2, { name });
  const teacherReport = store.report(DEMO_SCHOOL, request, "teacher");
  assert.equal(teacherReport.rows.length, 2);
  assert.ok(teacherReport.rows.every((row) => row.label === name));
  assert.deepEqual(values(teacherReport.rows), values(expectedTeachers));
  assert.deepEqual(classReport.totals, teacherReport.totals);
  ReportResult.parse(classReport);
  ReportResult.parse(teacherReport);
});
test("leaderboard ranks scoped activity and uses no account reward mutation", () => {
  const store = createWorkspaceStore();
  const before = structuredClone(store.getSnapshot());
  const board = store.leaderboard(DEMO_TEACHER, "class", "month", 1);
  assert.ok(board.entries.every((row) => row.kidId >= 101 && row.kidId <= 108 && !row.isMe));
  const last = board.entries.at(-1);
  assert.ok(last);
  assert.ok(board.entries[0].points >= last.points);
  assert.throws(() => store.leaderboard(DEMO_TEACHER, "class", "month", 3), errorCode("scope"));
  assert.deepEqual(store.getSnapshot(), before);
});
test("profile saves only contract fields and cannot change role, school or UUID", () => {
  const store = createWorkspaceStore();
  const profile = store.updateProfile(DEMO_SCHOOL, {
    name: "Demo Edited",
    email: "demo-edited@example.test",
    locale: "ru",
    role: "admin",
    schoolId: 2,
    password: "must never be stored",
  });
  assert.equal(profile.role, "deputy");
  assert.equal(profile.schoolId, 1);
  assert.equal(profile.id, DEMO_SCHOOL.userId);
  assert.ok(!JSON.stringify(store.getSnapshot()).includes("must never be stored"));
  store.updateProfile(DEMO_TEACHER, {
    name: "Demo Renamed Teacher",
    email: "renamed@example.test",
    locale: "en",
  });
  assert.equal(
    store.view(DEMO_SCHOOL).teachers.find((row) => row.id === 1)?.name,
    "Demo Renamed Teacher",
  );
});
test("school teacher edits update the linked demo profile without touching other identities", () => {
  const store = createWorkspaceStore();
  const original = store.view(DEMO_TEACHER).profile;
  const schoolProfile = store.view(DEMO_SCHOOL).profile;
  const edited = store.updateTeacher(DEMO_SCHOOL, 1, {
    name: "Demo Shared Name",
    email: "edited-teacher@example.test",
    phone: "+996 000 000 000",
  });
  assert.deepEqual(store.view(DEMO_TEACHER).profile, {
    ...original,
    name: edited.name,
    email: edited.email,
  });
  store.updateTeacher(DEMO_SCHOOL, 2, {
    name: edited.name,
    email: "different-teacher@example.test",
  });
  assert.equal(store.view(DEMO_TEACHER).profile.email, edited.email);
  assert.deepEqual(store.view(DEMO_SCHOOL).profile, schoolProfile);
});
test("CSV preserves multilingual data and escapes spreadsheet formulas, quotes and newlines", () => {
  const csv = reportCsv({
    title: "Demo",
    period: { from: "", to: "" },
    rows: [
      { label: '  =HYPERLINK("x")', values: { books_read: 1 } },
      { label: 'Кыргызча, "текст"\nСтрока', values: { books_read: 2 } },
    ],
    totals: { books_read: 3 },
  });
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"\'  =HYPERLINK(""x"")"'));
  assert.ok(csv.includes('"Кыргызча, ""текст""\nСтрока"'));
  assert.ok(csv.includes('"total","3"'));
});
test("caller supplied seed is isolated from store mutations", () => {
  const seed = createWorkspaceSeed();
  const store = createWorkspaceStore(seed);
  store.updateClass(DEMO_SCHOOL, 1, { name: "Demo changed" });
  assert.equal(seed.classes[0].name, "2 A");
});

test("school settings project only the owned school and atomically save contract fields and contacts", () => {
  const store = createWorkspaceStore();
  const otherBefore = store.getSnapshot().schools.find((school) => school.id === 2);
  const managerBefore = store.view(DEMO_SCHOOL).profile;
  const image = "data:image/png;base64,aGVsbG8=";
  const saved = store.updateSchool(DEMO_SCHOOL, {
    id: 2,
    name: "Demo School Updated",
    logoUrl: image,
    email: "updated-school@example.test",
    phone: "+996 000 000 001",
    subscriptionExpiresAt: "2099-01-01T00:00:00.000Z",
    status: "inactive",
    role: "admin",
  });
  School.parse(saved);
  assert.equal(saved.id, 1);
  assert.equal(saved.status, "active");
  assert.equal(saved.subscriptionExpiresAt, "2027-06-30T23:59:59.000Z");
  assert.equal(saved.logoUrl, image);
  const teacher = store.view(DEMO_TEACHER);
  assert.equal(teacher.school.name, "Demo School Updated");
  assert.equal(teacher.schoolContact.email, "updated-school@example.test");
  assert.deepEqual(store.view(DEMO_SCHOOL).profile, managerBefore);
  assert.deepEqual(
    store.getSnapshot().schools.find((school) => school.id === 2),
    otherBefore,
  );
  assert.ok(!JSON.stringify(teacher).includes("other-school@example.test"));
  assert.ok(!JSON.stringify(teacher.teacherSubjects).includes("Other subject"));
  const before = structuredClone(store.getSnapshot());
  assert.throws(() => store.updateSchool(DEMO_TEACHER, { name: "Denied" }), errorCode("scope"));
  assert.throws(() => store.updateSchool(DEMO_SCHOOL, { name: "Partial", email: "not-email" }));
  assert.throws(() => store.updateSchool(DEMO_SCHOOL, { name: " " }), errorCode("invalid"));
  assert.deepEqual(store.getSnapshot(), before);
});

test("school logo preview accepts raster data or HTTPS and rejects unsafe protocols without partial mutation", () => {
  const store = createWorkspaceStore();
  store.updateSchool(DEMO_SCHOOL, { logoUrl: "https://images.example.test/demo-school.webp" });
  const before = structuredClone(store.getSnapshot());
  for (const logoUrl of [
    "javascript:alert(1)",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "http://images.example.test/logo.png",
    "https://password:secret@images.example.test/logo.png",
    `data:image/png;base64,${"A".repeat(2_796_204)}`,
  ]) {
    assert.throws(() => store.updateSchool(DEMO_SCHOOL, { name: "Must not save", logoUrl }));
    assert.deepEqual(store.getSnapshot(), before);
  }
  store.updateSchool(DEMO_SCHOOL, { logoUrl: null });
  assert.equal(store.view(DEMO_SCHOOL).school.logoUrl, null);
});

test("custom class codes stay unique while enrollment counts remain tied to real synthetic roster rows", () => {
  const store = createWorkspaceStore();
  const input = { name: "Demo Custom Class", grade: "3", schoolId: 1, teacherId: 1, languageId: 2 };
  const created = store.createClass(DEMO_SCHOOL, { ...input, kidCount: 80 }, { code: "new3a" });
  assert.equal(created.code, "NEW3A");
  assert.equal(created.kidCount, 0);
  assert.equal(store.getStudents(DEMO_TEACHER, created.id).length, 0);
  const before = structuredClone(store.getSnapshot());
  assert.throws(
    () => store.createClass(DEMO_SCHOOL, input, { code: " new3a " }),
    errorCode("conflict"),
  );
  assert.throws(() => store.createClass(DEMO_SCHOOL, input, { code: "" }), errorCode("invalid"));
  assert.throws(
    () => store.updateClass(DEMO_SCHOOL, created.id, { name: "Partial" }, { code: "DEMO2A" }),
    errorCode("conflict"),
  );
  assert.throws(
    () => store.updateClass(DEMO_TEACHER, created.id, {}, { code: "DENIED" }),
    errorCode("scope"),
  );
  assert.deepEqual(store.getSnapshot(), before);
  store.importStudents(DEMO_TEACHER, {
    classId: created.id,
    students: [{ name: "Demo Enrolled Reader", birthYear: 2017 }],
  });
  const edited = store.updateClass(DEMO_SCHOOL, created.id, { kidCount: 55 }, { code: "CLASSNEW" });
  assert.equal(edited.code, "CLASSNEW");
  assert.equal(edited.kidCount, 1);
  assert.equal(store.view(DEMO_SCHOOL).enrollments[created.id].length, 1);
});

test("teacher subjects remain scoped preview data and cannot bypass identity validation", () => {
  const store = createWorkspaceStore();
  const created = store.createTeacher(
    DEMO_SCHOOL,
    {
      name: "Demo Subject Teacher",
      email: "subject@example.test",
      phone: null,
      schoolId: 1,
    },
    { subject: "  Reading and languages  " },
  );
  assert.ok(!("subject" in created));
  assert.equal(store.view(DEMO_SCHOOL).teacherSubjects[created.id], "Reading and languages");
  assert.ok(!store.view(DEMO_TEACHER).teacherSubjects[created.id]);
  store.updateTeacher(
    DEMO_SCHOOL,
    created.id,
    { phone: "+996 000 000 002" },
    { subject: "Reading" },
  );
  assert.equal(store.view(DEMO_SCHOOL).teacherSubjects[created.id], "Reading");
  const before = structuredClone(store.getSnapshot());
  assert.throws(
    () =>
      store.updateTeacher(
        DEMO_SCHOOL,
        created.id,
        { name: "Partial" },
        { subject: "X".repeat(121) },
      ),
    errorCode("invalid"),
  );
  assert.throws(
    () => store.updateTeacher(DEMO_SCHOOL, 90, {}, { subject: "Foreign" }),
    errorCode("scope"),
  );
  assert.deepEqual(store.getSnapshot(), before);
});

test("school subscriptions expose active, expired and absent states without activating paid access", () => {
  for (const subscription of ["active", "expired", "none"] as const) {
    const store = createWorkspaceStore(createWorkspaceSeed({ subscription }));
    const before = structuredClone(store.getSnapshot());
    const school = store.view(DEMO_SCHOOL).school;
    assert.equal(schoolSubscriptionState(school), subscription);
    if (school.subscriptionExpiresAt) {
      assert.equal(schoolSubscriptionState(school, school.subscriptionExpiresAt), "expired");
    }
    assert.deepEqual(store.getSnapshot(), before);
  }
});
