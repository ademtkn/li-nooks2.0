import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../../src/theme";

const MESSAGES = [
  { from: "🦉 Sistem", subject: "Yeni kitaplar geldi!", unread: true },
  { from: "👩‍🏫 Öğretmen", subject: "Bu haftanın ödevi", unread: true },
  { from: "🛡️ Admin", subject: "Hoş geldin Ada!", unread: false },
];

/** S-30 Mesajlar — sistem/öğretmen/admin mesajları (mock). */
export default function MessagesScreen() {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Mesajlar</Text>
      {MESSAGES.map((msg) => (
        <View key={msg.subject} style={styles.card}>
          <Text style={styles.from}>{msg.from}</Text>
          <Text style={styles.subject}>{msg.subject}</Text>
          {msg.unread && <View style={styles.dot} />}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  container: { padding: spacing.md, gap: spacing.sm },
  title: { color: colors.textOnDark, fontSize: 24, fontWeight: "800" },
  card: {
    backgroundColor: colors.dark,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: 4,
  },
  from: { color: colors.accent, fontWeight: "700" },
  subject: { color: colors.textOnDark, fontSize: 15 },
  dot: {
    position: "absolute",
    right: spacing.md,
    top: "50%",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.sun,
  },
});
