import {
  type Assignment,
  type BookSummary,
  CreateAssignmentRequest,
  ImportStudentsRequest,
} from "@linooks/contracts";

/** A class detail URL identifies the class being viewed or edited. */
export function teacherClassSelection(
  section: string,
  recordId: number | undefined,
  queryClassId: number | undefined,
  fallbackClassId: number,
) {
  return (section === "classes" ? recordId : undefined) ?? queryClassId ?? fallbackClassId;
}

/** Preview parsing never creates identities or credentials. */
export function parseTeacherImport(text: string, classId: number) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.some((line) => line.split(",").length > 3)) return null;
  const students = lines.map((line) => {
    const [name = "", year = "", username = ""] = line.split(",").map((value) => value.trim());
    return {
      name,
      birthYear: /^\d{4}$/.test(year) ? Number(year) : Number.NaN,
      ...(username ? { username } : {}),
    };
  });
  const result = ImportStudentsRequest.safeParse({ classId, students });
  if (!result.success) return null;
  const names = result.data.students.map((student) => student.name.toLocaleLowerCase());
  const usernames = result.data.students.flatMap((student) =>
    student.username ? [student.username.toLocaleLowerCase()] : [],
  );
  if (new Set(names).size !== names.length || new Set(usernames).size !== usernames.length)
    return null;
  return result.data;
}

export function prepareTeacherAssignment(input: unknown, eligibleKidIds: number[]) {
  const result = CreateAssignmentRequest.safeParse(input);
  if (!result.success) return null;
  const value = result.data;
  if (!value.title.trim()) return null;
  if (
    value.kidIds &&
    (!value.kidIds.length ||
      new Set(value.kidIds).size !== value.kidIds.length ||
      value.kidIds.some((id) => !eligibleKidIds.includes(id)))
  )
    return null;
  if (!value.classId && !value.kidIds?.length) return null;
  return value;
}

export function teacherBookMatches(book: BookSummary, query: string, language = "", level = "") {
  const terms =
    `${book.title} ${book.languageCode} ${book.levelCode} ${book.ageRating}`.toLocaleLowerCase();
  return (
    (!language || book.languageCode === language) &&
    (!level || book.levelCode === level) &&
    query
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .every((term) => terms.includes(term))
  );
}

/** The preview clock is passed in so status never changes with a test runner's clock. */
export function teacherAssignmentStatus(assignment: Assignment, now: string) {
  if (
    assignment.status === "completed" ||
    (assignment.progress.total > 0 && assignment.progress.completed >= assignment.progress.total)
  )
    return "completed";
  if (assignment.dueDate && Date.parse(assignment.dueDate) < Date.parse(now)) return "overdue";
  return assignment.status;
}

function classroomDay(at: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bishkek",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(at));
  const part = (type: string) => parts.find((value) => value.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function teacherActivityBucket(
  at: string,
  anchor: string,
): "today" | "earlierThisWeek" | "earlier" {
  const date = classroomDay(at);
  const today = classroomDay(anchor);
  if (date === today) return "today";
  const weekStart = new Date(`${today}T00:00:00Z`);
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
  return date >= weekStart.toISOString().slice(0, 10) && date < today
    ? "earlierThisWeek"
    : "earlier";
}

export function teacherDailySummary(
  events: { at: string; kidId: number; booksRead: number; listenMinutes: number }[],
  anchor: string,
) {
  const today = events.filter((event) => classroomDay(event.at) === classroomDay(anchor));
  return {
    students: new Set(today.map((event) => event.kidId)).size,
    books: today.reduce((total, event) => total + event.booksRead, 0),
    minutes: today.reduce((total, event) => total + event.listenMinutes, 0),
  };
}
