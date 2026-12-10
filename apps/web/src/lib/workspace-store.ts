/** In-memory synthetic workspace. No credentials, live identities or network writes. */
import {
  Assignment,
  AssignmentKidStatus,
  AuthUser,
  BookSummary,
  ClassJoinRequest,
  ClassRoom,
  CreateAssignmentRequest,
  CreateClassRequest,
  Id,
  ImportStudentsRequest,
  IsoDate,
  Leaderboard,
  PasswordCardsRequest,
  ReportRequest,
  ReportResult,
  School,
  SchoolStats,
  StudentEnrollment,
  TeacherDashboardStats,
  TeacherProfile,
} from "@linooks/contracts";
import { mockBooks } from "../mocks/data";
import { demoSummary } from "../mocks/reader";

export type WorkspaceRole = "teacher" | "deputy";
export type WorkspaceActor = {
  role: WorkspaceRole;
  schoolId: number;
  teacherId?: number;
  userId: string;
};
export const DEMO_NOW = "2026-12-07T12:00:00.000Z";
export const DEMO_TEACHER: WorkspaceActor = {
  role: "teacher",
  schoolId: 1,
  teacherId: 1,
  userId: "00000000-0000-4000-8000-000000000011",
};
export const DEMO_SCHOOL: WorkspaceActor = {
  role: "deputy",
  schoolId: 1,
  userId: "00000000-0000-4000-8000-000000000012",
};
export type WorkspaceActivity = {
  id: number;
  classId: number;
  kidId: number;
  bookId: number;
  at: string;
  category: "nature" | "adventure" | "friendship";
  booksRead: number;
  listenMinutes: number;
  pagesRead: number;
  quizScore: number | null;
  coinsEarned: number;
};
export type WorkspaceStudentDetail = {
  parentLinked: boolean;
  pinReady: boolean;
  birthYear: number;
  username: string;
};
export type WorkspaceState = {
  schools: School[];
  schoolContacts: Record<number, SchoolContact>;
  teacherSubjects: Record<number, string>;
  classes: ClassRoom[];
  teachers: TeacherProfile[];
  books: BookSummary[];
  enrollments: Record<number, StudentEnrollment[]>;
  studentDetails: Record<number, WorkspaceStudentDetail>;
  assignments: Assignment[];
  assignmentKids: Record<number, AssignmentKidStatus[]>;
  joinRequests: ClassJoinRequest[];
  activities: WorkspaceActivity[];
  profiles: Record<string, AuthUser>;
};
export type SchoolContact = Pick<TeacherProfile, "email" | "phone">;
export type WorkspaceView = Omit<WorkspaceState, "profiles" | "schools" | "schoolContacts"> & {
  profile: AuthUser;
  school: School;
  schoolContact: SchoolContact;
};
export type ReportDimension = "day" | "weekday" | "category" | "class" | "teacher";
export type TeacherDraft = Pick<TeacherProfile, "name" | "email" | "phone" | "schoolId">;
export type ProfileDraft = Pick<AuthUser, "name" | "email" | "locale">;
export type ClassPreviewOptions = { code?: string };
export type TeacherPreviewOptions = { subject?: string };
export type SchoolSubscriptionState = "active" | "expired" | "none";
const teacherDraft = TeacherProfile.pick({ name: true, email: true, phone: true, schoolId: true });
const profileDraft = AuthUser.pick({ name: true, email: true, locale: true });
const schoolDraft = School.pick({ name: true, logoUrl: true, locales: true }).partial();
const schoolContactDraft = TeacherProfile.pick({ email: true, phone: true }).partial();

export class WorkspaceError extends Error {
  constructor(public readonly code: "scope" | "invalid" | "missing" | "conflict") {
    super(code);
  }
}
const clone = <T>(value: T): T => structuredClone(value);
const day = (at: string) => at.slice(0, 10);
const nextId = (rows: { id: number }[]) => Math.max(0, ...rows.map((row) => row.id)) + 1;
function assert(condition: unknown, code: WorkspaceError["code"] = "scope"): asserts condition {
  if (!condition) throw new WorkspaceError(code);
}

/** The original school subscription display is read-only; no paid entitlement is issued. */
export function schoolSubscriptionState(school: School, at = DEMO_NOW): SchoolSubscriptionState {
  const { subscriptionExpiresAt } = School.parse(school);
  if (!subscriptionExpiresAt) return "none";
  return Date.parse(subscriptionExpiresAt) > Date.parse(IsoDate.parse(at)) ? "active" : "expired";
}

function subjectPreview(value: string | undefined, previous = "") {
  if (value === undefined) return previous;
  const subject = TeacherProfile.shape.name.parse(value).trim();
  assert(subject.length <= 120, "invalid");
  return subject;
}

function logoPreview(value: School["logoUrl"]) {
  if (value === null) return;
  if (value.startsWith("https://")) {
    const url = new URL(value);
    assert(!url.username && !url.password, "invalid");
    return;
  }
  // The school form decodes a local raster before keeping this preview in memory.
  const data = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)?.[1];
  assert(data && data.length % 4 === 0, "invalid");
  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  assert((data.length / 4) * 3 - padding <= 2 * 1024 * 1024, "invalid");
}

/** Fixed, reproducible demo snapshot; all people and organizations are invented. */
export function createWorkspaceSeed(
  options: { subscription?: SchoolSubscriptionState } = {},
): WorkspaceState {
  const schools = School.array().parse([
    {
      id: 1,
      name: "Demo Learning School",
      country: "KG",
      logoUrl: null,
      locales: ["en", "ru", "ky"],
      status: "active",
      subscriptionExpiresAt:
        options.subscription === "none"
          ? null
          : options.subscription === "expired"
            ? "2026-11-30T23:59:59.000Z"
            : "2027-06-30T23:59:59.000Z",
    },
    {
      id: 2,
      name: "Other School",
      country: "KG",
      logoUrl: null,
      locales: ["en"],
      status: "active",
      subscriptionExpiresAt: null,
    },
  ]);
  const teachers = TeacherProfile.array().parse([
    {
      id: 1,
      name: "Demo Teacher A",
      email: "teacher-a@example.test",
      phone: null,
      schoolId: 1,
      status: "active",
    },
    {
      id: 2,
      name: "Demo Teacher B",
      email: "teacher-b@example.test",
      phone: null,
      schoolId: 1,
      status: "active",
    },
    { id: 3, name: "Demo Teacher C", email: null, phone: null, schoolId: 1, status: "active" },
    {
      id: 90,
      name: "Other School Teacher",
      email: null,
      phone: null,
      schoolId: 2,
      status: "active",
    },
  ]);
  const classes = ClassRoom.array().parse([
    {
      id: 1,
      name: "2 A",
      code: "DEMO2A",
      grade: "2",
      teacherId: 1,
      schoolId: 1,
      languageId: 1,
      kidCount: 8,
      status: "active",
    },
    {
      id: 2,
      name: "3 B",
      code: "DEMO3B",
      grade: "3",
      teacherId: 1,
      schoolId: 1,
      languageId: 2,
      kidCount: 7,
      status: "active",
    },
    {
      id: 3,
      name: "4 A",
      code: "DEMO4A",
      grade: "4",
      teacherId: 2,
      schoolId: 1,
      languageId: 3,
      kidCount: 6,
      status: "active",
    },
    {
      id: 90,
      name: "Other School Class",
      code: "OTHER90",
      grade: "2",
      teacherId: 90,
      schoolId: 2,
      languageId: 1,
      kidCount: 2,
      status: "active",
    },
  ]);
  const enrollments: WorkspaceState["enrollments"] = {};
  const studentDetails: WorkspaceState["studentDetails"] = {};
  for (const classroom of classes) {
    enrollments[classroom.id] = Array.from({ length: classroom.kidCount }, (_, index) => {
      const kidId = classroom.id * 100 + index + 1;
      studentDetails[kidId] = {
        birthYear: 2017 - Number(classroom.grade) + 2,
        parentLinked: index % 3 !== 0,
        pinReady: index % 4 !== 0,
        username: `demo-${kidId}`,
      };
      return StudentEnrollment.parse({
        kidId,
        kidName: `Demo Reader ${kidId}`,
        avatarUrl: null,
        joinedAt: "2026-11-01T09:00:00.000Z",
        status: "active",
      });
    });
  }
  const books = BookSummary.array().parse(mockBooks.map(demoSummary));
  const activities: WorkspaceActivity[] = [];
  for (let offset = 0; offset < 35; offset++) {
    const date = new Date(DEMO_NOW);
    date.setUTCDate(date.getUTCDate() - offset);
    for (const classroom of classes) {
      for (let index = 0; index < (offset % 3) + 2; index++) {
        const students = enrollments[classroom.id];
        const student = students[(offset + index) % students.length];
        const book = books[(offset + index + classroom.id) % books.length];
        activities.push({
          id: activities.length + 1,
          classId: classroom.id,
          kidId: student.kidId,
          bookId: book.id,
          at: date.toISOString(),
          category: (["nature", "adventure", "friendship"] as const)[(offset + index) % 3],
          booksRead: index % 2 === 0 ? 1 : 0,
          listenMinutes: 5 + index + (offset % 4),
          pagesRead: index % 2 === 0 ? book.pageCount : 2 + (offset % 2),
          quizScore: book.hasQuiz && index % 2 === 0 ? 60 + ((offset + index) % 5) * 10 : null,
          coinsEarned: index % 2 === 0 ? 5 : 0,
        });
      }
    }
  }
  const assignmentKids: WorkspaceState["assignmentKids"] = {};
  const assignments = classes.slice(0, 3).map((classroom, index) => {
    const id = index + 1;
    assignmentKids[id] = enrollments[classroom.id].map((student, position) =>
      AssignmentKidStatus.parse({
        kidId: student.kidId,
        kidName: student.kidName,
        status: position < 3 ? "completed" : position < 5 ? "in_progress" : "assigned",
        finishedAt: position < 3 ? "2026-12-06T12:00:00.000Z" : null,
        quizScore: position < 3 && books[index].hasQuiz ? 80 + position * 10 : null,
      }),
    );
    return Assignment.parse({
      id,
      title: books[index].title,
      book: books[index],
      classId: classroom.id,
      kidIds: null,
      quizRequired: books[index].hasQuiz,
      dueDate: "2026-12-14T12:00:00.000Z",
      assignedByName:
        teachers.find((teacher) => teacher.id === classroom.teacherId)?.name ?? "Demo Teacher",
      createdAt: "2026-12-01T09:00:00.000Z",
      status: "in_progress",
      progress: { completed: 3, total: classroom.kidCount },
    });
  });
  const joinRequests = ClassJoinRequest.array().parse(
    classes.slice(0, 2).map((classroom, index) => ({
      id: index + 1,
      kidId: 800 + index,
      kidName: `Demo New Reader ${index + 1}`,
      classId: classroom.id,
      className: classroom.name,
      status: "pending",
      createdAt: "2026-12-07T08:00:00.000Z",
    })),
  );
  const profiles: WorkspaceState["profiles"] = {};
  for (const actor of [DEMO_TEACHER, DEMO_SCHOOL])
    profiles[actor.userId] = AuthUser.parse({
      id: actor.userId,
      role: actor.role,
      name: actor.role === "teacher" ? "Demo Teacher A" : "Demo School Manager",
      email: actor.role === "teacher" ? "teacher-a@example.test" : "school@example.test",
      locale: "en",
      schoolId: actor.schoolId,
      avatarUrl: null,
    });
  return {
    schools,
    schoolContacts: {
      1: { email: "school@example.test", phone: "+996 000 000 000" },
      2: { email: "other-school@example.test", phone: null },
    },
    teacherSubjects: { 1: "Reading", 2: "Languages", 3: "Reading", 90: "Other subject" },
    classes,
    teachers,
    books,
    enrollments,
    studentDetails,
    assignments,
    assignmentKids,
    joinRequests,
    activities,
    profiles,
  };
}

function metrics(events: WorkspaceActivity[]) {
  const scores = events.flatMap((event) => (event.quizScore === null ? [] : [event.quizScore]));
  return {
    books_read: events.reduce((sum, event) => sum + event.booksRead, 0),
    listen_minutes: events.reduce((sum, event) => sum + event.listenMinutes, 0),
    pages_read: events.reduce((sum, event) => sum + event.pagesRead, 0),
    quizzes_taken: scores.length,
    avg_quiz_score: scores.length
      ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
      : 0,
    coins_earned: events.reduce((sum, event) => sum + event.coinsEarned, 0),
    active_kids: new Set(events.map((event) => event.kidId)).size,
  };
}

export function createWorkspaceStore(seed: WorkspaceState = createWorkspaceSeed()) {
  let state = clone(seed);
  const listeners = new Set<() => void>();
  const scopedClasses = (actor: WorkspaceActor) =>
    state.classes.filter(
      (row) =>
        row.schoolId === actor.schoolId &&
        (actor.role === "deputy" || row.teacherId === actor.teacherId),
    );
  const ownedClass = (actor: WorkspaceActor, id: number) => {
    Id.parse(id);
    const found = scopedClasses(actor).find((row) => row.id === id);
    assert(found);
    return found;
  };
  const classCode = (value: string, previousId?: number) => {
    const code = ClassRoom.shape.code.parse(value.trim().toUpperCase());
    assert(code.length > 0, "invalid");
    assert(
      !state.classes.some((row) => row.id !== previousId && row.code.toUpperCase() === code),
      "conflict",
    );
    return code;
  };
  const ownedAssignment = (actor: WorkspaceActor, id: number) => {
    const found = state.assignments.find((row) => row.id === Id.parse(id));
    assert(found, "missing");
    const allowed = new Set(
      scopedClasses(actor).flatMap((row) =>
        (state.enrollments[row.id] ?? []).map((student) => student.kidId),
      ),
    );
    assert(
      found.classId !== null
        ? scopedClasses(actor).some((row) => row.id === found.classId)
        : !!found.kidIds?.length && found.kidIds.every((id) => allowed.has(id)),
    );
    return found;
  };
  const changed = () => {
    state = { ...state };
    for (const listener of listeners) listener();
  };
  const filteredEvents = (actor: WorkspaceActor, input: ReportRequest, teacherId?: number) => {
    const request = ReportRequest.parse(input);
    assert(request.schoolId === undefined || request.schoolId === actor.schoolId);
    if (teacherId !== undefined)
      assert(
        state.teachers.some(
          (row) =>
            row.id === Id.parse(teacherId) &&
            row.schoolId === actor.schoolId &&
            (actor.role === "deputy" || row.id === actor.teacherId),
        ),
      );
    const allowed = new Set(
      scopedClasses(actor)
        .filter((row) => teacherId === undefined || row.teacherId === teacherId)
        .map((row) => row.id),
    );
    if (request.classId !== undefined) ownedClass(actor, request.classId);
    const to = request.period.to ?? DEMO_NOW;
    const fromDate = new Date(to);
    fromDate.setUTCHours(0, 0, 0, 0);
    if (request.period.preset === "week") fromDate.setUTCDate(fromDate.getUTCDate() - 6);
    if (request.period.preset === "month") fromDate.setUTCDate(1);
    assert(
      request.period.preset !== "custom" || (!!request.period.from && !!request.period.to),
      "invalid",
    );
    const from = request.period.from ?? fromDate.toISOString();
    assert(Date.parse(from) <= Date.parse(to), "invalid");
    const events = state.activities.filter(
      (row) =>
        allowed.has(row.classId) &&
        (!request.classId || row.classId === request.classId) &&
        (!request.bookId || row.bookId === request.bookId) &&
        (!request.levelCode ||
          state.books.find((book) => book.id === row.bookId)?.levelCode === request.levelCode) &&
        Date.parse(row.at) >= Date.parse(from) &&
        Date.parse(row.at) <= Date.parse(to),
    );
    return { request, events, from, to };
  };
  const store = {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    view(actor: WorkspaceActor): WorkspaceView {
      const classes = scopedClasses(actor);
      const classIds = new Set(classes.map((row) => row.id));
      const enrollments = Object.fromEntries(
        classes.map((row) => [row.id, state.enrollments[row.id] ?? []]),
      );
      const kidIds = new Set(
        Object.values(enrollments)
          .flat()
          .map((student) => student.kidId),
      );
      const assignments = state.assignments.filter((row) =>
        row.classId !== null
          ? classIds.has(row.classId)
          : !!row.kidIds?.length && row.kidIds.every((id) => kidIds.has(id)),
      );
      const profile = state.profiles[actor.userId];
      assert(profile && profile.schoolId === actor.schoolId && profile.role === actor.role);
      const school = state.schools.find((row) => row.id === actor.schoolId);
      assert(school);
      const teachers = state.teachers.filter(
        (row) =>
          row.schoolId === actor.schoolId &&
          (actor.role === "deputy" || row.id === actor.teacherId),
      );
      return clone({
        school,
        schoolContact: state.schoolContacts[school.id] ?? { email: null, phone: null },
        teacherSubjects: Object.fromEntries(
          teachers.map((row) => [row.id, state.teacherSubjects[row.id] ?? ""]),
        ),
        classes,
        teachers,
        books: state.books,
        enrollments,
        studentDetails: Object.fromEntries([...kidIds].map((id) => [id, state.studentDetails[id]])),
        assignments,
        assignmentKids: Object.fromEntries(
          assignments.map((row) => [row.id, state.assignmentKids[row.id] ?? []]),
        ),
        joinRequests: state.joinRequests.filter((row) => classIds.has(row.classId)),
        activities: state.activities.filter((row) => classIds.has(row.classId)),
        profile,
      });
    },
    getStudents(actor: WorkspaceActor, classId: number) {
      ownedClass(actor, classId);
      return StudentEnrollment.array().parse(state.enrollments[classId] ?? []);
    },
    createClass(actor: WorkspaceActor, input: unknown, preview: ClassPreviewOptions = {}) {
      assert(actor.role === "deputy");
      const request = CreateClassRequest.parse(input);
      assert(request.schoolId === actor.schoolId);
      if (request.teacherId !== null)
        assert(
          state.teachers.some(
            (row) =>
              row.id === request.teacherId &&
              row.schoolId === actor.schoolId &&
              row.status === "active",
          ),
        );
      const id = nextId(state.classes);
      const row = ClassRoom.parse({
        ...request,
        id,
        code: classCode(preview.code ?? `DEMO${id}`),
        kidCount: 0,
        status: "active",
      });
      state.classes = [...state.classes, row];
      state.enrollments = { ...state.enrollments, [id]: [] };
      changed();
      return clone(row);
    },
    updateClass(
      actor: WorkspaceActor,
      id: number,
      input: unknown,
      preview: ClassPreviewOptions = {},
    ) {
      const previous = ownedClass(actor, id);
      const patch = CreateClassRequest.partial().parse(input);
      if (actor.role === "teacher")
        assert(
          patch.schoolId === undefined &&
            patch.teacherId === undefined &&
            preview.code === undefined,
        );
      assert(patch.schoolId === undefined || patch.schoolId === actor.schoolId);
      if (patch.teacherId !== undefined && patch.teacherId !== null)
        assert(
          state.teachers.some(
            (row) =>
              row.id === patch.teacherId &&
              row.schoolId === actor.schoolId &&
              row.status === "active",
          ),
        );
      const row = ClassRoom.parse({
        ...previous,
        ...patch,
        code: preview.code === undefined ? previous.code : classCode(preview.code, id),
        kidCount: (state.enrollments[id] ?? []).length,
      });
      state.classes = state.classes.map((item) => (item.id === id ? row : item));
      changed();
      return clone(row);
    },
    deleteClass(actor: WorkspaceActor, id: number) {
      assert(actor.role === "deputy");
      const row = ownedClass(actor, id);
      assert(
        row.kidCount === 0 && !state.assignments.some((item) => item.classId === id),
        "conflict",
      );
      state.classes = state.classes.filter((item) => item.id !== id);
      changed();
    },
    createTeacher(actor: WorkspaceActor, input: unknown, preview: TeacherPreviewOptions = {}) {
      assert(actor.role === "deputy");
      const request = teacherDraft.parse(input);
      assert(request.schoolId === actor.schoolId);
      assert(request.name.trim().length > 0, "invalid");
      assert(
        !request.email ||
          !state.teachers.some(
            (row) =>
              row.schoolId === actor.schoolId &&
              row.email?.toLowerCase() === request.email?.toLowerCase(),
          ),
        "conflict",
      );
      const row = TeacherProfile.parse({
        ...request,
        id: nextId(state.teachers),
        status: "active",
      });
      const subject = subjectPreview(preview.subject);
      state.teachers = [...state.teachers, row];
      state.teacherSubjects = { ...state.teacherSubjects, [row.id]: subject };
      changed();
      return clone(row);
    },
    updateTeacher(
      actor: WorkspaceActor,
      id: number,
      input: unknown,
      preview: TeacherPreviewOptions = {},
    ) {
      assert(actor.role === "deputy");
      const previous = state.teachers.find(
        (row) => row.id === Id.parse(id) && row.schoolId === actor.schoolId,
      );
      assert(previous);
      const patch = teacherDraft.partial().parse(input);
      assert(patch.schoolId === undefined || patch.schoolId === actor.schoolId);
      assert(patch.name === undefined || patch.name.trim().length > 0, "invalid");
      assert(
        !patch.email ||
          !state.teachers.some(
            (row) =>
              row.id !== id &&
              row.schoolId === actor.schoolId &&
              row.email?.toLowerCase() === patch.email?.toLowerCase(),
          ),
        "conflict",
      );
      const row = TeacherProfile.parse({ ...previous, ...patch });
      const subject = subjectPreview(preview.subject, state.teacherSubjects[id]);
      state.teachers = state.teachers.map((item) => (item.id === id ? row : item));
      state.teacherSubjects = { ...state.teacherSubjects, [id]: subject };
      // Only the seeded teacher has a demo sign-in profile; newly added teachers do not.
      const account =
        id === DEMO_TEACHER.teacherId ? state.profiles[DEMO_TEACHER.userId] : undefined;
      if (account?.role === "teacher" && account.schoolId === actor.schoolId)
        state.profiles = {
          ...state.profiles,
          [account.id]: AuthUser.parse({ ...account, name: row.name, email: row.email }),
        };
      changed();
      return clone(row);
    },
    updateSchool(actor: WorkspaceActor, input: unknown) {
      assert(actor.role === "deputy");
      const previous = state.schools.find((row) => row.id === actor.schoolId);
      assert(previous);
      const patch = schoolDraft.parse(input);
      const contactPatch = schoolContactDraft.parse(input);
      assert(patch.name === undefined || patch.name.trim().length > 0, "invalid");
      const row = School.parse({ ...previous, ...patch });
      logoPreview(row.logoUrl);
      const contact = TeacherProfile.pick({ email: true, phone: true }).parse({
        ...state.schoolContacts[actor.schoolId],
        ...contactPatch,
      });
      assert(contact.phone === null || contact.phone.length <= 40, "invalid");
      state.schools = state.schools.map((school) => (school.id === actor.schoolId ? row : school));
      state.schoolContacts = { ...state.schoolContacts, [actor.schoolId]: contact };
      changed();
      return clone(row);
    },
    importStudents(actor: WorkspaceActor, input: unknown) {
      const request = ImportStudentsRequest.parse(input);
      const classroom = ownedClass(actor, request.classId);
      const requestedUsernames = request.students.flatMap((row) =>
        row.username ? [row.username.toLowerCase()] : [],
      );
      assert(
        new Set(requestedUsernames).size === requestedUsernames.length &&
          !Object.values(state.studentDetails).some((row) =>
            requestedUsernames.includes(row.username.toLowerCase()),
          ),
        "conflict",
      );
      assert(
        request.students.every((row) => row.name.trim().length > 0),
        "invalid",
      );
      let kidId = Math.max(
        10000,
        ...Object.values(state.enrollments)
          .flat()
          .map((row) => row.kidId),
      );
      const added = request.students.map((row) => {
        kidId += 1;
        state.studentDetails[kidId] = {
          birthYear: row.birthYear,
          username: row.username ?? `demo-${kidId}`,
          parentLinked: false,
          pinReady: false,
        };
        return StudentEnrollment.parse({
          kidId,
          kidName: row.name,
          avatarUrl: null,
          status: "active",
          joinedAt: DEMO_NOW,
        });
      });
      state.enrollments = {
        ...state.enrollments,
        [classroom.id]: [...(state.enrollments[classroom.id] ?? []), ...added],
      };
      state.classes = state.classes.map((row) =>
        row.id === classroom.id ? { ...row, kidCount: state.enrollments[row.id].length } : row,
      );
      changed();
      return clone(added);
    },
    decideJoinRequest(actor: WorkspaceActor, id: number, decision: "approved" | "rejected") {
      const request = state.joinRequests.find((row) => row.id === Id.parse(id));
      assert(request, "missing");
      ownedClass(actor, request.classId);
      assert(request.status === "pending", "conflict");
      if (decision === "approved") {
        const students = state.enrollments[request.classId] ?? [];
        assert(!students.some((row) => row.kidId === request.kidId), "conflict");
        state.enrollments = {
          ...state.enrollments,
          [request.classId]: [
            ...students,
            StudentEnrollment.parse({
              kidId: request.kidId,
              kidName: request.kidName,
              avatarUrl: null,
              joinedAt: DEMO_NOW,
              status: "active",
            }),
          ],
        };
        state.studentDetails = {
          ...state.studentDetails,
          [request.kidId]: {
            birthYear: 2017,
            username: `demo-${request.kidId}`,
            parentLinked: true,
            pinReady: true,
          },
        };
        state.classes = state.classes.map((row) =>
          row.id === request.classId ? { ...row, kidCount: students.length + 1 } : row,
        );
      }
      state.joinRequests = state.joinRequests.map((row) =>
        row.id === id ? { ...row, status: decision } : row,
      );
      changed();
    },
    passwordCardStudents(actor: WorkspaceActor, input: unknown) {
      const request = PasswordCardsRequest.parse(input);
      const students = store.getStudents(actor, request.classId);
      assert(
        request.kidIds === undefined ||
          (request.kidIds.length > 0 &&
            request.kidIds.every((id) => students.some((row) => row.kidId === id))),
        "invalid",
      );
      return students.filter((row) => !request.kidIds || request.kidIds.includes(row.kidId));
    },
    createAssignment(actor: WorkspaceActor, input: unknown) {
      const request = CreateAssignmentRequest.parse(input);
      assert(request.title.trim().length > 0, "invalid");
      const book = state.books.find(
        (row) => row.id === request.bookId && row.status === "published",
      );
      assert(book, "missing");
      assert(!request.quizRequired || book.hasQuiz, "invalid");
      if (request.classId) ownedClass(actor, request.classId);
      const allowed = request.classId
        ? store.getStudents(actor, request.classId)
        : scopedClasses(actor).flatMap((row) => store.getStudents(actor, row.id));
      assert(request.classId || !!request.kidIds?.length, "invalid");
      assert(
        !request.kidIds ||
          (request.kidIds.length > 0 &&
            new Set(request.kidIds).size === request.kidIds.length &&
            request.kidIds.every((id) => allowed.some((row) => row.kidId === id))),
        "invalid",
      );
      const targets = allowed.filter(
        (row) => !request.kidIds || request.kidIds.includes(row.kidId),
      );
      assert(targets.length > 0, "invalid");
      const id = nextId(state.assignments);
      const row = Assignment.parse({
        id,
        title: request.title,
        book,
        classId: request.classId ?? null,
        kidIds: request.kidIds ?? null,
        quizRequired: request.quizRequired,
        dueDate: request.dueDate ?? null,
        assignedByName: state.profiles[actor.userId]?.name ?? "Demo Teacher",
        createdAt: DEMO_NOW,
        status: "assigned",
        progress: { completed: 0, total: targets.length },
      });
      state.assignments = [...state.assignments, row];
      state.assignmentKids = {
        ...state.assignmentKids,
        [id]: targets.map((student) =>
          AssignmentKidStatus.parse({
            kidId: student.kidId,
            kidName: student.kidName,
            status: "assigned",
            finishedAt: null,
            quizScore: null,
          }),
        ),
      };
      changed();
      return clone(row);
    },
    updateAssignment(actor: WorkspaceActor, id: number, input: unknown) {
      const previous = ownedAssignment(actor, id);
      const patch = CreateAssignmentRequest.partial().parse(input);
      // Retargeting or changing a book would erase completion history: create a new assignment instead.
      assert(patch.bookId === undefined || patch.bookId === previous.book.id, "conflict");
      assert(patch.classId === undefined || patch.classId === previous.classId, "conflict");
      assert(
        patch.kidIds === undefined ||
          JSON.stringify(patch.kidIds) === JSON.stringify(previous.kidIds),
        "conflict",
      );
      assert(patch.title === undefined || patch.title.trim().length > 0, "invalid");
      assert(!patch.quizRequired || previous.book.hasQuiz, "invalid");
      const row = Assignment.parse({ ...previous, ...patch });
      state.assignments = state.assignments.map((item) => (item.id === id ? row : item));
      changed();
      return clone(row);
    },
    deleteAssignment(actor: WorkspaceActor, id: number) {
      ownedAssignment(actor, id);
      state.assignments = state.assignments.filter((row) => row.id !== id);
      state.assignmentKids = { ...state.assignmentKids };
      delete state.assignmentKids[id];
      changed();
    },
    updateProfile(actor: WorkspaceActor, input: unknown) {
      const request = profileDraft.parse(input);
      assert(request.name.trim().length > 0, "invalid");
      const previous = state.profiles[actor.userId];
      assert(previous && previous.role === actor.role && previous.schoolId === actor.schoolId);
      const row = AuthUser.parse({ ...previous, ...request });
      state.profiles = { ...state.profiles, [actor.userId]: row };
      if (actor.role === "teacher")
        state.teachers = state.teachers.map((teacher) =>
          teacher.id === actor.teacherId
            ? { ...teacher, name: row.name, email: row.email }
            : teacher,
        );
      changed();
      return clone(row);
    },
    report(
      actor: WorkspaceActor,
      input: ReportRequest,
      dimension: ReportDimension = "day",
      teacherId?: number,
    ) {
      const { request, events, from, to } = filteredEvents(actor, input, teacherId);
      const groups = new Map<string, { label: string; events: WorkspaceActivity[] }>();
      for (const event of events) {
        const classroom = state.classes.find((row) => row.id === event.classId);
        let label = day(event.at);
        if (dimension === "weekday") label = String(new Date(event.at).getUTCDay());
        if (dimension === "category") label = event.category;
        if (dimension === "class") label = classroom?.name ?? "";
        if (dimension === "teacher")
          label =
            state.teachers.find((teacher) => teacher.id === classroom?.teacherId)?.name ?? "—";
        if (dimension === "day" && request.groupBy === "month") label = label.slice(0, 7);
        if (dimension === "day" && request.groupBy === "week") {
          const date = new Date(event.at);
          date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
          label = day(date.toISOString());
        }
        const key =
          dimension === "class"
            ? `class:${event.classId}`
            : dimension === "teacher"
              ? `teacher:${classroom?.teacherId ?? "unassigned"}`
              : label;
        const group = groups.get(key);
        if (group) group.events.push(event);
        else groups.set(key, { label, events: [event] });
      }
      const pickMetrics = (rows: WorkspaceActivity[]) => {
        const values = metrics(rows);
        return Object.fromEntries(request.metrics.map((metric) => [metric, values[metric]]));
      };
      return ReportResult.parse({
        title: "Demo reading report",
        period: { from, to },
        rows: [...groups.entries()]
          .sort(
            ([aKey, a], [bKey, b]) =>
              a.label.localeCompare(b.label) ||
              aKey.localeCompare(bKey, undefined, { numeric: true }),
          )
          .map(([, group]) => ({ label: group.label, values: pickMetrics(group.events) })),
        totals: pickMetrics(events),
      });
    },
    teacherStats(actor: WorkspaceActor) {
      const view = store.view(actor);
      const events = view.activities;
      const values = metrics(events);
      const groups = new Map<string, WorkspaceActivity[]>();
      for (const event of events)
        groups.set(day(event.at), [...(groups.get(day(event.at)) ?? []), event]);
      return TeacherDashboardStats.parse({
        totals: {
          booksRead: values.books_read,
          listenMinutes: values.listen_minutes,
          pagesRead: values.pages_read,
          quizzesTaken: values.quizzes_taken,
          activeKids: values.active_kids,
        },
        recentReaders: [...events]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 5)
          .map((event) => ({
            kidId: event.kidId,
            kidName:
              Object.values(view.enrollments)
                .flat()
                .find((row) => row.kidId === event.kidId)?.kidName ?? "Demo Reader",
            bookTitle: view.books.find((book) => book.id === event.bookId)?.title ?? "",
            lastPage: event.pagesRead,
            at: event.at,
          })),
        daily: [...groups.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, rows]) => {
            const value = metrics(rows);
            return {
              date,
              kidsActive: value.active_kids,
              booksRead: value.books_read,
              listenMinutes: value.listen_minutes,
              pagesRead: value.pages_read,
              quizzesTaken: value.quizzes_taken,
            };
          }),
      });
    },
    schoolStats(actor: WorkspaceActor) {
      const view = store.view(actor);
      const values = metrics(view.activities);
      return SchoolStats.parse({
        schoolId: actor.schoolId,
        totalKids: new Set(
          Object.values(view.enrollments)
            .flat()
            .map((row) => row.kidId),
        ).size,
        totalTeachers: view.teachers.length,
        booksRead: values.books_read,
        listenMinutes: values.listen_minutes,
        pagesRead: values.pages_read,
        quizzesTaken: values.quizzes_taken,
        classes: view.classes.map((row) => {
          const events = view.activities.filter((event) => event.classId === row.id);
          const value = metrics(events);
          return {
            classId: row.id,
            className: row.name,
            kidCount: row.kidCount,
            booksRead: value.books_read,
            listenMinutes: value.listen_minutes,
            pagesRead: value.pages_read,
            quizzesTaken: value.quizzes_taken,
            avgQuizScore: value.quizzes_taken ? value.avg_quiz_score : null,
          };
        }),
      });
    },
    leaderboard(
      actor: WorkspaceActor,
      scope: "class" | "school",
      period: "week" | "month",
      classId?: number,
    ) {
      if (scope === "class") assert(classId !== undefined, "invalid");
      const { events } = filteredEvents(
        actor,
        ReportRequest.parse({ period: { preset: period }, metrics: ["books_read"], classId }),
      );
      const view = store.view(actor);
      const students = Object.values(view.enrollments).flat();
      const scores = new Map<number, number>();
      for (const event of events)
        scores.set(
          event.kidId,
          (scores.get(event.kidId) ?? 0) + event.booksRead * 10 + (event.quizScore ?? 0),
        );
      return Leaderboard.parse({
        scope,
        period,
        entries: [...scores.entries()]
          .sort((a, b) => b[1] - a[1] || a[0] - b[0])
          .map(([kidId, points]) => ({
            kidId,
            kidName: students.find((row) => row.kidId === kidId)?.kidName ?? "Demo Reader",
            avatarUrl: null,
            points,
            isMe: false,
          })),
      });
    },
  };
  return store;
}
export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>;

/** Escape untrusted cell content, including spreadsheet formulas. */
export function reportCsv(result: ReportResult): string {
  const parsed = ReportResult.parse(result);
  const keys = [
    ...new Set(
      parsed.rows.flatMap((row) => Object.keys(row.values)).concat(Object.keys(parsed.totals)),
    ),
  ];
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^\s*[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [
    ["label", ...keys],
    ...parsed.rows.map((row) => [row.label, ...keys.map((key) => row.values[key] ?? 0)]),
    ["total", ...keys.map((key) => parsed.totals[key] ?? 0)],
  ];
  return `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
}
