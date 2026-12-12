import type { BookSummary } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import { readingCopy } from "./copy";

export function BookTile({ book, width = 144 }: { book: BookSummary; width?: number }) {
  const router = useRouter();
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={book.title}
      onPress={() => router.push(`/book/${book.id}`)}
      style={({ pressed }) => [styles.tile, { width, opacity: pressed ? 0.75 : 1 }]}
    >
      {failed === book.coverUrl ? (
        <View style={styles.coverFallback}>
          <Text style={styles.fallbackText}>{book.title}</Text>
        </View>
      ) : (
        <Image
          source={{ uri: book.coverUrl }}
          style={styles.cover}
          resizeMode="cover"
          onError={() => setFailed(book.coverUrl)}
          accessible={false}
        />
      )}
      <Text numberOfLines={2} style={styles.title}>
        {book.title}
      </Text>
      <Text style={styles.meta}>
        {book.languageCode.toUpperCase()} · {book.levelCode}
      </Text>
    </Pressable>
  );
}

export function BookRail({
  title,
  books,
  onMore,
}: { title: string; books: BookSummary[]; onMore?: () => void }) {
  const copy = readingCopy(useSession((state) => state.locale));
  if (!books.length) return null;
  return (
    <View style={styles.rail}>
      <View style={styles.heading}>
        <Text style={styles.headingText}>{title}</Text>
        {onMore && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${copy.more}: ${title}`}
            onPress={onMore}
            style={styles.more}
          >
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {books.map((book) => (
          <BookTile key={book.id} book={book} />
        ))}
      </ScrollView>
      <View style={styles.shelf} />
    </View>
  );
}

export function BookGrid({ books }: { books: BookSummary[] }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 5 : width >= 740 ? 4 : width >= 560 ? 3 : 2;
  const available = Math.min(width - 48, 1056);
  const tileWidth = Math.max(112, (available - (columns - 1) * 16) / columns);
  return (
    <View style={styles.grid}>
      {books.map((book) => (
        <BookTile key={book.id} book={book} width={tileWidth} />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  rail: { gap: 12 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  headingText: { color: colors.textOnDark, fontSize: 23, fontWeight: "800", flex: 1 },
  more: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  arrow: { fontSize: 32, color: colors.textOnDark },
  row: { gap: 16, paddingTop: 4, paddingBottom: 4 },
  tile: { gap: 8, minHeight: 48 },
  cover: { width: "100%", aspectRatio: 0.72, borderRadius: 12, backgroundColor: colors.paper },
  coverFallback: {
    width: "100%",
    aspectRatio: 0.72,
    borderRadius: 12,
    backgroundColor: colors.paper,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  fallbackText: { color: colors.textOnLight, fontSize: 18, fontWeight: "800", textAlign: "center" },
  title: { color: colors.textOnDark, fontSize: 15, lineHeight: 21, fontWeight: "700" },
  meta: { color: colors.textOnDark, opacity: 0.8, fontSize: 12 },
  shelf: {
    height: 10,
    backgroundColor: colors.shelf,
    borderBottomWidth: 4,
    borderBottomColor: colors.shelfEdge,
    borderRadius: 3,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
});
