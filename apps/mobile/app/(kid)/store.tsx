import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, paidAvatars, radius, spacing } from "../../src/theme";

/** S-20 Mağaza — coin bakiyesi + premium avatar ızgarası (mock fiyatlar). */
export default function StoreScreen() {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.balanceRow}>
        <Text style={styles.balance}>🪙 250</Text>
      </View>
      <Text style={styles.sectionTitle}>Premium Avatarlar ({paidAvatars.length})</Text>
      {/* Hafta 2: gerçek dosyalar (assets/avatars/paid) API/CDN'den gelince Image ile */}
      <View style={styles.grid}>
        {paidAvatars.map((file) => (
          <View key={file} style={styles.itemCard}>
            <Text style={styles.avatarPlaceholder}>🦉</Text>
            <Text style={styles.price}>🪙 40</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.md },
  balanceRow: {
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: "center",
  },
  balance: { color: colors.coinGold, fontSize: 22, fontWeight: "800" },
  sectionTitle: { color: colors.textOnDark, fontSize: 18, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  itemCard: {
    width: "31%",
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.sm,
    alignItems: "center",
    gap: 4,
  },
  avatarPlaceholder: { fontSize: 40 },
  price: { color: colors.coinGold, fontWeight: "700" },
});
