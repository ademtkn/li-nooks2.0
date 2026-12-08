import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, radius, spacing } from "../../src/theme";

const KIDS = [
  { id: 1, name: "Ada", today: "12 dk", avatar: "🦉" },
  { id: 2, name: "Emir", today: "8 dk", avatar: "🐢" },
];

/** P-10 Veli ana ekranı — çocuk kartları + hızlı işlemler (Hafta 4: veri + gerçek giriş). */
export default function ParentPanelScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <Text style={styles.title}>👨‍👩‍👧 Aile Panosu</Text>

      {KIDS.map((kid) => (
        <View key={kid.id} style={styles.kidCard}>
          <Text style={styles.kidAvatar}>{kid.avatar}</Text>
          <View>
            <Text style={styles.kidName}>{kid.name}</Text>
            <Text style={styles.kidMeta}>Bugün {kid.today} okudu · son kitap: The Turnip</Text>
          </View>
        </View>
      ))}

      <Text style={styles.section}>Hızlı İşlemler</Text>
      {["🎙️ Ses Kaydı", "⏰ Süre Sınırı", "💳 Abonelik", "🔑 PIN Yönetimi"].map((item) => (
        <View key={item} style={styles.action}>
          <Text style={styles.actionText}>{item}</Text>
          <Text style={styles.soon}>Hafta 4+</Text>
        </View>
      ))}

      <Pressable style={({ pressed }) => [styles.logout, pressed && styles.pressed]} onPress={() => router.replace("/login")}>
        <Text style={styles.logoutText}>Çıkış</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.sm },
  title: { color: colors.textOnDark, fontSize: 24, fontWeight: "800" },
  kidCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  kidAvatar: { fontSize: 40 },
  kidName: { color: colors.textOnDark, fontSize: 18, fontWeight: "700" },
  kidMeta: { color: colors.muted, fontSize: 13 },
  section: { color: colors.textOnDark, fontSize: 18, fontWeight: "700", marginTop: spacing.sm },
  action: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  actionText: { color: colors.textOnDark, fontWeight: "600" },
  soon: { color: colors.muted, fontSize: 12 },
  logout: { borderRadius: radius.card, backgroundColor: colors.danger, padding: spacing.md, alignItems: "center" },
  logoutText: { color: colors.textOnDark, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
