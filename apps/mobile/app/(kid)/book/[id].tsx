import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, radius, spacing } from "../../../src/theme";
import { getBookDetail } from "../../../src/mocks/books";

/** S-14 Kitap detay — bilgiler + Oku/Dinle/İndir (mock). */
export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const book = getBookDetail(Number(id ?? "1"));

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.cover}>
        <Text style={styles.coverEmoji}>📕</Text>
      </View>
      <Text style={styles.title}>{book.title}</Text>
      <Text style={styles.author}>
        {book.author?.name} · {book.publisher} · {book.year}
      </Text>

      <View style={styles.chipRow}>
        {[book.languageCode.toUpperCase(), book.levelCode, book.ageRating, `${book.readMinutes} dk`].map(
          (chip) => (
            <View key={chip} style={styles.chip}>
              <Text style={styles.chipText}>{chip}</Text>
            </View>
          ),
        )}
      </View>

      <Text style={styles.description}>{book.description?.ru ?? book.description?.en}</Text>

      {book.hasParentVoice && (
        <View style={styles.voiceBadge}>
          <Text style={styles.voiceText}>🎙️ Annenin/Babanın sesi var</Text>
        </View>
      )}
      {book.hasQuiz && (
        <View style={styles.quizBadge}>
          <Text style={styles.quizText}>✅ Bu kitapta quiz var ({book.quiz?.questionCount} soru)</Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        onPress={() => router.push(`/reader/${book.id}`)}
      >
        <Text style={styles.primaryText}>▶ {book.hasAudio ? "Oku / Dinle" : "Oku"}</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
        <Text style={styles.secondaryText}>⬇ İndir (çevrimdışı)</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.sm },
  cover: {
    height: 220,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  coverEmoji: { fontSize: 84 },
  title: { color: colors.textOnDark, fontSize: 26, fontWeight: "800" },
  author: { color: colors.muted, fontSize: 14 },
  chipRow: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  chip: {
    backgroundColor: colors.dark,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  chipText: { color: colors.accent, fontWeight: "700", fontSize: 12 },
  description: { color: colors.textOnDark, fontSize: 15, lineHeight: 22 },
  voiceBadge: { backgroundColor: colors.coin, borderRadius: radius.card, padding: spacing.sm },
  voiceText: { color: colors.textOnDark, fontWeight: "600" },
  quizBadge: { backgroundColor: colors.dark, borderRadius: radius.card, padding: spacing.sm },
  quizText: { color: colors.success, fontWeight: "600" },
  primary: {
    minHeight: 52,
    borderRadius: radius.card,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  primaryText: { color: colors.textOnDark, fontSize: 18, fontWeight: "800" },
  secondary: {
    minHeight: 52,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { color: colors.textOnDark, fontWeight: "600" },
  pressed: { opacity: 0.7 },
});
