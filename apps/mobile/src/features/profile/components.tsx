import type { Locale, ReadingLog } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, Screen } from "../../components/ui";
import { mobileApi } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import { profileText } from "./copy";
import { formatDuration, formatInstant, profileErrorKey } from "./profile-utils";

export function ProfileGate() {
  const locale = useSession((state) => state.locale);
  const router = useRouter();
  return (
    <Screen>
      <EmptyState
        title={profileText(locale, "chooseProfile")}
        description={profileText(locale, "chooseProfileHint")}
        actionLabel={profileText(locale, "chooseProfile")}
        onAction={() => {
          mobileApi.switchProfile();
          router.replace("/profiles");
        }}
      />
    </Screen>
  );
}
export function LoadingCard({ locale }: { locale: Locale }) {
  return (
    <Card>
      <View style={profileStyles.row}>
        <ActivityIndicator
          accessibilityLabel={profileText(locale, "loading")}
          color={colors.navy}
        />
        <Text style={profileStyles.body}>{profileText(locale, "loading")}</Text>
      </View>
    </Card>
  );
}
export function ProfileError({
  error,
  retry,
  locale,
}: { error: unknown; retry: () => void; locale: Locale }) {
  const key = profileErrorKey(error);
  const router = useRouter();
  return (
    <EmptyState
      title={profileText(locale, key)}
      description={profileText(locale, `${key}Hint`)}
      actionLabel={profileText(locale, key === "sessionExpired" ? "chooseProfile" : "retry")}
      onAction={
        key === "sessionExpired"
          ? () => {
              mobileApi.switchProfile();
              router.replace("/profiles");
            }
          : retry
      }
    />
  );
}
export function ReadingRows({ logs, locale }: { logs: ReadingLog[]; locale: Locale }) {
  const router = useRouter();
  return (
    <View style={{ gap: 12 }}>
      {logs.map((log) => (
        <Pressable
          key={log.id}
          accessibilityRole="button"
          accessibilityLabel={`${profileText(locale, "viewBook")}: ${log.title}`}
          onPress={() => router.push(`/book/${log.bookId}`)}
          style={({ pressed }) => [profileStyles.readingRow, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Image
            source={{ uri: log.coverUrl }}
            style={profileStyles.cover}
            resizeMode="contain"
            accessibilityLabel={log.title}
          />
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={profileStyles.cardTitle}>{log.title}</Text>
            <Text style={profileStyles.meta}>
              {formatInstant(log.startedAt, locale)} ·{" "}
              {profileText(locale, log.mode === "read" ? "read" : "listen")}
            </Text>
            <View style={profileStyles.wrap}>
              <Text style={profileStyles.meta}>{formatDuration(log.secondsSpent, locale)}</Text>
              <Text style={profileStyles.meta}>
                {profileText(locale, "pages", { count: log.pagesRead })}
              </Text>
            </View>
          </View>
          <Text style={profileStyles.chevron} accessible={false}>
            ›
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export const profileStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  sectionTitle: { color: colors.navy, fontSize: 22, fontWeight: "800" },
  cardTitle: { color: colors.navy, fontSize: 17, lineHeight: 24, fontWeight: "800" },
  body: { color: colors.text, fontSize: 16, lineHeight: 25 },
  meta: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  white: { color: "white", fontSize: 16, lineHeight: 24 },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.paper,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  readingRow: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  cover: { width: 52, height: 72, borderRadius: 6, backgroundColor: colors.paper },
  chevron: { fontSize: 30, color: colors.navy },
  stat: { flex: 1, minWidth: 90, alignItems: "center", gap: 8, padding: 12 },
  statValue: { fontSize: 29, fontWeight: "800", color: colors.navy },
  statLabel: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  selectedTab: { backgroundColor: colors.navy, borderColor: colors.navy },
  tab: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: { color: colors.navy, fontWeight: "800", fontSize: 14 },
});
export function BackButton({
  onPress,
  locale,
  disabled = false,
}: { onPress: () => void; locale: Locale; disabled?: boolean }) {
  return (
    <Button
      label={profileText(locale, "back")}
      onPress={onPress}
      variant="secondary"
      disabled={disabled}
    />
  );
}
