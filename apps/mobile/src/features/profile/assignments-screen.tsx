import type { AssignmentStatus } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, Heading, Screen, Status } from "../../components/ui";
import { mobileApi, useMobileQuery } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import { LoadingCard, ProfileError, ProfileGate, profileStyles as p } from "./components";
import { profileText } from "./copy";
import { assignmentCounts, assignmentState, formatInstant, progressPercent } from "./profile-utils";

const states = ["assigned", "in_progress", "completed", "overdue"] as const;
export default function AssignmentsScreen() {
  const { kid, locale, verified } = useSession();
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | AssignmentStatus>("all");
  const [limit, setLimit] = useState(24);
  const query = useMobileQuery("profile:assignments", mobileApi.assignments, !!kid && verified);
  if (!kid || !verified) return <ProfileGate />;
  const counts = query.data ? assignmentCounts(query.data) : null;
  const rows =
    query.data?.filter(
      (assignment) => filter === "all" || assignmentState(assignment) === filter,
    ) ?? [];
  return (
    <Screen>
      <Heading
        title={profileText(locale, "assignments")}
        subtitle={profileText(locale, "assignmentsLead")}
      />
      <Card>
        <View style={[p.wrap, { justifyContent: "space-around" }]}>
          <View style={p.stat}>
            <Text style={p.statValue}>{query.data?.length ?? "—"}</Text>
            <Text style={p.statLabel}>{profileText(locale, "total")}</Text>
          </View>
          {states.map((state) => (
            <View style={p.stat} key={state}>
              <Text style={[p.statValue, state === "overdue" && { color: colors.danger }]}>
                {counts?.[state] ?? "—"}
              </Text>
              <Text style={p.statLabel}>{profileText(locale, state)}</Text>
            </View>
          ))}
        </View>
      </Card>
      <View accessibilityRole="tablist" style={p.wrap}>
        {(["all", ...states] as const).map((state) => (
          <Pressable
            key={state}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === state }}
            onPress={() => {
              setFilter(state);
              setLimit(24);
            }}
            style={[p.tab, filter === state && p.selectedTab]}
          >
            <Text style={[p.tabText, filter === state && { color: "white" }]}>
              {profileText(locale, state)}
              {query.data ? ` (${state === "all" ? query.data.length : counts?.[state]})` : ""}
            </Text>
          </Pressable>
        ))}
      </View>
      {query.isPending ? (
        <LoadingCard locale={locale} />
      ) : query.isError ? (
        <ProfileError
          error={query.error}
          locale={locale}
          retry={() => {
            void query.refetch();
          }}
        />
      ) : rows.length ? (
        <View style={{ gap: 16 }}>
          {rows.slice(0, limit).map((assignment) => {
            const state = assignmentState(assignment);
            const progress =
              state === "completed"
                ? 100
                : progressPercent(assignment.progress.completed, assignment.progress.total);
            return (
              <Card key={assignment.id}>
                <View style={[p.row, { alignItems: "flex-start" }]}>
                  <Image
                    source={{ uri: assignment.book.coverUrl }}
                    style={s.cover}
                    resizeMode="contain"
                    accessibilityLabel={assignment.book.title}
                  />
                  <View style={{ flex: 1, gap: 10 }}>
                    <Text accessibilityRole="header" style={p.sectionTitle}>
                      {assignment.book.title}
                    </Text>
                    <Text style={p.body}>{assignment.title}</Text>
                    <Text style={p.meta}>
                      {profileText(locale, "from", { name: assignment.assignedByName })}
                    </Text>
                    <Status
                      tone={
                        state === "overdue"
                          ? "error"
                          : state === "completed"
                            ? "success"
                            : "neutral"
                      }
                    >
                      {profileText(locale, state)}
                    </Status>
                  </View>
                </View>
                <View style={p.wrap}>
                  <Text style={[p.meta, state === "overdue" && { color: colors.danger }]}>
                    {assignment.dueDate
                      ? profileText(locale, "due", {
                          date: formatInstant(assignment.dueDate, locale),
                        })
                      : profileText(locale, "noDueDate")}
                  </Text>
                  {assignment.quizRequired && (
                    <Status>{profileText(locale, "quizRequired")}</Status>
                  )}
                </View>
                {progress !== null && (
                  <View style={{ gap: 8 }}>
                    <View
                      accessibilityRole="progressbar"
                      accessibilityValue={{ min: 0, max: 100, now: progress }}
                      accessibilityLabel={profileText(locale, "progress", { percent: progress })}
                      style={s.track}
                    >
                      <View style={[s.fill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={p.meta}>
                      {profileText(locale, "progress", { percent: progress })}
                    </Text>
                  </View>
                )}
                <Button
                  label={profileText(
                    locale,
                    state === "in_progress" ? "continueReading" : "viewBook",
                  )}
                  onPress={() => router.push(`/book/${assignment.book.id}`)}
                />
              </Card>
            );
          })}
        </View>
      ) : (
        <EmptyState
          title={profileText(locale, "noAssignments")}
          description={profileText(locale, "noAssignmentsHint")}
        />
      )}
      {!query.isPending && !query.isError && rows.length > limit && (
        <Button
          label={profileText(locale, "loadMore")}
          variant="secondary"
          onPress={() => setLimit((value) => value + 24)}
        />
      )}
    </Screen>
  );
}
const s = StyleSheet.create({
  cover: { width: 78, height: 110, borderRadius: 10, backgroundColor: colors.paper },
  track: { height: 8, backgroundColor: colors.line, borderRadius: 5, overflow: "hidden" },
  fill: { height: 8, backgroundColor: colors.navy, borderRadius: 5 },
});
