"use client";
import { localeNames } from "@/i18n/config";
import { formatDate } from "@/lib/format-date";
import {
  parseTeacherImport,
  prepareTeacherAssignment,
  teacherActivityBucket,
  teacherAssignmentStatus,
  teacherBookMatches,
  teacherClassSelection,
  teacherDailySummary,
} from "@/lib/teacher-tools";
import { DEMO_NOW } from "@/lib/workspace-store";
import {
  type Assignment,
  type BookSummary,
  ChangePasswordRequest,
  type ClassRoom,
} from "@linooks/contracts";
import { Badge, Button, Card, Input, Modal, Progress, Select } from "@linooks/ui/components";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { useWorkspace } from "./provider";
import { WorkspaceReports } from "./reports";
import {
  TeacherHeading,
  TeacherTable,
  TeacherTabs,
  teacherHref,
  useTeacherText,
} from "./teacher-shared";

export type TeacherSection =
  | "overview"
  | "classes"
  | "students"
  | "reading"
  | "assignments"
  | "quizzes"
  | "library"
  | "reports"
  | "profile";
export function TeacherWorkspace({
  section = "overview",
  recordId,
  initialClassId,
  initialBookId,
  initialQuery = "",
  settings = false,
}: {
  section?: TeacherSection;
  recordId?: number;
  initialClassId?: number;
  initialBookId?: number;
  initialQuery?: string;
  settings?: boolean;
}) {
  const { store, actor, state } = useWorkspace("teacher");
  const { locale, text } = useTeacherText();
  const defaultClassId = state.classes[0]?.id ?? 0;
  const showClassSidebar = section !== "overview" && section !== "reports";
  const [classId, setClassId] = useState(
    teacherClassSelection(section, recordId, initialClassId, defaultClassId),
  );
  const classroom = state.classes.find((c) => c.id === classId);
  const students = state.enrollments[classId] ?? [];
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [importMode, setImportMode] = useState<"single" | "bulk" | null>(null);
  const [importText, setImportText] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof parseTeacherImport>>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [group, setGroup] = useState("");
  const [groups, setGroups] = useState<Record<number, string>>({});
  const [cards, setCards] = useState(false);
  const [loginInfo, setLoginInfo] = useState(false);
  const [studentDetail, setStudentDetail] = useState<number | null>(null);
  const [bookPreview, setBookPreview] = useState<BookSummary | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState("");
  const [level, setLevel] = useState("");
  const [assignmentDraft, setAssignmentDraft] = useState<Assignment | "new" | null>(
    initialBookId ? "new" : null,
  );
  const [draftBookId, setDraftBookId] = useState(initialBookId ?? state.books[0]?.id ?? 0);
  const [target, setTarget] = useState("class");
  const [targetKids, setTargetKids] = useState<number[]>([]);
  const [period, setPeriod] = useState("week");
  const [quizBook, setQuizBook] = useState(0);
  const [assignmentStatus, setAssignmentStatus] = useState("all");
  const [codeNotice, setCodeNotice] = useState("");
  const [draftClassId, setDraftClassId] = useState(initialClassId ?? defaultClassId);
  const [draftTitle, setDraftTitle] = useState(
    state.books.find((book) => book.id === initialBookId)?.title ?? state.books[0]?.title ?? "",
  );
  const [draftQuiz, setDraftQuiz] = useState(false);
  const draftStudents = state.enrollments[draftClassId] ?? [];
  const daily = teacherDailySummary(
    state.activities.filter((event) => event.classId === classId),
    DEMO_NOW,
  );
  async function copyClassCode() {
    if (!classroom) return;
    try {
      await navigator.clipboard.writeText(classroom.code);
      setCodeNotice(text("codeCopied"));
    } catch {
      setCodeNotice(text("codeCopyFailed"));
    }
  }
  useEffect(() => {
    setClassId(teacherClassSelection(section, recordId, initialClassId, defaultClassId));
    setNotice("");
    setError("");

    setSelected([]);
    setTargetKids([]);
    setGroup("");
    setCodeNotice("");
  }, [initialClassId, recordId, section, defaultClassId]);
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  const href = (path: string) => teacherHref(path, locale);
  const events = state.activities
    .filter((e) => e.classId === classId)
    .sort((a, b) => b.at.localeCompare(a.at));
  const classAssignments = state.assignments
    .filter(
      (a) => a.classId === classId || a.kidIds?.some((id) => students.some((s) => s.kidId === id)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
  const groupOf = (id: number) => groups[id] ?? (id % 2 ? "a" : "b");
  const visibleStudents = students.filter(
    (s) =>
      s.kidName.toLocaleLowerCase().includes(studentQuery.trim().toLocaleLowerCase()) &&
      (!group || groupOf(s.kidId) === group),
  );
  const notify = (key: "saved" | "imported" | "assignmentSaved" | "profileSaved") => {
    setNotice(text(key));
    setError("");
  };
  const fail = () => {
    setError(text("invalid"));
    setNotice("");
  };
  function openAssignment(bookId?: number) {
    const chosen = state.books.find((book) => book.id === bookId) ?? state.books[0];
    setDraftBookId(chosen?.id ?? 0);
    setDraftTitle(chosen?.title ?? "");
    setDraftClassId(classId);
    setDraftQuiz(false);
    setAssignmentDraft("new");
    setTarget("class");
    setTargetKids([...selected]);
    setError("");
  }
  function submitImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input =
      importMode === "single"
        ? `${String(data.get("name") ?? "")}, ${String(data.get("year") ?? "")}, ${String(data.get("username") ?? "")}`
        : importText;
    const parsed = parseTeacherImport(input, classId);
    if (!parsed) {
      setPreview(null);
      fail();
      return;
    }
    setPreview(parsed);
    setError("");
  }
  function confirmImport() {
    if (!preview) return;
    try {
      store.importStudents(actor, preview);
      setImportMode(null);
      setPreview(null);
      setImportText("");
      notify("imported");
    } catch {
      fail();
    }
  }
  function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const due = String(data.get("due") ?? "");
      const payload = {
        title: String(data.get("title") ?? "").trim(),
        bookId: draftBookId,
        ...(target === "class" ? { classId: draftClassId } : { kidIds: targetKids }),
        quizRequired: data.get("quiz") === "on",
        dueDate: due ? new Date(due).toISOString() : null,
      };
      const parsed = prepareTeacherAssignment(
        payload,
        draftStudents.map((s) => s.kidId),
      );
      if (!parsed) {
        fail();
        return;
      }
      if (assignmentDraft && assignmentDraft !== "new")
        store.updateAssignment(actor, assignmentDraft.id, parsed);
      else store.createAssignment(actor, parsed);
      setAssignmentDraft(null);
      notify("assignmentSaved");
    } catch {
      fail();
    }
  }
  const date = (at: string | null) => (at ? formatDate(at, locale) : text("noDueDate"));
  const bookCards = (limit?: number) =>
    state.books
      .filter((b) => teacherBookMatches(b, query, language, level))
      .slice(0, limit)
      .map((book) => (
        <Card key={book.id} className="flex h-full flex-col p-4">
          <button
            type="button"
            onClick={() => setBookPreview(book)}
            aria-label={`${text("bookDetails")}: ${book.title}`}
            className="group text-left"
          >
            <img
              src={book.coverUrl}
              alt=""
              width={180}
              height={240}
              className="aspect-[3/4] w-full rounded-xl object-cover"
            />
            <p className="mt-3 line-clamp-2 font-bold text-[#123059]">{book.title}</p>
          </button>
          <p className="mt-2 text-xs text-[var(--lk-muted)]">
            {localeNames[book.languageCode]} · {book.levelCode} ·{" "}
            {text("minutesValue", { count: book.readMinutes })}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-4 w-full"
            onClick={() => openAssignment(book.id)}
          >
            {text("assignBook")}
          </Button>
        </Card>
      ));
  const assignmentRows = (rows: Assignment[]) =>
    rows.map((a) => [
      <Link
        key={a.id}
        className="text-[#14578b] underline"
        href={href(`/dashboard/assignments/${a.id}?class=${classId}`)}
      >
        {a.title}
      </Link>,
      date(a.dueDate),
      <Progress
        key="progress"
        value={a.progress.completed}
        max={Math.max(1, a.progress.total)}
        label={text("completeCount", { done: a.progress.completed, total: a.progress.total })}
      />,
      <Badge
        key="status"
        tone={
          teacherAssignmentStatus(a, DEMO_NOW) === "completed"
            ? "success"
            : teacherAssignmentStatus(a, DEMO_NOW) === "overdue"
              ? "danger"
              : "info"
        }
      >
        {text(teacherAssignmentStatus(a, DEMO_NOW))}
      </Badge>,
      <Button
        key="edit"
        size="sm"
        variant="ghost"
        onClick={() => {
          setAssignmentDraft(a);
          setDraftBookId(a.book.id);
          setDraftTitle(a.title);
          setDraftQuiz(a.quizRequired);
          setDraftClassId(
            a.classId ??
              state.classes.find((item) =>
                a.kidIds?.some((id) =>
                  (state.enrollments[item.id] ?? []).some((student) => student.kidId === id),
                ),
              )?.id ??
              classId,
          );
          setTarget(a.kidIds ? "kids" : "class");
          setTargetKids(a.kidIds ?? []);
          setError("");
        }}
      >
        {text("edit")}
      </Button>,
    ]);
  function roster() {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-3">
          <Input
            label={text("searchStudents")}
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            type="search"
          />
          <Select label={text("group")} value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{text("allGroups")}</option>
            <option value="a">{text("groupA")}</option>
            <option value="b">{text("groupB")}</option>
          </Select>
          <div className="ml-auto flex items-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setImportMode("single");
                setPreview(null);
                setError("");
              }}
            >
              {text("addStudents")}
            </Button>
            <Button
              onClick={() => {
                setImportMode("bulk");
                setPreview(null);
                setError("");
              }}
            >
              {text("importStudents")}
            </Button>
          </div>
        </div>
        <p className="text-xs text-[var(--lk-muted)]">{text("privateNote")}</p>
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#eff6fc] p-3">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={
                visibleStudents.length > 0 &&
                visibleStudents.every((s) => selected.includes(s.kidId))
              }
              onChange={(e) =>
                setSelected(e.target.checked ? visibleStudents.map((s) => s.kidId) : [])
              }
            />
            {text("selectAll")}
          </label>
          <span className="text-xs">{text("selectedCount", { count: selected.length })}</span>
          <Button
            size="sm"
            variant="outline"
            disabled={!selected.length}
            onClick={() => {
              try {
                store.passwordCardStudents(actor, { classId, kidIds: selected });
                setCards(true);
              } catch {
                fail();
              }
            }}
          >
            {text("loginCards")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!selected.length}
            onClick={() => {
              openAssignment();
              setTarget("kids");
              setTargetKids(selected);
            }}
          >
            {text("createAssignment")}
          </Button>
          {selected.length > 0 && (
            <Select
              label={text("group")}
              value=""
              onChange={(e) => {
                const value = e.target.value;
                if (value) {
                  setGroups((previous) => ({
                    ...previous,
                    ...Object.fromEntries(selected.map((id) => [id, value])),
                  }));
                  notify("saved");
                }
              }}
            >
              <option value="">{text("group")}</option>
              <option value="a">{text("groupA")}</option>
              <option value="b">{text("groupB")}</option>
            </Select>
          )}
        </div>
        <TeacherTable
          caption={text("students")}
          columns={[
            text("name"),
            text("group"),
            text("status"),
            text("parent"),
            text("pin"),
            text("details"),
          ]}
          rows={visibleStudents.map((s) => [
            <label key={s.kidId} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                aria-label={text("selectStudent", { name: s.kidName })}
                checked={selected.includes(s.kidId)}
                onChange={(e) =>
                  setSelected((previous) =>
                    e.target.checked
                      ? [...previous, s.kidId]
                      : previous.filter((id) => id !== s.kidId),
                  )
                }
              />
              {s.kidName}
            </label>,
            text(groupOf(s.kidId) === "a" ? "groupA" : "groupB"),
            text(s.status === "active" ? "active" : "inactive"),
            text(state.studentDetails[s.kidId]?.parentLinked ? "linked" : "notLinked"),
            <Badge key="pin" tone={state.studentDetails[s.kidId]?.pinReady ? "success" : "neutral"}>
              {text(state.studentDetails[s.kidId]?.pinReady ? "pinSet" : "pinNotSet")}
            </Badge>,
            <Button
              key="detail"
              size="sm"
              variant="ghost"
              onClick={() => setStudentDetail(s.kidId)}
            >
              {text("details")}
            </Button>,
          ])}
        />
        <p className="text-xs text-[var(--lk-muted)]">{text("groupsNote")}</p>
        <ClassCommunity
          key={classId}
          classId={classId}
          onSaved={() => notify("saved")}
          onError={fail}
        />
      </div>
    );
  }
  function dailyReading() {
    const anchor = Date.parse(events[0]?.at ?? "2026-12-07T12:00:00Z");
    const filtered = events.filter(
      (e) => Date.parse(e.at) >= anchor - (period === "week" ? 6 : 29) * 86400000,
    );
    return (
      <div className="space-y-5">
        <div className="flex justify-between gap-4">
          <Select label={text("period")} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="week">{text("lastWeek")}</option>
            <option value="month">{text("lastMonth")}</option>
          </Select>
          <Button asChild variant="outline">
            <Link href={href(`/dashboard/reports?class=${classId}`)}>{text("reportLink")}</Link>
          </Button>
        </div>
        <TeacherTable
          caption={text("reading")}
          columns={[
            text("name"),
            text("currentBook"),
            text("progress"),
            text("minutes"),
            text("lastActivity"),
            text("details"),
          ]}
          rows={students.map((student) => {
            const rows = filtered.filter((e) => e.kidId === student.kidId);
            const latest = rows[0];
            const book = state.books.find((b) => b.id === latest?.bookId);
            const pages =
              latest && book
                ? latest.booksRead > 0
                  ? book.pageCount
                  : Math.min(latest.pagesRead, book.pageCount)
                : 0;
            return [
              student.kidName,
              book?.title ?? "—",
              <Progress
                key="p"
                value={pages}
                max={book?.pageCount ?? 1}
                label={
                  book
                    ? text("readingPage", { page: pages, total: book.pageCount })
                    : text("noActivity")
                }
              />,
              rows.reduce((sum, e) => sum + e.listenMinutes, 0),
              latest ? date(latest.at) : "—",
              <Button
                key="d"
                size="sm"
                variant="ghost"
                onClick={() => setStudentDetail(student.kidId)}
              >
                {text("details")}
              </Button>,
            ];
          })}
        />
      </div>
    );
  }
  function classSettings() {
    return (
      <TeacherClassSettings
        key={classId}
        classroom={classroom}
        onSaved={() => notify("saved")}
        onError={fail}
      />
    );
  }
  let content: ReactNode;
  if (section === "reports")
    content = (
      <WorkspaceReports {...{ role: "teacher" as const }} initialClassId={initialClassId} />
    );
  else if (section === "profile")
    content = <TeacherProfile onSaved={() => notify("profileSaved")} onError={fail} />;
  else if (section === "classes" && !recordId)
    content = (
      <>
        <TeacherHeading title={text("myClasses")} description={text("demo")} />
        <div className="grid gap-5 sm:grid-cols-2">
          {state.classes.map((c) => (
            <Card key={c.id} className="p-6">
              <Badge tone="info">
                {text("classCode")}: {c.code}
              </Badge>
              <h2 className="mt-4 text-2xl font-bold">{c.name}</h2>
              <p className="mt-2 text-sm text-[var(--lk-muted)]">
                {text("classSummary", { count: c.kidCount })}
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href={href(`/dashboard/classes/${c.id}`)}>{text("viewClass")}</Link>
              </Button>
            </Card>
          ))}
        </div>
      </>
    );
  else if (section === "classes" && recordId && !state.classes.some((c) => c.id === recordId))
    content = <TeacherHeading title={text("notFound")} />;
  else if (section === "students" || section === "classes")
    content = (
      <>
        <TeacherHeading
          title={settings ? text("classSettings") : text("students")}
          description={
            classroom
              ? `${classroom.name} · ${text("classSummary", { count: classroom.kidCount })}`
              : text("noClass")
          }
        />
        {classroom && (
          <>
            <TeacherTabs classId={classId} active={settings ? "classes" : "students"} />
            {settings ? classSettings() : roster()}
          </>
        )}
      </>
    );
  else if (section === "reading")
    content = (
      <>
        <TeacherHeading title={text("reading")} description={text("welcomeNote")} />
        {classroom && <TeacherTabs classId={classId} active="reading" />}
        {dailyReading()}
      </>
    );
  else if (section === "assignments") {
    const item = recordId ? state.assignments.find((a) => a.id === recordId) : null;
    content = (
      <>
        <TeacherHeading
          title={recordId ? text("assignmentDetails") : text("assignments")}
          actions={<Button onClick={() => openAssignment()}>{text("createAssignment")}</Button>}
        />
        {classroom && <TeacherTabs classId={classId} active="assignments" />}
        {recordId ? (
          item ? (
            <>
              <Card className="flex flex-wrap items-center gap-6 p-6">
                <img
                  src={item.book.coverUrl}
                  alt=""
                  className="h-36 w-28 rounded-xl object-cover"
                />
                <div>
                  <h2 className="text-2xl font-bold">{item.title}</h2>
                  <p className="mt-2 text-sm">
                    {text("dueDate")}: {date(item.dueDate)}
                  </p>
                  <p className="mt-2 text-sm">
                    {text("completeCount", {
                      done: item.progress.completed,
                      total: item.progress.total,
                    })}
                  </p>
                </div>
              </Card>
              <TeacherTable
                caption={text("completion")}
                columns={[text("name"), text("status"), text("quizScore")]}
                rows={(state.assignmentKids[item.id] ?? []).map((k) => [
                  k.kidName,
                  text(k.status),
                  k.quizScore === null ? text("noScore") : `${k.quizScore}%`,
                ])}
              />
            </>
          ) : (
            <p>{text("notFound")}</p>
          )
        ) : (
          <TeacherTable
            caption={text("assignments")}
            columns={[
              text("title"),
              text("dueDate"),
              text("completion"),
              text("status"),
              text("actions"),
            ]}
            rows={assignmentRows(classAssignments)}
          />
        )}
      </>
    );
  } else if (section === "quizzes")
    content = (
      <>
        <TeacherHeading title={text("quizResults")} description={text("privateNote")} />
        {classroom && <TeacherTabs classId={classId} active="quizzes" />}
        <TeacherTable
          caption={text("assignments")}
          columns={[text("book"), text("dueDate"), text("completion"), text("actions")]}
          rows={classAssignments
            .filter((assignment) => assignment.quizRequired)
            .map((assignment) => [
              assignment.book.title,
              date(assignment.dueDate),
              text("completeCount", {
                done: assignment.progress.completed,
                total: assignment.progress.total,
              }),
              <Button
                key={assignment.id}
                size="sm"
                variant="outline"
                onClick={() => setQuizBook(assignment.book.id)}
              >
                {text("viewResults")}
              </Button>,
            ])}
        />
        <Select
          label={text("book")}
          value={quizBook}
          onChange={(event) => setQuizBook(Number(event.target.value))}
        >
          <option value={0}>{text("books")}</option>
          {state.books
            .filter((book) => book.hasQuiz)
            .map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
              </option>
            ))}
        </Select>
        <TeacherTable
          caption={text("quizResults")}
          columns={[text("name"), text("book"), text("quizScore"), text("lastActivity")]}
          rows={events
            .filter((e) => e.quizScore !== null && (!quizBook || e.bookId === quizBook))
            .slice(0, 40)
            .map((e) => [
              students.find((s) => s.kidId === e.kidId)?.kidName ?? "—",
              state.books.find((b) => b.id === e.bookId)?.title ?? "—",
              `${e.quizScore}%`,
              date(e.at),
            ])}
        />
      </>
    );
  else if (section === "library")
    content = (
      <>
        <TeacherHeading title={text("library")} description={text("planningNote")} />
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <Input
            type="search"
            label={text("searchBooks")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select
            label={text("language")}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="">{text("anyLanguage")}</option>
            {(["en", "ru", "ky"] as const).map((code) => (
              <option key={code} value={code}>
                {localeNames[code]}
              </option>
            ))}
          </Select>
          <Select label={text("level")} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">{text("anyLevel")}</option>
            {Array.from(new Set(state.books.map((b) => b.levelCode))).map((code) => (
              <option key={code}>{code}</option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{bookCards()}</div>
        {!state.books.some((b) => teacherBookMatches(b, query, language, level)) && (
          <p>{text("empty")}</p>
        )}
      </>
    );
  else
    content = (
      <>
        <TeacherHeading title={text("teacherOverview")} description={text("welcomeNote")} />
        <p className="text-xs font-semibold text-[var(--lk-muted)]">
          {text("snapshotDate", { date: formatDate(DEMO_NOW, locale) })}
        </p>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
          <Card className="min-w-0 p-5 sm:p-6" data-parity="P1">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="max-w-xl">
                <h2 className="text-xl font-bold">{text("loginInstructions")}</h2>
                <p className="mt-2 text-sm leading-7 text-[var(--lk-muted)]">{text("loginLead")}</p>
              </div>
              <div className="min-w-48">
                <Select
                  label={text("class")}
                  value={classId}
                  onChange={(event) => {
                    setClassId(Number(event.target.value));
                    setSelected([]);
                    setTargetKids([]);
                    setGroup("");
                    setCodeNotice("");
                  }}
                >
                  {state.classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-end gap-3 rounded-xl bg-[var(--lk-surface-muted)] p-4">
              <Input
                label={text("classCode")}
                value={classroom?.code ?? "—"}
                readOnly
                className="font-mono text-xl font-bold tracking-wider"
              />
              <Button variant="outline" onClick={copyClassCode} disabled={!classroom}>
                {text("copyCode")}
              </Button>
              <Button variant="ghost" onClick={() => setLoginInfo(true)}>
                {text("details")}
              </Button>
            </div>
            {codeNotice && (
              <output className="mt-3 block text-sm text-[var(--lk-muted)]">{codeNotice}</output>
            )}
          </Card>
          <div className="contents">
            <Card className="min-w-0 p-5 sm:p-6" data-parity="P2">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h2 className="text-xl font-bold">{text("recentAssignments")}</h2>
                <Select
                  label={text("assignmentFilter")}
                  value={assignmentStatus}
                  onChange={(event) => setAssignmentStatus(event.target.value)}
                >
                  <option value="all">{text("allAssignments")}</option>
                  {(["assigned", "in_progress", "completed", "overdue"] as const).map((status) => (
                    <option key={status} value={status}>
                      {text(status)}
                    </option>
                  ))}
                </Select>
              </div>
              <ul className="mt-5 divide-y divide-[var(--lk-border)]">
                {classAssignments
                  .filter(
                    (assignment) =>
                      assignmentStatus === "all" ||
                      teacherAssignmentStatus(assignment, DEMO_NOW) === assignmentStatus,
                  )
                  .slice(0, 6)
                  .map((assignment) => {
                    const status = teacherAssignmentStatus(assignment, DEMO_NOW);
                    return (
                      <li key={assignment.id} className="flex items-start gap-4 py-4">
                        <img
                          src={assignment.book.coverUrl}
                          alt=""
                          width={48}
                          height={64}
                          className="h-16 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={href(`/dashboard/assignments/${assignment.id}?class=${classId}`)}
                            className="font-bold underline decoration-[var(--lk-border)] underline-offset-4"
                          >
                            {assignment.book.title}
                          </Link>
                          <p className="mt-1 text-xs leading-6 text-[var(--lk-muted)]">
                            {classroom?.name} · {date(assignment.dueDate)}
                          </p>
                          <p className="text-xs leading-6 text-[var(--lk-muted)]">
                            {text("completeCount", {
                              done: assignment.progress.completed,
                              total: assignment.progress.total,
                            })}
                          </p>
                          <div className="mt-2">
                            <Badge
                              tone={
                                status === "completed"
                                  ? "success"
                                  : status === "overdue"
                                    ? "danger"
                                    : "info"
                              }
                            >
                              <span aria-hidden="true">
                                {status === "completed" ? "✓ " : status === "overdue" ? "! " : "◷ "}
                              </span>
                              {text(status)}
                            </Badge>
                          </div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
              {!classAssignments.some(
                (assignment) =>
                  assignmentStatus === "all" ||
                  teacherAssignmentStatus(assignment, DEMO_NOW) === assignmentStatus,
              ) && <p className="py-6 text-sm text-[var(--lk-muted)]">{text("empty")}</p>}
              <Link
                className="mt-4 inline-flex min-h-12 items-center text-sm font-semibold underline"
                href={href(`/dashboard/assignments?class=${classId}`)}
              >
                {text("viewAll")}
              </Link>
            </Card>
            <Card className="min-w-0 p-5 sm:p-6" data-parity="P3">
              <h2 className="text-xl font-bold">{text("recentStudentActivity")}</h2>
              <p className="mt-3 rounded-xl bg-[var(--lk-surface-muted)] px-4 py-3 text-xs font-semibold leading-6">
                {text("dailySummary", daily)}
              </p>
              <div className="mt-4 space-y-4">
                {(["today", "earlierThisWeek", "earlier"] as const).map((bucket) => {
                  const rows = events
                    .filter((event) => teacherActivityBucket(event.at, DEMO_NOW) === bucket)
                    .slice(0, bucket === "earlier" ? 2 : 3);
                  return rows.length ? (
                    <section key={bucket} aria-label={text(bucket)}>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--lk-muted)]">
                        {text(bucket)}
                      </h3>
                      <ul className="space-y-3">
                        {rows.map((event) => (
                          <li
                            key={event.id}
                            className="flex items-start gap-3 border-b border-[var(--lk-border)] pb-3"
                          >
                            <span
                              aria-hidden="true"
                              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--lk-surface-muted)] text-sm font-bold"
                            >
                              {students
                                .find((student) => student.kidId === event.kidId)
                                ?.kidName.split(" ")
                                .at(-1)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold">
                                {students.find((student) => student.kidId === event.kidId)?.kidName}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-[var(--lk-muted)]">
                                {state.books.find((book) => book.id === event.bookId)?.title}
                              </p>
                              <time
                                dateTime={event.at}
                                className="mt-1 block text-xs text-[var(--lk-muted)]"
                              >
                                {date(event.at)} ·{" "}
                                {new Intl.DateTimeFormat(locale, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  timeZone: "Asia/Bishkek",
                                }).format(new Date(event.at))}
                              </time>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null;
                })}
              </div>
              {!events.length && (
                <p className="mt-5 text-sm text-[var(--lk-muted)]">{text("noActivity")}</p>
              )}
              <Link
                className="mt-4 inline-flex min-h-12 items-center text-sm font-semibold underline"
                href={href(`/dashboard/reading?class=${classId}`)}
              >
                {text("viewAll")}
              </Link>
            </Card>
          </div>
        </div>
        <Card
          className="flex flex-wrap items-center justify-between gap-5 p-5 sm:p-6"
          data-parity="P4"
        >
          <div>
            <h2 className="text-xl font-bold">{text("createAssignment")}</h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-[var(--lk-muted)]">
              {text("createAssignmentLead")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" onClick={() => openAssignment()} disabled={!classroom}>
              {text("createAssignment")}
            </Button>
            <Button asChild variant="outline">
              <Link href={href("/dashboard/library")}>{text("viewLibrary")}</Link>
            </Button>
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="text-xl font-bold">{text("classAndAccountSettings")}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href={href(`/dashboard/classes/${classId}?tab=settings`)}>
                {text("classSettings")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={href("/dashboard/profile")}>{text("accountSettings")}</Link>
            </Button>
          </div>
        </Card>
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold">{text("goToDownload")}</h2>
            <p className="mt-2 text-sm text-[var(--lk-muted)]">{text("downloadLead")}</p>
          </div>
          <Button asChild variant="outline">
            <Link href={href("/#download-section")}>{text("goToDownload")}</Link>
          </Button>
        </Card>
      </>
    );
  return (
    <>
      <div className="mb-6 rounded-xl border border-[#d5e6f8] bg-[#f1f7fd] px-4 py-3 text-xs leading-relaxed text-[#345477]">
        {text("demo")}
      </div>
      <div className={showClassSidebar ? "mb-6 lg:hidden" : "hidden"}>
        <Select
          label={text("class")}
          value={classId}
          onChange={(event) => {
            setClassId(Number(event.target.value));
            setSelected([]);
            setTargetKids([]);
            setGroup("");
          }}
        >
          {state.classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </div>
      <div
        className={
          !showClassSidebar
            ? "grid items-start gap-6"
            : "grid items-start gap-6 lg:grid-cols-[200px_minmax(0,1fr)]"
        }
      >
        <aside className={showClassSidebar ? "hidden space-y-4 lg:block" : "hidden"}>
          <Card className="p-5">
            <div
              className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#e3f1ff] text-xl text-[#14578b]"
              aria-hidden="true"
            >
              ▤
            </div>
            <Select
              label={text("class")}
              value={classId}
              onChange={(e) => {
                setClassId(Number(e.target.value));
                setSelected([]);
                setTargetKids([]);
                setGroup("");
              }}
            >
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            {classroom && (
              <>
                <p className="mt-5 text-xs text-[var(--lk-muted)]">{text("classCode")}</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-wide text-[#123059]">
                  {classroom.code}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 w-full"
                  onClick={() => setLoginInfo(true)}
                >
                  {text("loginInstructions")}
                </Button>
              </>
            )}
          </Card>
          <Card className="p-4">
            <h2 className="mb-2 px-2 text-xs font-bold uppercase tracking-wide text-[var(--lk-muted)]">
              {text("quickActions")}
            </h2>
            {(
              [
                "classes",
                "students",
                "reading",
                "assignments",
                "quizzes",
                "library",
                "reports",
                "profile",
              ] as const
            ).map((key) => (
              <Link
                key={key}
                href={href(`/dashboard/${key}?class=${classId}`)}
                aria-current={section === key ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${section === key ? "bg-[#e7f2fe] text-[#14578b]" : "text-[#345477] hover:bg-[#f2f6fb]"}`}
              >
                {text(key)}
              </Link>
            ))}
          </Card>
        </aside>
        <div className="min-w-0 space-y-6">
          {notice && (
            <output className="block rounded-xl border border-[#9bcdbb] bg-[#edf8f3] px-4 py-3 text-sm text-[#185f48]">
              {notice}
            </output>
          )}
          {error && !importMode && !assignmentDraft && (
            <p role="alert" className="rounded-xl bg-[#fff0f2] p-4 text-sm text-[#9e233b]">
              {error}
            </p>
          )}
          {content}
        </div>
      </div>
      <Modal
        open={loginInfo}
        onOpenChange={setLoginInfo}
        title={text("loginInstructions")}
        closeLabel={text("close")}
      >
        <p className="text-sm leading-relaxed">{text("loginCopy")}</p>
        <p className="mt-4 text-lg font-bold">
          {text("classCode")}: {classroom?.code ?? "—"}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="outline" onClick={copyClassCode} disabled={!classroom}>
            {text("copyCode")}
          </Button>
          <Button asChild>
            <Link href={href("/kid")}>{text("loginPage")}</Link>
          </Button>
        </div>
        {codeNotice && <output className="mt-3 block text-sm">{codeNotice}</output>}
      </Modal>
      <Modal
        open={cards}
        onOpenChange={setCards}
        title={text("loginCards")}
        description={text("cardsNote")}
        closeLabel={text("close")}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {students
            .filter((s) => selected.includes(s.kidId))
            .map((s) => (
              <Card key={s.kidId} className="border-dashed p-4">
                <h3 className="font-bold">{s.kidName}</h3>
                <p className="mt-3 text-sm">
                  {text("classCode")}: {classroom?.code}
                </p>
                <p className="mt-1 text-sm">
                  {text("username")}: {state.studentDetails[s.kidId]?.username ?? "—"}
                </p>
                <p className="mt-1 text-sm">
                  {text("pin")}:{" "}
                  {text(state.studentDetails[s.kidId]?.pinReady ? "pinSet" : "pinNotSet")}
                </p>
              </Card>
            ))}
        </div>
      </Modal>
      <Modal
        open={importMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setImportMode(null);
            setPreview(null);
            setError("");
          }
        }}
        title={text(importMode === "single" ? "addStudents" : "importStudents")}
        description={text("namesHint")}
        closeLabel={text("close")}
      >
        <form
          key={importMode}
          onSubmit={submitImport}
          onChange={() => setPreview(null)}
          className="space-y-4"
        >
          {importMode === "single" ? (
            <>
              <Input name="name" label={text("name")} required maxLength={60} />
              <Input
                name="year"
                label={text("birthYear")}
                type="number"
                min={2008}
                max={2024}
                required
              />
              <Input name="username" label={text("username")} maxLength={30} />
            </>
          ) : (
            <label className="block text-sm font-medium">
              {text("nameList")}
              <textarea
                className="mt-2 min-h-40 w-full rounded-xl border border-[var(--lk-control-border)] bg-[var(--lk-surface)] p-3"
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setPreview(null);
                }}
                placeholder={text("sampleNames")}
                required
              />
            </label>
          )}
          <Button variant="outline" type="submit">
            {text("preview")}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-[var(--lk-danger)]">
              {error}
            </p>
          )}
        </form>
        {preview && (
          <div className="mt-6 space-y-3">
            <p className="font-bold">{text("importCount", { count: preview.students.length })}</p>
            <ul className="max-h-44 overflow-y-auto rounded-xl bg-[#eff6fc] p-4 text-sm">
              {preview.students.map((s, i) => (
                <li key={`${s.name}-${i}`}>
                  {s.name} · {s.birthYear} {s.username ? `· ${s.username}` : ""}
                </li>
              ))}
            </ul>
            <Button onClick={confirmImport}>{text("add")}</Button>
          </div>
        )}
      </Modal>
      <Modal
        open={assignmentDraft !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAssignmentDraft(null);
            setError("");
          }
        }}
        title={text("assignmentEditor")}
        description={text("demo")}
        closeLabel={text("close")}
      >
        <form
          key={assignmentDraft === "new" ? "new-assignment" : (assignmentDraft?.id ?? "closed")}
          onSubmit={saveAssignment}
          className="space-y-4"
        >
          <Input
            label={text("title")}
            name="title"
            required
            maxLength={120}
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
          />
          <Select
            label={text("book")}
            value={draftBookId}
            disabled={assignmentDraft !== "new"}
            onChange={(event) => {
              const book = state.books.find((item) => item.id === Number(event.target.value));
              if (draftTitle === state.books.find((item) => item.id === draftBookId)?.title)
                setDraftTitle(book?.title ?? "");
              setDraftBookId(Number(event.target.value));
              if (!book?.hasQuiz) setDraftQuiz(false);
            }}
          >
            {state.books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </Select>
          {assignmentDraft && assignmentDraft !== "new" && (
            <p className="text-xs leading-relaxed text-[var(--lk-muted)]">
              {text("assignmentEditNote")}
            </p>
          )}
          <Select
            label={text("assignmentClass")}
            value={draftClassId}
            disabled={assignmentDraft !== "new"}
            onChange={(event) => {
              setDraftClassId(Number(event.target.value));
              setTargetKids([]);
            }}
          >
            {state.classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <p className="text-xs text-[var(--lk-muted)]">
            {text("assignmentTargetCount", { count: draftStudents.length })}
          </p>
          <Select
            label={text("target")}
            value={target}
            disabled={assignmentDraft !== "new"}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="class">
              {text("classTarget")} · {state.classes.find((item) => item.id === draftClassId)?.name}
            </option>
            <option value="kids">{text("kidTarget")}</option>
          </Select>
          {target === "kids" && (
            <fieldset className="max-h-48 overflow-y-auto rounded-xl border border-[var(--lk-control-border)] p-3">
              <legend className="px-1 text-sm font-semibold">{text("students")}</legend>
              {draftStudents.map((s) => (
                <label key={s.kidId} className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    disabled={assignmentDraft !== "new"}
                    checked={targetKids.includes(s.kidId)}
                    onChange={(e) =>
                      setTargetKids((previous) =>
                        e.target.checked
                          ? [...previous, s.kidId]
                          : previous.filter((id) => id !== s.kidId),
                      )
                    }
                  />
                  {s.kidName}
                </label>
              ))}
            </fieldset>
          )}
          <Input
            label={text("dueDate")}
            hint={text("dueNote")}
            type="datetime-local"
            name="due"
            defaultValue={
              assignmentDraft && assignmentDraft !== "new" && assignmentDraft.dueDate
                ? new Date(
                    Date.parse(assignmentDraft.dueDate) -
                      new Date(assignmentDraft.dueDate).getTimezoneOffset() * 60000,
                  )
                    .toISOString()
                    .slice(0, 16)
                : ""
            }
          />
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="quiz"
              disabled={!state.books.find((b) => b.id === draftBookId)?.hasQuiz}
              checked={draftQuiz}
              onChange={(event) => setDraftQuiz(event.target.checked)}
            />
            {text("quizRequired")}
          </label>
          {error && (
            <p role="alert" className="text-sm text-[var(--lk-danger)]">
              {error}
            </p>
          )}
          <Button type="submit">{text("save")}</Button>
        </form>
      </Modal>
      <Modal
        open={bookPreview !== null}
        onOpenChange={(open) => {
          if (!open) setBookPreview(null);
        }}
        title={text("bookDetails")}
        closeLabel={text("close")}
      >
        {bookPreview && (
          <div className="grid gap-6 sm:grid-cols-[140px_1fr]">
            <img src={bookPreview.coverUrl} alt="" className="mx-auto w-36 rounded-xl" />
            <div>
              <h3 className="text-2xl font-bold">{bookPreview.title}</h3>
              <dl className="mt-4 space-y-2 text-sm">
                <div>
                  <dt className="inline font-semibold">{text("language")}: </dt>
                  <dd className="inline">{localeNames[bookPreview.languageCode]}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">{text("age")}: </dt>
                  <dd className="inline">{bookPreview.ageRating}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">{text("pages")}: </dt>
                  <dd className="inline">{bookPreview.pageCount}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">{text("author")}: </dt>
                  <dd className="inline">{text("noAuthor")}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {bookPreview.hasAudio && <Badge tone="info">{text("audio")}</Badge>}
                {bookPreview.hasQuiz && <Badge tone="info">{text("quiz")}</Badge>}
              </div>
              <Button
                className="mt-5"
                onClick={() => {
                  openAssignment(bookPreview.id);
                  setBookPreview(null);
                }}
              >
                {text("assignBook")}
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={studentDetail !== null}
        onOpenChange={(open) => {
          if (!open) setStudentDetail(null);
        }}
        title={text("studentDetails")}
        closeLabel={text("close")}
      >
        <h3 className="text-xl font-bold">
          {students.find((s) => s.kidId === studentDetail)?.kidName}
        </h3>
        <p className="mt-2 text-xs text-[var(--lk-muted)]">{text("privateNote")}</p>
        <div className="mt-5">
          <TeacherTable
            caption={text("reading")}
            columns={[text("book"), text("lastActivity"), text("minutes"), text("pages")]}
            rows={events
              .filter((e) => e.kidId === studentDetail)
              .slice(0, 12)
              .map((e) => [
                state.books.find((b) => b.id === e.bookId)?.title ?? "—",
                date(e.at),
                e.listenMinutes,
                e.pagesRead,
              ])}
          />
        </div>
      </Modal>
    </>
  );
}

function ClassCommunity({
  classId,
  onSaved,
  onError,
}: { classId: number; onSaved: () => void; onError: () => void }) {
  const { store, actor, state } = useWorkspace("teacher");
  const { text } = useTeacherText();
  const [period, setPeriod] = useState<"week" | "month">("week");
  const pending = state.joinRequests.filter(
    (request) => request.classId === classId && request.status === "pending",
  );
  const leaderboard = store.leaderboard(actor, "class", period, classId);
  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-bold">{text("joinRequests")}</h2>
        {pending.length ? (
          <ul className="mt-4 divide-y divide-[var(--lk-border)]">
            {pending.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <span className="text-sm font-semibold">{request.kidName}</span>
                <div className="flex flex-wrap gap-2">
                  {(["approved", "rejected"] as const).map((decision) => (
                    <Button
                      key={decision}
                      size="sm"
                      variant={decision === "approved" ? "primary" : "outline"}
                      onClick={() => {
                        try {
                          store.decideJoinRequest(actor, request.id, decision);
                          onSaved();
                        } catch {
                          onError();
                        }
                      }}
                    >
                      {text(decision === "approved" ? "approve" : "reject")}
                    </Button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-[var(--lk-muted)]">{text("noRequests")}</p>
        )}
      </Card>
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">{text("leaderboard")}</h2>
            <p className="mt-2 max-w-lg text-xs leading-6 text-[var(--lk-muted)]">
              {text("leaderboardNote")}
            </p>
          </div>
          <Select
            label={text("period")}
            value={period}
            onChange={(event) => setPeriod(event.target.value === "month" ? "month" : "week")}
            options={[
              { value: "week", label: text("lastWeek") },
              { value: "month", label: text("lastMonth") },
            ]}
          />
        </div>
        <div className="mt-5">
          <TeacherTable
            caption={text("leaderboard")}
            columns={[text("name"), text("points")]}
            rows={leaderboard.entries.map((entry) => [entry.kidName, entry.points])}
          />
        </div>
      </Card>
    </div>
  );
}

function TeacherProfile({ onSaved, onError }: { onSaved: () => void; onError: () => void }) {
  const { store, actor, state } = useWorkspace("teacher");
  const { locale, text } = useTeacherText();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email ?? "");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const data = new FormData(form);
      const currentPassword = String(data.get("currentPassword") ?? "");
      const newPassword = String(data.get("newPassword") ?? "");
      if (currentPassword || newPassword) {
        ChangePasswordRequest.parse({ currentPassword, newPassword });
      }
      store.updateProfile(actor, { name: name.trim(), email: email.trim() || null, locale });
      onSaved();
    } catch {
      onError();
    } finally {
      for (const key of ["currentPassword", "newPassword"]) {
        const element = form.elements.namedItem(key);
        if (element instanceof HTMLInputElement) element.value = "";
      }
    }
  }
  return (
    <>
      <TeacherHeading title={text("profile")} description={text("readonlyIdentity")} />
      <Card className="max-w-2xl p-6">
        <form
          onSubmit={submit}
          onInvalidCapture={(event) => {
            for (const key of ["currentPassword", "newPassword"]) {
              const field = event.currentTarget.elements.namedItem(key);
              if (field instanceof HTMLInputElement) field.value = "";
            }
          }}
          className="space-y-5"
        >
          <Input
            label={text("accountName")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
          />
          <Input
            label={text("email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="border-t border-[var(--lk-border)] pt-5">
            <p className="mb-4 text-sm leading-relaxed text-[var(--lk-muted)]">
              {text("passwordNote")}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={text("currentPassword")}
                name="currentPassword"
                type="password"
                autoComplete="current-password"
              />
              <Input
                label={text("newPassword")}
                name="newPassword"
                type="password"
                autoComplete="new-password"
              />
            </div>
          </div>
          <Button type="submit">{text("save")}</Button>
        </form>
      </Card>
    </>
  );
}
function TeacherClassSettings({
  classroom,
  onSaved,
  onError,
}: { classroom: ClassRoom | undefined; onSaved: () => void; onError: () => void }) {
  const { store, actor } = useWorkspace("teacher");
  const { text } = useTeacherText();
  if (!classroom) return <p>{text("noClass")}</p>;
  return (
    <Card className="max-w-2xl p-6">
      <p className="mb-5 text-sm text-[var(--lk-muted)]">{text("settingsNote")}</p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          try {
            store.updateClass(actor, classroom.id, {
              name: String(data.get("name") ?? "").trim(),
              grade: String(data.get("grade") ?? "").trim() || null,
              languageId: Number(data.get("language")),
            });
            onSaved();
          } catch {
            onError();
          }
        }}
      >
        <Input
          label={text("className")}
          name="name"
          defaultValue={classroom.name}
          required
          maxLength={60}
        />
        <Input
          label={text("grade")}
          name="grade"
          defaultValue={classroom.grade ?? ""}
          maxLength={20}
        />
        <Select label={text("language")} name="language" defaultValue={classroom.languageId}>
          {(["en", "ru", "ky"] as const).map((code, index) => (
            <option key={code} value={index + 1}>
              {localeNames[code]}
            </option>
          ))}
        </Select>
        <Button type="submit">{text("save")}</Button>
      </form>
    </Card>
  );
}
