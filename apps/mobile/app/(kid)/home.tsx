import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { colors, radius, spacing } from "../../src/theme";

const SHELVES = [
  { title: "Seviyene göre", books: ["📕", "📗", "📘", "📙"] },
  { title: "Popüler", books: ["📕", "📗", "📘", "📙"] },
];

/** S-10 Anasayfa — devam et, sayaçlar, seri, raflar (mock). */
export default function KidHomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.greeting}>🦉 {t("home.greeting")}, Ada!</Text>
        <Text style={styles.bell}>🔔 2</Text>
      </View>

      <Pressable style={styles.continueCard} onPress={() => router.push("/book/1")}>
        <Text style={styles.continueLabel}>{t("home.continueReading")}</Text>
        <Text style={styles.continueTitle}>The Turnip</Text>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.pageInfo}>6/11</Text>
      </Pressable>

      <View style={styles.statsRow}>
        {["booksRead", "listened", "quizzes"].map((key) => (
          <View key={key} style={styles.statCard}>
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>{t(`home.${key}`)}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.streak}>🔥 {t("home.streak")}: 5</Text>

      {SHELVES.map((shelf) => (
        <View key={shelf.title}>
          <Text style={styles.shelfTitle}>{shelf.title}</Text>
          <View style={styles.shelfRow}>
            {shelf.books.map((book, i) => (
              <Pressable key={i} style={styles.bookCard}>
                <Text style={styles.bookEmoji}>{book}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}

      <Image
        source={require("../../assets/mascot/LN2.png")}
        style={styles.mascot}
        resizeMode="contain"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.md },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  greeting: { color: colors.textOnDark, fontSize: 24, fontWeight: "800" },
  bell: { color: colors.sun, fontSize: 18 },
  continueCard: {
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: 6,
  },
  continueLabel: { color: colors.muted, fontSize: 13 },
  continueTitle: { color: colors.textOnDark, fontSize: 20, fontWeight: "700" },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.muted, opacity: 0.4 },
  progressFill: { width: "55%", height: 8, borderRadius: 4, backgroundColor: colors.accent },
  pageInfo: { color: colors.muted, fontSize: 12 },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  statCard: {
    flex: 1,
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.sm,
    alignItems: "center",
  },
  statValue: { color: colors.accent, fontSize: 22, fontWeight: "800" },
  statLabel: { color: colors.muted, fontSize: 12 },
  streak: { color: colors.sun, fontSize: 16, fontWeight: "700" },
  shelfTitle: { color: colors.textOnDark, fontSize: 18, fontWeight: "700" },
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
  mascot: { width: "100%", height: 160, marginTop: spacing.sm },
});
