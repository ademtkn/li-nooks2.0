"use client";

import { useI18n } from "@/i18n/client";
import { AdultApiError, adultApi } from "@/lib/adult-api-client";
import { createReportsApi, reportInput } from "@/lib/reports-api";
import type { WorkspaceRole } from "@/lib/workspace-store";
import {
  type ClassRoom,
  type ExportJob,
  LoginRequest,
  type ReportResult,
} from "@linooks/contracts";
import { Button, EmptyState, Input, Select, StatCard } from "@linooks/ui/components";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  WorkspaceTable,
  useWorkspaceText,
} from "./shared-ui";

const copy = {
  en: {
    lead: "Reading activity from the API. Scope follows your account's real classes and school.",
    login: "Connect your teacher or school API account",
    username: "Username",
    password: "Password",
    connect: "Connect",
    disconnect: "Disconnect",
    scope: "Class",
    all: "All authorized classes",
    scopeHint: "Classes come from your API account and show actual active enrollment counts.",
    load: "Load report",
    loading: "Loading…",
    invalid: "Check the class ID and date range (maximum 366 days).",
    failed: "The API request failed. Check your connection and try again.",
    forbidden: "This account or class is outside this panel's authorized scope.",
    session: "Your session ended. Connect again.",
    wait: "Export is being prepared…",
    exportFailed: "Export failed. Start a new export to retry.",
    download: "Download CSV",
    refresh: "Refresh export link / status",
    coins: "Coins earned",
    utc: "Date ranges and day/week/month groups use UTC. Empty results mean no recorded activity in this scope.",
    api: "Live API",
  },
  ru: {
    lead: "Данные чтения из API. Доступ определяется реальными классами и школой вашей учётной записи.",
    login: "Подключите аккаунт учителя или школы",
    username: "Имя пользователя",
    password: "Пароль",
    connect: "Подключить",
    disconnect: "Отключить",
    scope: "Класс",
    all: "Все доступные классы",
    scopeHint: "Классы загружаются из API. Число учеников соответствует активным записям.",
    load: "Построить отчёт",
    loading: "Загрузка…",
    invalid: "Проверьте ID класса и период (не более 366 дней).",
    failed: "Ошибка API. Проверьте соединение и повторите попытку.",
    forbidden: "Этот аккаунт или класс вне доступной области кабинета.",
    session: "Сессия завершена. Подключитесь снова.",
    wait: "Экспорт готовится…",
    exportFailed: "Экспорт не удался. Создайте новый экспорт.",
    download: "Скачать CSV",
    refresh: "Обновить ссылку / статус",
    coins: "Заработано монет",
    utc: "Периоды и группировка по дням, неделям и месяцам используют UTC. Пустой результат означает отсутствие записанной активности.",
    api: "Данные API",
  },
  ky: {
    lead: "APIдеги окуу аракети. Мүмкүнчүлүк аккаунтуңуздун чыныгы класстары жана мектеби менен чектелет.",
    login: "Мугалим же мектеп API аккаунтун туташтырыңыз",
    username: "Колдонуучу аты",
    password: "Сырсөз",
    connect: "Туташтыруу",
    disconnect: "Ажыратуу",
    scope: "Класс",
    all: "Уруксат берилген бардык класстар",
    scopeHint:
      "Класстар API аккаунтуңуздан алынат. Окуучулардын саны активдүү каттоолорго туура келет.",
    load: "Отчёт түзүү",
    loading: "Жүктөлүүдө…",
    invalid: "Класстын IDсин жана мезгилди текшериңиз (366 күнгө чейин).",
    failed: "API катасы. Байланышты текшерип, кайра аракет кылыңыз.",
    forbidden: "Бул аккаунт же класс панелдин уруксат берилген чегинен тышкары.",
    session: "Сеанс аяктады. Кайра туташтырыңыз.",
    wait: "Экспорт даярдалууда…",
    exportFailed: "Экспорт ишке ашкан жок. Жаңы экспорт түзүңүз.",
    download: "CSV жүктөө",
    refresh: "Шилтемени / абалды жаңылоо",
    coins: "Табылган тыйындар",
    utc: "Мезгил жана күн/апта/ай топтору UTC боюнча. Бош жыйынтык бул чекте аракет катталбаганын билдирет.",
    api: "API маалыматтары",
  },
} as const;
const metricLabels = {
  books_read: "books",
  listen_minutes: "minutes",
  pages_read: "pages",
  quizzes_taken: "quizzes",
  avg_quiz_score: "score",
  active_kids: "active",
} as const;
const keys = [
  "books_read",
  "listen_minutes",
  "pages_read",
  "quizzes_taken",
  "avg_quiz_score",
  "coins_earned",
  "active_kids",
] as const;
const api = createReportsApi(adultApi.request);

export function ApiWorkspaceReports({ role }: { role: WorkspaceRole }) {
  const { locale } = useI18n();
  const c = copy[locale];
  const t = useWorkspaceText();
  const snapshot = useSyncExternalStore(
    adultApi.subscribe,
    adultApi.getSnapshot,
    adultApi.getServerSnapshot,
  );
  const permitted = snapshot.user?.role === role;
  const [preset, setPreset] = useState<"today" | "week" | "month" | "custom">("month");
  const [groupBy, setGroupBy] = useState<"day" | "week" | "month">("day");
  const [classId, setClassId] = useState("");
  const [classesSnapshot, setClassesSnapshot] = useState<{
    revision: number;
    rows: ClassRoom[];
  } | null>(null);
  const [classesLoading, setClassesLoading] = useState(false);
  const classRows = classesSnapshot?.revision === snapshot.revision ? classesSnapshot.rows : [];
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [reportSnapshot, setReportSnapshot] = useState<{
    revision: number;
    result: ReportResult;
  } | null>(null);
  const [jobSnapshot, setJobSnapshot] = useState<{ revision: number; result: ExportJob } | null>(
    null,
  );
  // Hide previous-account data during the render itself, before passive effects run.
  const report = reportSnapshot?.revision === snapshot.revision ? reportSnapshot.result : null;
  const job = jobSnapshot?.revision === snapshot.revision ? jobSnapshot.result : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sequence = useRef(0);
  const current = (revision: number, token: number) =>
    adultApi.getSnapshot().revision === revision && sequence.current === token;
  const message = useCallback(
    (caught: unknown) =>
      caught instanceof AdultApiError && caught.code === "FORBIDDEN"
        ? c.forbidden
        : caught instanceof AdultApiError && caught.code === "UNAUTHENTICATED"
          ? c.session
          : c.failed,
    [c],
  );
  useEffect(() => {
    if (adultApi.getSnapshot().revision !== snapshot.revision) return;
    sequence.current += 1;
    setReportSnapshot(null);
    setJobSnapshot(null);
    setBusy(false);
    setError("");
    setClassId("");
    setClassesSnapshot(null);
  }, [snapshot.revision]);
  useEffect(
    () => () => {
      sequence.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (!permitted) return;
    let cancelled = false;
    const revision = snapshot.revision;
    setClassesLoading(true);
    void api
      .classes(locale)
      .then((rows) => {
        if (!cancelled && adultApi.getSnapshot().revision === revision)
          setClassesSnapshot({ revision, rows });
      })
      .catch((caught) => {
        if (!cancelled && adultApi.getSnapshot().revision === revision) setError(message(caught));
      })
      .finally(() => {
        if (!cancelled && adultApi.getSnapshot().revision === revision) setClassesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [permitted, snapshot.revision, locale, message]);

  useEffect(() => {
    if (!job || !permitted || !["queued", "processing"].includes(job.status)) return;
    let cancelled = false;
    const revision = snapshot.revision;
    const timer = setTimeout(() => {
      void api
        .status(job.jobId, locale)
        .then((result) => {
          if (!cancelled && adultApi.getSnapshot().revision === revision)
            setJobSnapshot({ revision, result });
        })
        .catch((caught) => {
          if (!cancelled && adultApi.getSnapshot().revision === revision) setError(message(caught));
        });
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job, permitted, snapshot.revision, locale, message]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const input = LoginRequest.safeParse({
        username: data.get("username"),
        password: data.get("password"),
      });
      if (!input.success) {
        setError(c.invalid);
        return;
      }
      await adultApi.signIn(input.data, locale);
      if (adultApi.getSnapshot().user?.role !== role) setError(c.forbidden);
    } catch (caught) {
      setError(message(caught));
    } finally {
      form.reset();
      setBusy(false);
    }
  }
  async function run(exporting = false) {
    let input: ReturnType<typeof reportInput>;
    try {
      input = reportInput({ preset, from, to, groupBy, classId });
    } catch {
      setError(c.invalid);
      return;
    }
    const revision = snapshot.revision;
    const token = ++sequence.current;
    setBusy(true);
    setError("");
    if (!exporting) setReportSnapshot(null);
    try {
      if (exporting) {
        const result = await api.export(input, locale);
        if (current(revision, token)) setJobSnapshot({ revision, result });
      } else {
        const result = await api.generate(input, locale);
        if (current(revision, token)) setReportSnapshot({ revision, result });
      }
    } catch (caught) {
      if (current(revision, token)) setError(message(caught));
    } finally {
      if (current(revision, token)) setBusy(false);
    }
  }
  async function refreshExport() {
    if (!job) return;
    const revision = snapshot.revision;
    const token = ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const result = await api.status(job.jobId, locale);
      if (current(revision, token)) setJobSnapshot({ revision, result });
    } catch (caught) {
      if (current(revision, token)) setError(message(caught));
    } finally {
      if (current(revision, token)) setBusy(false);
    }
  }
  const metricLabel = (key: (typeof keys)[number]) =>
    key === "coins_earned" ? c.coins : t(metricLabels[key]);
  return (
    <>
      <WorkspaceHeading
        title={t("reports")}
        description={c.lead}
        actions={
          permitted ? (
            <Button variant="outline" disabled={busy} onClick={() => void run(true)}>
              {t("exportCsv")}
            </Button>
          ) : undefined
        }
      />
      <div className="mb-5">
        <WorkspaceNotice>
          {c.api}
          {snapshot.user ? ` · ${snapshot.user.name}` : ""}
        </WorkspaceNotice>
      </div>
      {!permitted ? (
        <WorkspaceSection title={c.login}>
          {snapshot.expired && (
            <div className="mb-4">
              <WorkspaceNotice error>{c.session}</WorkspaceNotice>
            </div>
          )}
          {snapshot.user && (
            <div className="mb-4">
              <WorkspaceNotice error>{c.forbidden}</WorkspaceNotice>
            </div>
          )}
          <form method="post" onSubmit={login} className="grid max-w-xl gap-4 sm:grid-cols-2">
            <Input
              label={c.username}
              name="username"
              autoComplete="username"
              minLength={2}
              maxLength={64}
              required
            />
            <Input
              label={c.password}
              name="password"
              type="password"
              autoComplete="current-password"
              minLength={8}
              maxLength={128}
              required
            />
            <Button type="submit" disabled={busy}>
              {busy ? c.loading : c.connect}
            </Button>
          </form>
        </WorkspaceSection>
      ) : (
        <>
          <div className="mb-5">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                void adultApi.signOut(locale).catch((caught) => setError(message(caught)));
              }}
            >
              {c.disconnect}
            </Button>
          </div>
          <WorkspaceSection title={t("period")}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void run();
              }}
              className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <Select
                label={t("period")}
                value={preset}
                onChange={(event) => setPreset(event.target.value as typeof preset)}
              >
                <option value="today">{t("today")}</option>
                <option value="week">{t("week")}</option>
                <option value="month">{t("month")}</option>
                <option value="custom">{t("custom")}</option>
              </Select>
              <Select
                label={t("grouping")}
                value={groupBy}
                onChange={(event) => setGroupBy(event.target.value as typeof groupBy)}
              >
                <option value="day">{t("daily")}</option>
                <option value="week">{t("week")}</option>
                <option value="month">{t("month")}</option>
              </Select>
              <Select
                label={c.scope}
                value={classId}
                disabled={classesLoading || busy}
                onChange={(event) => setClassId(event.target.value)}
              >
                <option value="">{classesLoading ? c.loading : c.all}</option>
                {classRows.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name} · {row.kidCount}
                  </option>
                ))}
              </Select>
              <Button type="submit" disabled={busy || classesLoading}>
                {busy ? c.loading : c.load}
              </Button>
              {preset === "custom" && (
                <>
                  <Input
                    label={t("from")}
                    type="date"
                    required
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                  <Input
                    label={t("to")}
                    type="date"
                    required
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                  />
                </>
              )}
            </form>
            <p className="mt-4 text-xs leading-6 text-[var(--lk-muted)]">
              {c.scopeHint} {c.utc}
            </p>
          </WorkspaceSection>
          {report && (
            <>
              <p className="mt-4 text-xs text-[var(--lk-muted)]">
                {report.period.from.slice(0, 10)} — {report.period.to.slice(0, 10)}
              </p>
              <div className="my-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {keys.map((key) => (
                  <StatCard
                    key={key}
                    label={metricLabel(key)}
                    value={
                      key === "avg_quiz_score"
                        ? `${report.totals[key] ?? 0}%`
                        : (report.totals[key] ?? 0)
                    }
                  />
                ))}
              </div>
              <WorkspaceSection title={t("reportTitle")}>
                {report.rows.length ? (
                  <WorkspaceTable
                    caption={t("reportTitle")}
                    headers={[t("grouping"), ...keys.map(metricLabel)]}
                  >
                    {report.rows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row" className="whitespace-nowrap px-4 py-4 font-semibold">
                          {row.label}
                        </th>
                        {keys.map((key) => (
                          <td key={key} className="tabular-nums">
                            {row.values[key] ?? 0}
                            {key === "avg_quiz_score" ? "%" : ""}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </WorkspaceTable>
                ) : (
                  <EmptyState title={t("noActivity")} description={t("noActivityLead")} />
                )}
              </WorkspaceSection>
            </>
          )}
          {job && (
            <div className="mt-5 space-y-3">
              <WorkspaceNotice error={job.status === "failed"}>
                {job.status === "failed"
                  ? c.exportFailed
                  : job.status === "ready"
                    ? t("exportReady")
                    : c.wait}
              </WorkspaceNotice>
              <div className="flex flex-wrap gap-3">
                {job.status === "ready" && job.downloadUrl && (
                  <a
                    href={job.downloadUrl}
                    className="inline-flex min-h-12 items-center rounded-xl bg-[var(--lk-primary)] px-5 font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lk-focus)]"
                  >
                    {c.download}
                  </a>
                )}
                <Button variant="outline" disabled={busy} onClick={() => void refreshExport()}>
                  {c.refresh}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {error && (
        <div className="mt-5">
          <WorkspaceNotice error>{error}</WorkspaceNotice>
        </div>
      )}
    </>
  );
}
