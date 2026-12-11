import type { ReadingLog } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, Card, EmptyState, Heading, Screen } from "../../components/ui";
import { mobileApi, useMobileQuery } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import { LoadingCard, ProfileError, ProfileGate, profileStyles as p } from "./components";
import { profileText } from "./copy";
import { formatInstant, progressPercent, recentBooks } from "./profile-utils";
import { useLibraryFavorites } from "./use-library";

export default function LibraryScreen() {
  const { kid, locale, verified } = useSession();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<"recent" | "favorites" | "downloaded">("recent");
  const [limit, setLimit] = useState(24);
  const favorites = useLibraryFavorites();
  const logs = useMobileQuery("reading:logs", mobileApi.logs, !!kid && verified);
  if (!kid || !verified) return <ProfileGate />;
  const recent = recentBooks(logs.data ?? []);
  const rows =
    tab === "recent"
      ? recent.map((log) => ({ id: log.bookId, log }))
      : favorites.ids.map((id) => ({ id, log: recent.find((log) => log.bookId === id) }));
  const loading = tab === "recent" ? logs.isPending : favorites.loading;
  const error = tab === "recent" ? logs.error : favorites.error;
  return (
    <Screen>
      <Heading
        title={profileText(locale, "library")}
        subtitle={profileText(locale, "libraryLead")}
      />
      <View accessibilityRole="tablist" style={p.wrap}>
        {(["recent", "favorites", "downloaded"] as const).map((key) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
            onPress={() => {
              setTab(key);
              setLimit(24);
            }}
            style={[p.tab, tab === key && p.selectedTab, { flexGrow: 1 }]}
          >
            <Text style={[p.tabText, tab === key && { color: "white" }]}>
              {profileText(locale, key)}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === "downloaded" ? (
        <EmptyState
          title={profileText(locale, "downloadsUnavailable")}
          description={profileText(locale, "downloadsHint")}
          actionLabel={profileText(locale, "browse")}
          onAction={() => router.push("/home")}
        />
      ) : (
        <>
          {tab === "favorites" && (
            <Text style={p.white}>{profileText(locale, "favoriteHint")}</Text>
          )}
          {loading ? (
            <LoadingCard locale={locale} />
          ) : error ? (
            <ProfileError
              error={error}
              locale={locale}
              retry={
                tab === "recent"
                  ? () => {
                      void logs.refetch();
                    }
                  : favorites.refresh
              }
            />
          ) : rows.length ? (
            <View style={s.grid}>
              {rows.slice(0, limit).map(({ id, log }) => (
                <View
                  key={id}
                  style={{
                    width:
                      width < 360 ? "100%" : width >= 1000 ? "23%" : width >= 700 ? "31%" : "47%",
                  }}
                >
                  <LibraryBookCard id={id} log={log} favorites={favorites} />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title={profileText(locale, tab === "recent" ? "noReadings" : "noFavorites")}
              description={profileText(
                locale,
                tab === "recent" ? "noReadingsHint" : "noFavoritesHint",
              )}
              actionLabel={profileText(locale, "browse")}
              onAction={() => router.push("/home")}
            />
          )}
          {!loading && !error && rows.length > limit && (
            <Button
              label={profileText(locale, "loadMore")}
              variant="secondary"
              onPress={() => setLimit((value) => value + 24)}
            />
          )}
          {tab === "recent" && favorites.error != null && (
            <ProfileError error={favorites.error} locale={locale} retry={favorites.refresh} />
          )}
        </>
      )}
    </Screen>
  );
}
function LibraryBookCard({
  id,
  log,
  favorites,
}: { id: number; log?: ReadingLog; favorites: ReturnType<typeof useLibraryFavorites> }) {
  const locale = useSession((state) => state.locale);
  const router = useRouter();
  const book = useMobileQuery(`book:${id}`, () => mobileApi.book(id));
  const title = book.data?.title ?? log?.title;
  const cover = book.data?.coverUrl ?? log?.coverUrl;
  const percent = log?.completed
    ? 100
    : book.data && log
      ? progressPercent(log.pagesRead, book.data.pageCount)
      : null;
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <Card style={{ height: "100%", padding: 14, gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${profileText(locale, "viewBook")}${title ? `: ${title}` : ""}`}
        onPress={() => router.push(`/book/${id}`)}
        style={{ gap: 12 }}
      >
        {cover && broken !== cover ? (
          <Image
            source={{ uri: cover }}
            onError={() => setBroken(cover)}
            style={s.cover}
            resizeMode="contain"
            accessibilityLabel={title}
          />
        ) : (
          <View style={[s.cover, s.coverFallback]}>
            <Text style={p.cardTitle}>{profileText(locale, "book")}</Text>
          </View>
        )}
        <Text style={p.cardTitle}>
          {title ?? profileText(locale, book.isPending ? "loading" : "unavailable")}
        </Text>
      </Pressable>
      {percent !== null && (
        <View style={{ gap: 7 }}>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            accessibilityLabel={profileText(locale, "progress", { percent })}
            style={s.track}
          >
            <View style={[s.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={p.meta}>{profileText(locale, "progress", { percent })}</Text>
        </View>
      )}
      {log && (
        <>
          <Text style={p.meta}>{formatInstant(log.startedAt, locale)}</Text>
          {percent === null && (
            <Text style={p.meta}>{profileText(locale, "pages", { count: log.pagesRead })}</Text>
          )}
        </>
      )}
      {book.isError && (
        <Text accessibilityRole="alert" style={p.meta}>
          {profileText(locale, "unavailable")}
        </Text>
      )}
      <View style={{ flex: 1 }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${profileText(locale, favorites.isFavorite(id) ? "favoriteRemove" : "favoriteAdd")}${title ? `: ${title}` : ""}`}
        accessibilityState={{
          selected: favorites.isFavorite(id),
          disabled: favorites.loading || favorites.pending,
        }}
        disabled={favorites.loading || favorites.pending}
        onPress={() => {
          void favorites.toggle(id);
        }}
        style={[s.favorite, (favorites.loading || favorites.pending) && { opacity: 0.4 }]}
      >
        <Text style={{ fontSize: 25, color: colors.navy }}>
          {favorites.isFavorite(id) ? "♥" : "♡"}
        </Text>
        <Text style={[p.meta, { flex: 1 }]}>
          {profileText(locale, favorites.isFavorite(id) ? "favoriteRemove" : "favoriteAdd")}
        </Text>
      </Pressable>
      {book.isError && (
        <Button
          variant="secondary"
          label={profileText(locale, "retry")}
          onPress={() => {
            void book.refetch();
          }}
        />
      )}
    </Card>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, alignItems: "stretch" },
  cover: { height: 190, width: "100%", backgroundColor: colors.paper, borderRadius: 12 },
  coverFallback: { alignItems: "center", justifyContent: "center" },
  track: { height: 7, borderRadius: 5, backgroundColor: colors.line, overflow: "hidden" },
  fill: { height: 7, borderRadius: 5, backgroundColor: colors.navy },
  favorite: {
    minHeight: 48,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: colors.paper,
    padding: 8,
    borderRadius: 14,
  },
});
