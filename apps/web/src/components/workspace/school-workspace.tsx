"use client";
import { useI18n } from "@/i18n/client";
import type { ClassRoom, TeacherProfile } from "@linooks/contracts";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Progress,
  Select,
  StatCard,
} from "@linooks/ui/components";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useWorkspace } from "./provider";
import { WorkspaceReports } from "./reports";
import { SchoolAssignments } from "./school-assignments";
import { WorkspaceProfile } from "./school-profile";
import { SchoolSubscription, SchoolSubscriptionSummary } from "./school-subscription";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  WorkspaceTable,
  useWorkspaceText,
  workspaceErrorKey,
} from "./shared-ui";

function useSchoolHref() {
  const { locale } = useI18n();
  return (path = "") => `/deputy-dashboard${path}${locale === "en" ? "" : `?lang=${locale}`}`;
}
export function SchoolWorkspace({
  segments = [],
  initialQuery = "",
}: { segments?: string[]; initialQuery?: string }) {
  const [section, id] = segments;
  if (!section) return <SchoolOverview />;
  if (section === "statistics") return <SchoolStatistics />;
  if (section === "assignments") return <SchoolAssignments />;
  if (section === "teachers" || section === "manage")
    return <SchoolTeachers teacherId={id ? Number(id) : undefined} initialQuery={initialQuery} />;
  if (section === "classes")
    return id === "create" || id === "new" ? (
      <SchoolClassCreate />
    ) : (
      <SchoolClasses classId={id ? Number(id) : undefined} />
    );
  if (section === "reports" || section === "school-report")
    return (
      // biome-ignore lint/a11y/useValidAriaRole: This custom component prop chooses a workspace actor, not an HTML ARIA role.
      <WorkspaceReports role="deputy" />
    );
  if (section === "subscription" || section === "school-subscription")
    return <SchoolSubscription />;
  if (section === "profile")
    return (
      // biome-ignore lint/a11y/useValidAriaRole: This custom component prop chooses a workspace actor, not an HTML ARIA role.
      <WorkspaceProfile role="deputy" />
    );
  return <SchoolMissing />;
}
function SchoolMissing() {
  const t = useWorkspaceText();
  const href = useSchoolHref();
  return (
    <EmptyState
      title={t("missing")}
      action={
        <Button asChild>
          <Link href={href()}>{t("overview")}</Link>
        </Button>
      }
    />
  );
}

function SchoolOverview() {
  const { store, actor, state } = useWorkspace("deputy");
  const stats = store.schoolStats(actor);
  const t = useWorkspaceText();
  const href = useSchoolHref();
  const cards = [
    ["books", stats.booksRead],
    ["students", stats.totalKids],
    ["classes", stats.classes.length],
    ["teachers", stats.totalTeachers],
  ] as const;
  const open = (path: string, label = t("viewAll")) => (
    <Link
      href={href(path)}
      className="inline-flex min-h-12 items-center text-sm font-semibold underline underline-offset-4"
    >
      {label}{" "}
      <span aria-hidden="true" className="ml-2">
        →
      </span>
    </Link>
  );
  return (
    <>
      <WorkspaceHeading title={t("schoolOverview")} description={t("schoolSummary")} />
      <div className="mb-6 flex items-center gap-4 rounded-xl border border-[var(--lk-border)] bg-[var(--lk-surface)] p-5">
        {state.school.logoUrl ? (
          <img
            src={state.school.logoUrl}
            alt={t("logoAlt", { name: state.school.name })}
            width={56}
            height={56}
            className="h-14 w-14 rounded-xl object-contain"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[var(--lk-surface-muted)] text-2xl"
          >
            ▦
          </span>
        )}
        <div>
          <p className="font-bold">{state.school.name}</p>
          <p className="mt-1 text-sm text-[var(--lk-muted)]">
            {t("totalEnrollment", { count: stats.totalKids })}
          </p>
        </div>
      </div>
      <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <StatCard key={label} label={t(label)} value={value} detail={t("snapshot")} />
        ))}
      </div>
      <div className="space-y-6">
        <SchoolStatistics compact />
        <WorkspaceSection
          title={t("manageClasses")}
          action={open("/classes/create", t("addClass"))}
        >
          <WorkspaceTable
            caption={t("manageClasses")}
            headers={[
              t("className"),
              t("code"),
              t("teacher"),
              t("language"),
              t("currentEnrollment"),
            ]}
          >
            {state.classes.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="px-4 py-4">
                  <Link
                    href={href(`/classes/${row.id}`)}
                    className="inline-flex min-h-12 items-center font-semibold underline"
                  >
                    {row.name}
                  </Link>
                </th>
                <td>
                  <code>{row.code}</code>
                </td>
                <td>
                  {state.teachers.find((teacher) => teacher.id === row.teacherId)?.name ??
                    t("unassigned")}
                </td>
                <td>
                  {t(
                    row.languageId === 1 ? "english" : row.languageId === 2 ? "russian" : "kyrgyz",
                  )}
                </td>
                <td className="tabular-nums">{row.kidCount}</td>
              </tr>
            ))}
          </WorkspaceTable>
          <div className="mt-3">{open("/classes")}</div>
        </WorkspaceSection>
        <WorkspaceSection title={t("manageTeachers")} action={open("/teachers")}>
          <WorkspaceTable
            caption={t("manageTeachers")}
            headers={[t("teacher"), t("subject"), t("classesTeaching"), t("email"), t("phone")]}
          >
            {state.teachers.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="px-4 py-4">
                  <Link
                    href={href(`/teachers/${row.id}`)}
                    className="inline-flex min-h-12 items-center font-semibold underline"
                  >
                    {row.name}
                  </Link>
                </th>
                <td>{state.teacherSubjects[row.id] || "—"}</td>
                <td>
                  {state.classes
                    .filter((classroom) => classroom.teacherId === row.id)
                    .map((classroom) => classroom.name)
                    .join(", ") || t("unassigned")}
                </td>
                <td className="break-words">{row.email ?? "—"}</td>
                <td>{row.phone ?? "—"}</td>
              </tr>
            ))}
          </WorkspaceTable>
        </WorkspaceSection>
        <SchoolAssignments compact />
        <WorkspaceSection title={t("schoolReports")} action={open("/school-report")}>
          <p className="max-w-3xl text-sm leading-7 text-[var(--lk-muted)]">{t("reportLead")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["daily", "weekday", "category", "classComparison", "teacherComparison"].map((key) => (
              <Badge key={key} tone="neutral">
                {t(key as "daily")}
              </Badge>
            ))}
          </div>
        </WorkspaceSection>
        <WorkspaceSection title={t("profileSettings")} action={open("/profile", t("edit"))}>
          <dl className="grid gap-5 text-sm sm:grid-cols-3">
            {[
              [t("schoolName"), state.school.name],
              [t("email"), state.schoolContact.email ?? "—"],
              [t("phone"), state.schoolContact.phone ?? "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[var(--lk-muted)]">{label}</dt>
                <dd className="mt-2 break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </WorkspaceSection>
        <WorkspaceSection
          title={t("subscription")}
          action={open("/school-subscription", t("upgradePlan"))}
        >
          <SchoolSubscriptionSummary />
        </WorkspaceSection>
      </div>
      <WorkspaceDemoNote />
    </>
  );
}

function SchoolStatistics({ compact = false }: { compact?: boolean }) {
  const { store, actor, state } = useWorkspace("deputy");
  const stats = store.schoolStats(actor);
  const t = useWorkspaceText();
  const href = useSchoolHref();
  const scores = state.activities.flatMap((event) =>
    event.quizScore === null ? [] : [event.quizScore],
  );
  const cards = [
    ["minutes", stats.listenMinutes],
    ["pages", stats.pagesRead],
    ["quizzes", stats.quizzesTaken],
    [
      "score",
      scores.length
        ? `${Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)}%`
        : "—",
    ],
  ] as const;
  const content = (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <StatCard key={label} label={t(label)} value={value} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <WorkspaceSection title={t("classProgress")}>
          <div className="space-y-5">
            {stats.classes.map((row) => (
              <div key={row.classId}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <Link
                    href={href(`/classes/${row.classId}`)}
                    className="inline-flex min-h-12 items-center font-semibold underline"
                  >
                    {row.className}
                  </Link>
                  <span>
                    {row.booksRead} · {t("books")}
                  </span>
                </div>
                <Progress
                  value={row.booksRead}
                  max={Math.max(1, ...stats.classes.map((item) => item.booksRead))}
                  label={`${row.className}: ${row.booksRead}`}
                />
              </div>
            ))}
          </div>
        </WorkspaceSection>
        <WorkspaceSection title={t("recentActivity")}>
          <ul className="divide-y divide-[var(--lk-border)]">
            {[...state.activities]
              .sort((a, b) => b.at.localeCompare(a.at))
              .slice(0, 3)
              .map((event) => (
                <li key={event.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold">
                    {
                      Object.values(state.enrollments)
                        .flat()
                        .find((row) => row.kidId === event.kidId)?.kidName
                    }
                  </p>
                  <p className="mt-1 text-xs text-[var(--lk-muted)]">
                    {state.books.find((book) => book.id === event.bookId)?.title}
                  </p>
                  <p className="mt-2 text-xs text-[var(--lk-muted)]">
                    {state.classes.find((row) => row.id === event.classId)?.name} ·{" "}
                    {event.at.slice(0, 10)}
                  </p>
                </li>
              ))}
          </ul>
        </WorkspaceSection>
      </div>
    </div>
  );
  if (compact)
    return (
      <WorkspaceSection
        title={t("schoolStatistics")}
        action={
          <Link
            href={href("/statistics")}
            className="inline-flex min-h-12 items-center text-sm font-semibold underline"
          >
            {t("viewAll")}
          </Link>
        }
      >
        {content}
      </WorkspaceSection>
    );
  return (
    <>
      <WorkspaceHeading title={t("schoolStatistics")} description={t("snapshot")} />
      {content}
      <WorkspaceDemoNote />
    </>
  );
}

function TeacherForm({
  teacher,
  onDone,
  onCancel,
}: { teacher?: TeacherProfile; onDone: () => void; onCancel: () => void }) {
  const { store, actor, state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const [name, setName] = useState(teacher?.name ?? "");
  const [subject, setSubject] = useState(teacher ? (state.teacherSubjects[teacher.id] ?? "") : "");
  const [email, setEmail] = useState(teacher?.email ?? "");
  const [phone, setPhone] = useState(teacher?.phone ?? "");
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const request = {
            name: name.trim(),
            email: email.trim() || null,
            phone: phone.trim() || null,
            schoolId: actor.schoolId,
          };
          if (teacher) store.updateTeacher(actor, teacher.id, request, { subject });
          else store.createTeacher(actor, request, { subject });
          onDone();
        } catch (caught) {
          setError(t(workspaceErrorKey(caught)));
        }
      }}
    >
      <Input
        label={t("teacherName")}
        required
        maxLength={120}
        value={name}
        onChange={(event) => setName(event.target.value)}
        autoComplete="off"
      />
      <Input
        label={t("email")}
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="off"
        hint={t("optional")}
      />
      <Input
        label={t("subject")}
        value={subject}
        maxLength={120}
        onChange={(event) => setSubject(event.target.value)}
        hint={t("subjectHint")}
      />
      <Input
        label={t("phone")}
        type="tel"
        maxLength={30}
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        autoComplete="off"
        hint={t("optional")}
      />
      {error && <WorkspaceNotice error>{error}</WorkspaceNotice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{t(teacher ? "save" : "addTeacher")}</Button>
        <Button variant="outline" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
function SchoolTeachers({
  teacherId,
  initialQuery = "",
}: { teacherId?: number; initialQuery?: string }) {
  const { state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const href = useSchoolHref();
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  const [editing, setEditing] = useState<TeacherProfile | "new" | null>(null);
  const [notice, setNotice] = useState("");
  const selected = teacherId
    ? state.teachers.find((teacher) => teacher.id === teacherId)
    : undefined;
  if (teacherId && !selected) return <SchoolMissing />;
  const rows = state.teachers.filter((row) =>
    `${row.name} ${row.email ?? ""} ${state.teacherSubjects[row.id] ?? ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const teacherClasses = selected
    ? state.classes.filter((row) => row.teacherId === selected.id)
    : [];
  return (
    <>
      <WorkspaceHeading
        title={selected?.name ?? t("teachers")}
        description={selected ? t("teacherDetails") : t("teacherLead")}
        actions={
          selected ? (
            <>
              <Button variant="outline" asChild>
                <Link href={href("/teachers")}>{t("back")}</Link>
              </Button>
              <Button onClick={() => setEditing(selected)}>{t("editTeacher")}</Button>
            </>
          ) : (
            <Button onClick={() => setEditing("new")}>{t("addTeacher")}</Button>
          )
        }
      />
      {notice && (
        <div className="mb-5">
          <WorkspaceNotice>{notice}</WorkspaceNotice>
        </div>
      )}
      {selected ? (
        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <WorkspaceSection title={t("details")}>
            <dl className="space-y-5 text-sm">
              {[
                [t("subject"), state.teacherSubjects[selected.id] || "—"],
                [
                  t("classesTeaching"),
                  teacherClasses.map((row) => row.name).join(", ") || t("unassigned"),
                ],
                [t("email"), selected.email ?? "—"],
                [t("phone"), selected.phone ?? "—"],
                [t("status"), t("statusActive")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[var(--lk-muted)]">{label}</dt>
                  <dd className="mt-2 font-semibold break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </WorkspaceSection>
          <WorkspaceSection title={t("teamClasses")}>
            {teacherClasses.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {teacherClasses.map((row) => (
                  <Link
                    key={row.id}
                    href={href(`/classes/${row.id}`)}
                    className="rounded-xl border border-[var(--lk-border)] p-5 hover:bg-[var(--lk-surface-muted)]"
                  >
                    <p className="font-semibold">{row.name}</p>
                    <p className="mt-2 text-sm text-[var(--lk-muted)]">
                      {row.kidCount} · {t("students")}
                    </p>
                    <p className="mt-3 text-xs font-semibold text-[var(--lk-accent)]">
                      {t("viewClass")} →
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title={t("noClasses")}
                action={
                  <Button asChild>
                    <Link href={href("/classes/create")}>{t("addClass")}</Link>
                  </Button>
                }
              />
            )}
          </WorkspaceSection>
        </div>
      ) : (
        <WorkspaceSection title={t("teachers")}>
          <div className="mb-5 max-w-md">
            <Input
              type="search"
              label={t("searchTeachers")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {rows.length ? (
            <WorkspaceTable
              caption={t("teachers")}
              headers={[
                t("teacher"),
                t("subject"),
                t("classesTeaching"),
                t("email"),
                t("phone"),
                t("actions"),
              ]}
            >
              {rows.map((row) => {
                const classes = state.classes.filter((classroom) => classroom.teacherId === row.id);
                return (
                  <tr key={row.id}>
                    <th scope="row" className="px-4 py-4">
                      <Link
                        href={href(`/teachers/${row.id}`)}
                        className="font-semibold underline underline-offset-4"
                      >
                        {row.name}
                      </Link>
                    </th>
                    <td>{state.teacherSubjects[row.id] || "—"}</td>
                    <td>
                      {classes.map((classroom) => classroom.name).join(", ") || t("unassigned")}
                    </td>
                    <td className="break-words">{row.email ?? "—"}</td>
                    <td>{row.phone ?? "—"}</td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing(row)}
                        aria-label={`${t("editTeacher")}: ${row.name}`}
                      >
                        {t("edit")}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </WorkspaceTable>
          ) : (
            <EmptyState title={t("noResults")} description={t("noResultsLead")} />
          )}
        </WorkspaceSection>
      )}
      <Modal
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={t(editing === "new" ? "addTeacher" : "editTeacher")}
        closeLabel={t("close")}
        description={t("demo")}
      >
        {editing && (
          <TeacherForm
            key={editing === "new" ? "new" : editing.id}
            teacher={editing === "new" ? undefined : editing}
            onCancel={() => setEditing(null)}
            onDone={() => {
              setNotice(t(editing === "new" ? "created" : "saved"));
              setEditing(null);
            }}
          />
        )}
      </Modal>
      <WorkspaceDemoNote />
    </>
  );
}

function ClassForm({
  classroom,
  onDone,
  onCancel,
}: { classroom?: ClassRoom; onDone: (id: number) => void; onCancel: () => void }) {
  const { store, actor, state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const [name, setName] = useState(classroom?.name ?? "");
  const [grade, setGrade] = useState(classroom?.grade ?? "");
  const [code, setCode] = useState(classroom?.code ?? "");
  const [language, setLanguage] = useState(String(classroom?.languageId ?? 1));
  const [teacher, setTeacher] = useState(classroom?.teacherId ? String(classroom.teacherId) : "");
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const request = {
            name: name.trim(),
            grade: grade.trim() || null,
            schoolId: actor.schoolId,
            languageId: Number(language),
            teacherId: teacher ? Number(teacher) : null,
          };
          const row = classroom
            ? store.updateClass(actor, classroom.id, request, { code })
            : store.createClass(actor, request, { code: code.trim() || undefined });
          onDone(row.id);
        } catch (caught) {
          setError(t(workspaceErrorKey(caught)));
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label={t("className")}
          value={name}
          required
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label={t("code")}
          value={code}
          maxLength={10}
          required={Boolean(classroom)}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          hint={t("classCodeGenerated")}
        />
        <Input
          label={t("grade")}
          value={grade}
          maxLength={20}
          onChange={(event) => setGrade(event.target.value)}
          hint={t("optional")}
        />
        <Select
          label={t("teacher")}
          value={teacher}
          onChange={(event) => setTeacher(event.target.value)}
        >
          <option value="">{t("unassigned")}</option>
          {state.teachers.map((row) => (
            <option value={row.id} key={row.id}>
              {row.name}
            </option>
          ))}
        </Select>
        <Select
          label={t("language")}
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        >
          <option value="1">{t("english")}</option>
          <option value="2">{t("russian")}</option>
          <option value="3">{t("kyrgyz")}</option>
        </Select>
        <Input
          label={t("currentEnrollment")}
          value={classroom?.kidCount ?? 0}
          readOnly
          type="number"
          hint={t("enrollmentHint")}
        />
      </div>
      {error && <WorkspaceNotice error>{error}</WorkspaceNotice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{t(classroom ? "save" : "addClass")}</Button>
        <Button variant="outline" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
function SchoolClassCreate() {
  const t = useWorkspaceText();
  const href = useSchoolHref();
  const router = useRouter();
  return (
    <>
      <WorkspaceHeading title={t("addClass")} description={t("classLead")} />
      <WorkspaceSection title={t("classDetails")}>
        <ClassForm
          onDone={(id) => router.push(href(`/classes/${id}`))}
          onCancel={() => router.push(href("/classes"))}
        />
      </WorkspaceSection>
      <WorkspaceDemoNote />
    </>
  );
}
function SchoolClasses({ classId }: { classId?: number }) {
  const { store, actor, state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const href = useSchoolHref();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [editing, setEditing] = useState<ClassRoom | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const selected = classId ? state.classes.find((row) => row.id === classId) : undefined;
  if (classId && !selected) return <SchoolMissing />;
  const rows = state.classes.filter(
    (row) =>
      `${row.name} ${row.code}`.toLowerCase().includes(query.toLowerCase()) &&
      (!teacherId || row.teacherId === Number(teacherId)),
  );
  const students = selected
    ? state.enrollments[selected.id].filter((row) =>
        row.kidName.toLowerCase().includes(studentQuery.toLowerCase()),
      )
    : [];
  const stats = selected
    ? store.schoolStats(actor).classes.find((row) => row.classId === selected.id)
    : undefined;
  return (
    <>
      <WorkspaceHeading
        title={selected?.name ?? t("classes")}
        description={selected ? `${t("code")}: ${selected.code}` : t("classLead")}
        actions={
          selected ? (
            <>
              <Button variant="outline" asChild>
                <Link href={href("/classes")}>{t("back")}</Link>
              </Button>
              <Button onClick={() => setEditing(selected)}>{t("editClass")}</Button>
              {selected.kidCount === 0 && (
                <Button variant="danger" onClick={() => setDeleteId(selected.id)}>
                  {t("delete")}
                </Button>
              )}
            </>
          ) : (
            <Button asChild>
              <Link href={href("/classes/create")}>{t("addClass")}</Link>
            </Button>
          )
        }
      />
      {notice && (
        <div className="mb-5">
          <WorkspaceNotice error={error}>{notice}</WorkspaceNotice>
        </div>
      )}
      {selected ? (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("students")} value={selected.kidCount} />
            <StatCard label={t("books")} value={stats?.booksRead ?? 0} />
            <StatCard label={t("pages")} value={stats?.pagesRead ?? 0} />
            <StatCard label={t("quizzes")} value={stats?.quizzesTaken ?? 0} />
          </div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--lk-border)] bg-[var(--lk-surface)] p-5">
            <div>
              <p className="text-xs text-[var(--lk-muted)]">{t("teacher")}</p>
              <p className="mt-2 font-semibold">
                {state.teachers.find((row) => row.id === selected.teacherId)?.name ??
                  t("unassigned")}
              </p>
              {!selected.teacherId && (
                <p className="mt-2 text-xs text-[var(--lk-muted)]">{t("noTeacher")}</p>
              )}
            </div>
            {selected.teacherId && (
              <Button asChild variant="outline">
                <Link href={href(`/teachers/${selected.teacherId}`)}>{t("viewTeacher")}</Link>
              </Button>
            )}
          </div>
          <WorkspaceSection title={t("roster")}>
            <div className="mb-5 max-w-md">
              <Input
                type="search"
                label={t("searchStudents")}
                value={studentQuery}
                onChange={(event) => setStudentQuery(event.target.value)}
              />
            </div>
            {students.length ? (
              <WorkspaceTable
                caption={t("roster")}
                headers={[t("name"), t("parent"), t("pin"), t("joined"), t("status")]}
              >
                {students.map((student) => (
                  <tr key={student.kidId}>
                    <th scope="row" className="px-4 py-4 font-semibold">
                      {student.kidName}
                    </th>
                    <td>
                      <Badge
                        tone={
                          state.studentDetails[student.kidId]?.parentLinked ? "success" : "neutral"
                        }
                      >
                        {t(
                          state.studentDetails[student.kidId]?.parentLinked
                            ? "linked"
                            : "notLinked",
                        )}
                      </Badge>
                    </td>
                    <td>
                      {t(state.studentDetails[student.kidId]?.pinReady ? "ready" : "notReady")}
                    </td>
                    <td>{student.joinedAt.slice(0, 10)}</td>
                    <td>{t("statusActive")}</td>
                  </tr>
                ))}
              </WorkspaceTable>
            ) : (
              <EmptyState title={selected.kidCount ? t("noResults") : t("classEmpty")} />
            )}
          </WorkspaceSection>
        </>
      ) : (
        <WorkspaceSection title={t("classes")}>
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <Input
              type="search"
              label={t("searchClasses")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              label={t("teacher")}
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
            >
              <option value="">{t("allTeachers")}</option>
              {state.teachers.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </Select>
          </div>
          {rows.length ? (
            <WorkspaceTable
              caption={t("classes")}
              headers={[
                t("classes"),
                t("code"),
                t("teacher"),
                t("language"),
                t("currentEnrollment"),
                t("actions"),
              ]}
            >
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-4 py-4">
                    <Link
                      href={href(`/classes/${row.id}`)}
                      className="font-semibold underline underline-offset-4"
                    >
                      {row.name}
                    </Link>
                  </th>
                  <td>
                    <code className="rounded-md bg-[var(--lk-surface-muted)] px-2 py-1 text-xs">
                      {row.code}
                    </code>
                  </td>
                  <td>
                    {state.teachers.find((teacher) => teacher.id === row.teacherId)?.name ??
                      t("unassigned")}
                  </td>
                  <td>
                    {t(
                      row.languageId === 1
                        ? "english"
                        : row.languageId === 2
                          ? "russian"
                          : "kyrgyz",
                    )}
                  </td>
                  <td className="tabular-nums">{row.kidCount}</td>
                  <td>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing(row)}
                      aria-label={`${t("editClass")}: ${row.name}`}
                    >
                      {t("edit")}
                    </Button>
                  </td>
                </tr>
              ))}
            </WorkspaceTable>
          ) : (
            <EmptyState title={t("noResults")} description={t("noResultsLead")} />
          )}
        </WorkspaceSection>
      )}
      <Modal
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={t("editClass")}
        closeLabel={t("close")}
        description={t("demo")}
      >
        {editing && (
          <ClassForm
            key={editing.id}
            classroom={editing}
            onCancel={() => setEditing(null)}
            onDone={() => {
              setNotice(t("saved"));
              setError(false);
              setEditing(null);
            }}
          />
        )}
      </Modal>
      <Modal
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title={t("confirmDelete")}
        description={t("deleteDescription")}
        closeLabel={t("close")}
      >
        <div className="flex flex-wrap gap-3">
          <Button
            variant="danger"
            onClick={() => {
              try {
                if (deleteId !== null) store.deleteClass(actor, deleteId);
                setDeleteId(null);
                router.push(href("/classes"));
              } catch (caught) {
                setNotice(t(workspaceErrorKey(caught)));
                setError(true);
                setDeleteId(null);
              }
            }}
          >
            {t("delete")}
          </Button>
          <Button variant="outline" onClick={() => setDeleteId(null)}>
            {t("cancel")}
          </Button>
        </div>
      </Modal>
      <WorkspaceDemoNote />
    </>
  );
}
