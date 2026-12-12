import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, Card, EmptyState, Screen, Status } from "../../../src/components/ui";
import { useLibraryFavorites } from "../../../src/features/profile/use-library";
import { readingCopy } from "../../../src/features/reading/copy";
import { readingResume, routeBookId } from "../../../src/features/reading/flow";
import { createAttemptKey, mobileApi, useMobileQuery } from "../../../src/lib/mobile-api";
import { useSession } from "../../../src/store/session";
import { colors } from "../../../src/theme";

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookId = routeBookId(id);
  const router = useRouter();
  const { kid, locale, verified } = useSession();
  const copy = readingCopy(locale);
  const { width } = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const favorites = useLibraryFavorites();
  const query = useMobileQuery(
    `reading-book-${bookId}`,
    () => mobileApi.book(bookId ?? 0),
    Boolean(kid && bookId),
  );
  const logs = useMobileQuery("reading:logs", mobileApi.logs, Boolean(kid && verified));
  useFocusEffect(
    useCallback(() => {
      if (kid && verified) void logs.refetch();
    }, [kid, verified, logs.refetch]),
  );
  if (!kid)
    return (
      <Screen>
        <EmptyState
          title={copy.profileRequired}
          actionLabel={copy.chooseProfile}
          onAction={() => router.replace("/profiles")}
        />
      </Screen>
    );
  if (!bookId || query.isError)
    return (
      <Screen>
        <EmptyState
          title={copy.unavailable}
          description={copy.error}
          actionLabel={copy.back}
          onAction={() => router.back()}
        />
      </Screen>
    );
  if (!query.data)
    return (
      <Screen>
        <Text style={{ color: "white" }}>{copy.loading}</Text>
      </Screen>
    );
  const book = query.data;
  const reading = readingResume(logs.data ?? [], book.id, "read");
  const listening = readingResume(logs.data ?? [], book.id, "listen");
  return (
    <Screen>
      <View style={{ alignSelf: "flex-start" }}>
        <Button label={`‹ ${copy.back}`} variant="secondary" onPress={() => router.back()} />
      </View>
      <View
        style={[styles.layout, width >= 740 && { flexDirection: "row", alignItems: "flex-start" }]}
      >
        <View style={[styles.coverArea, width >= 740 && { width: "40%" }]}>
          {failed ? (
            <Card>
              <Text style={styles.bookTitle}>{book.title}</Text>
            </Card>
          ) : (
            <Image
              source={{ uri: book.coverUrl }}
              resizeMode="contain"
              onError={() => setFailed(true)}
              style={styles.cover}
              accessibilityLabel={book.title}
            />
          )}
        </View>
        <View style={{ flex: 1, gap: 16 }}>
          <Card>
            <Text accessibilityRole="header" style={styles.bookTitle}>
              {book.title}
            </Text>
            {book.author && <Text style={styles.meta}>{book.author.name}</Text>}
            <Text style={styles.meta}>
              {[book.publisher, book.year].filter(Boolean).join(" · ")}
            </Text>
            <View style={styles.tags}>
              <Status>{book.languageCode.toUpperCase()}</Status>
              <Status>{book.levelCode}</Status>
              <Status>{book.ageRating}</Status>
              <Status>
                {book.pageCount} {copy.pages}
              </Status>
              <Status>
                {book.readMinutes} {copy.minutes}
              </Status>
            </View>
            {book.description && (
              <Text style={styles.description}>
                {book.description[locale] ||
                  book.description.en ||
                  book.description.ky ||
                  book.description.ru}
              </Text>
            )}
            {book.hasQuiz && (
              <Status tone="success">
                {copy.quizInfo} · {book.quiz?.questionCount ?? ""} {copy.questions}
              </Status>
            )}
            <Button
              label={reading ? copy.continueReading : copy.read}
              disabled={logs.isPending || logs.isFetching || logs.isError}
              onPress={() =>
                router.push({
                  pathname: "/reader/[id]",
                  params: { id: String(book.id), mode: "read", visit: createAttemptKey() },
                })
              }
            />
            <Button
              label={listening ? copy.continueListening : copy.listen}
              variant="secondary"
              disabled={!book.hasAudio || logs.isPending || logs.isFetching || logs.isError}
              onPress={() =>
                router.push({
                  pathname: "/reader/[id]",
                  params: { id: String(book.id), mode: "listen", visit: createAttemptKey() },
                })
              }
            />
            {!book.hasAudio && <Text style={styles.meta}>{copy.audioNone}</Text>}
            {logs.isPending && <Text style={styles.meta}>{copy.loading}</Text>}
            {logs.isError && (
              <EmptyState
                title={copy.error}
                actionLabel={copy.retry}
                onAction={() => void logs.refetch()}
              />
            )}
          </Card>
        </View>
      </View>
      <Card>
        <Button
          label={favorites.isFavorite(book.id) ? `♥ ${copy.unfavorite}` : `♡ ${copy.favorite}`}
          variant="secondary"
          disabled={favorites.loading || favorites.pending}
          onPress={() => {
            void favorites.toggle(book.id);
          }}
        />
        {Boolean(favorites.error) && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {copy.error}
          </Text>
        )}
      </Card>
    </Screen>
  );
}
const styles = StyleSheet.create({
  layout: { gap: 24 },
  coverArea: { width: "100%", alignItems: "center" },
  cover: { width: "100%", height: 340, borderRadius: 20 },
  bookTitle: { color: colors.navy, fontSize: 28, fontWeight: "800", lineHeight: 36 },
  meta: { color: colors.muted, fontSize: 15 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  description: { fontSize: 17, lineHeight: 27, color: colors.navy },
});
