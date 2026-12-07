import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../../src/theme";

const TOPICS = [
  ["🐾", "Hayvanlar"],
  ["🚀", "Bilim"],
  ["🏰", "Masallar"],
  ["🌍", "Doğa"],
  ["⚽", "Spor"],
  ["🎨", "Sanat"],
] as const;

/** S-12 Keşfet / Reading Room — seviye chip'leri + konu ızgarası (mock). */
export default function ExploreScreen() {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Reading Room</Text>

      <View style={styles.levelRow}>
        {["L1", "L2", "L3", "L4"].map((level, i) => (
          <Pressable key={level} style={[styles.chip, i === 0 && styles.chipActive]}>
            <Text style={[styles.chipText, i === 0 && styles.chipTextActive]}>{level}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Konular</Text>
      <View style={styles.grid}>
        {TOPICS.map(([emoji, label]) => (
          <View key={label} style={styles.topicCard}>
            <Text style={styles.topicEmoji}>{emoji}</Text>
            <Text style={styles.topicLabel}>{label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Popüler</Text>
      <View style={styles.shelfRow}>
        {["📕", "📗", "📘"].map((book, i) => (
          <View key={i} style={styles.bookCard}>
            <Text style={styles.bookEmoji}>{book}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.md },
  title: { color: colors.textOnDark, fontSize: 24, fontWeight: "800" },
  levelRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.dark,
    borderColor: colors.muted,
    borderWidth: 1,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontWeight: "700" },
  chipTextActive: { color: colors.textOnDark },
  sectionTitle: { color: colors.textOnDark, fontSize: 18, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  topicCard: {
    width: "31%",
    aspectRatio: 1,
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  topicEmoji: { fontSize: 30 },
  topicLabel: { color: colors.textOnDark, fontSize: 12 },
  shelfRow: { flexDirection: "row", gap: spacing.sm },
  bookCard: {
    width: 84,
    height: 110,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  bookEmoji: { fontSize: 34 },
});
