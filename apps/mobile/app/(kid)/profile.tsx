import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, radius, spacing } from "../../src/theme";

/** S-40 Profil — avatar, seviye, coin, seri, menü (mock). */
export default function ProfileScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        {/* Hafta 2: gerçek avatar dosyası (assets/avatars/free) Image ile */}
        <Text style={styles.avatarPlaceholder}>🦉</Text>
        <View>
          <Text style={styles.name}>Ada</Text>
          <Text style={styles.meta}>Seviye L2 · 🪙 250 · 🔥 5 gün</Text>
        </View>
      </View>
      {["Rozetlerim", "Envanterim", "Kelimelerim", "Ayarlar", "Yardım"].map((item) => (
        <View key={item} style={styles.menuItem}>
          <Text style={styles.menuText}>{item}</Text>
        </View>
      ))}
      <Pressable
        style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        onPress={() => router.push("/gate")}
      >
        <Text style={styles.menuText}>🔒 Ebeveyn Alanı</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.sm },
  headerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  avatarPlaceholder: { fontSize: 44 },
  name: { color: colors.textOnDark, fontSize: 22, fontWeight: "800" },
  meta: { color: colors.muted, fontSize: 13 },
  menuItem: {
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  menuText: { color: colors.textOnDark, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
