import {
  type BookSummary,
  CreateAssignmentRequest,
  ImportStudentsRequest,
} from "@linooks/contracts";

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
