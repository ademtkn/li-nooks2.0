import type { BadgeAward } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { BadgeDetails } from "../../components/profile-widgets";
import { Avatar, Button, Card, EmptyState, Heading, Screen, Status } from "../../components/ui";
import { mobileApi, useMobileQuery } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import {
  LoadingCard,
  ProfileError,
  ProfileGate,
  ReadingRows,
  profileStyles as p,
} from "./components";
import { profileText } from "./copy";
import { dateLocale, readingHours } from "./profile-utils";

export default function ProfileScreen() {
  const { kid, locale, epoch, verified } = useSession();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const enabled = !!kid && verified;
  const stats = useMobileQuery("profile:stats", mobileApi.stats, enabled);
  const logs = useMobileQuery("reading:logs", mobileApi.logs, enabled);
  const badges = useMobileQuery("profile:badges", mobileApi.badges, enabled);
  const [detail, setDetail] = useState<{ epoch: number; award: BadgeAward } | null>(null);
  if (!kid || !verified) return <ProfileGate />;
  const number = new Intl.NumberFormat(dateLocale(locale), { maximumFractionDigits: 1 });
  const hours = logs.data ? number.format(readingHours(logs.data)) : "—";
  const statsRows = [
    {
      label: profileText(locale, "booksFinished"),
      value: stats.data ? number.format(stats.data.booksRead + stats.data.booksListened) : "—",
    },
    { label: profileText(locale, "hoursRead"), value: hours },
    {
      label: profileText(locale, "pagesFlipped"),
      value: stats.data ? number.format(stats.data.pagesRead) : "—",
    },
  ];
  return (
    <Screen>
      <Heading
        title={profileText(locale, "profile")}
        subtitle={profileText(locale, "profileLead")}
        action={
          <Button
            label={profileText(locale, "switchProfile")}
            variant="secondary"
            onPress={() => {
              mobileApi.switchProfile();
              router.replace("/profiles");
            }}
          />
        }
      />
      <View style={{ flexDirection: width >= 760 ? "row" : "column", gap: 20 }}>
        <Card style={[s.identity, width >= 760 && { width: 280 }]}>
          <Avatar uri={kid.avatarUrl} name={kid.name} size={136} />
          <Text accessibilityRole="header" style={s.name}>
            {kid.name}
          </Text>
          <Status>
            {profileText(locale, "level")} {kid.levelCode}
          </Status>
          <Button label={profileText(locale, "customize")} onPress={() => router.push("/avatar")} />
        </Card>
        <View style={{ flex: 1, gap: 20 }}>
          <Card>
            <View style={[p.wrap, { justifyContent: "space-around" }]}>
              {statsRows.map((row) => (
                <View key={row.label} style={p.stat}>
                  <Text style={p.statValue}>{row.value}</Text>
                  <Text style={p.statLabel}>{row.label}</Text>
                </View>
              ))}
            </View>
            <View style={[p.wrap, { justifyContent: "center" }]}>
              <Status>
                {profileText(locale, "coins")}: {number.format(kid.coins)}
              </Status>
              <Status>
                {profileText(locale, "streak")}: {number.format(kid.streakDays)}
              </Status>
            </View>
          </Card>
          <Card>
            <Text style={p.sectionTitle}>
              {profileText(locale, kid.classCode ? "classConnected" : "noClass")}
            </Text>
            {kid.classCode ? (
              <>
                <Text style={p.meta}>{profileText(locale, "classCode")}</Text>
                <Text selectable style={s.code}>
                  {kid.classCode}
                </Text>
              </>
            ) : (
              <Text style={p.meta}>{profileText(locale, "noClassHint")}</Text>
            )}
          </Card>
        </View>
      </View>
      {(stats.isError || logs.isError) && (
        <ProfileError
          locale={locale}
          error={stats.error ?? logs.error}
          retry={() => {
            void stats.refetch();
            void logs.refetch();
          }}
        />
      )}
      <Card>
        <Text accessibilityRole="header" style={p.sectionTitle}>
          {profileText(locale, "earnedBadges")}
        </Text>
        {badges.isPending ? (
          <LoadingCard locale={locale} />
        ) : badges.isError ? (
          <ProfileError
            error={badges.error}
            retry={() => {
              void badges.refetch();
            }}
            locale={locale}
          />
        ) : !badges.data?.length ? (
          <EmptyState
            title={profileText(locale, "noBadges")}
            description={profileText(locale, "noBadgesHint")}
          />
        ) : (
          <View style={s.badges}>
            {badges.data.map((award) => (
              <Pressable
                key={award.badge.id}
                accessibilityRole="button"
                accessibilityLabel={award.badge.title}
                onPress={() => setDetail({ epoch, award })}
                style={({ pressed }) => [s.badge, { opacity: pressed ? 0.75 : 1 }]}
              >
                <Image
                  source={{ uri: award.badge.iconUrl }}
                  style={s.badgeImage}
                  resizeMode="contain"
                  accessible={false}
                />
                <Text style={[p.cardTitle, { textAlign: "center", fontSize: 14 }]}>
                  {award.badge.title}
                </Text>
                <Status tone="success">{profileText(locale, "owned")}</Status>
              </Pressable>
            ))}
          </View>
        )}
      </Card>
      <Card>
        <View style={[p.wrap, { justifyContent: "space-between" }]}>
          <Text accessibilityRole="header" style={p.sectionTitle}>
            {profileText(locale, "readingLog")}
          </Text>
          <Button
            label={profileText(locale, "viewLog")}
            variant="secondary"
            onPress={() => router.push("/reading-log")}
          />
        </View>
        {logs.isPending ? (
          <LoadingCard locale={locale} />
        ) : logs.isError ? (
          <ProfileError
            error={logs.error}
            retry={() => {
              void logs.refetch();
            }}
            locale={locale}
          />
        ) : logs.data?.length ? (
          <ReadingRows
            logs={[...logs.data].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 5)}
            locale={locale}
          />
        ) : (
          <EmptyState
            title={profileText(locale, "noReadings")}
            description={profileText(locale, "noReadingsHint")}
            actionLabel={profileText(locale, "browse")}
            onAction={() => router.push("/home")}
          />
        )}
      </Card>
      <BadgeDetails
        award={detail?.epoch === epoch ? detail.award : null}
        locale={locale}
        onClose={() => setDetail(null)}
      />
    </Screen>
  );
}
const s = StyleSheet.create({
  identity: { alignItems: "center", gap: 16 },
  name: { fontSize: 28, fontWeight: "800", color: colors.navy, textAlign: "center" },
  code: { fontSize: 28, fontWeight: "800", letterSpacing: 2, color: colors.navy },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  badge: {
    width: 140,
    padding: 10,
    alignItems: "center",
    gap: 10,
    minHeight: 178,
    borderRadius: 18,
    backgroundColor: colors.paper,
  },
  badgeImage: { width: 88, height: 88 },
});
