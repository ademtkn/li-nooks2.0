import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { colors, freeAvatars, MIN_TOUCH_TARGET, radius, spacing } from "../src/theme";

const KIDS = [
  { id: 1, name: "Ada", avatar: freeAvatars[0] },
  { id: 2, name: "Emir", avatar: freeAvatars[1] },
];

/** S-01 Giriş — kim okuyacak + 3 giriş seçeneği (Feri ile aynı). */
export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.greeting}>🦉 {t("auth.whoIsReading")}</Text>

      <View style={styles.kidRow}>
        {KIDS.map((kid) => (
          <Pressable
            key={kid.id}
            onPress={() => router.replace("/pin")}
            style={({ pressed }) => [styles.kidCard, pressed && styles.pressed]}
          >
            <Text style={styles.kidAvatar}>{kid.avatar}</Text>
            <Text style={styles.kidName}>{kid.name}</Text>
          </Pressable>
        ))}
        <Pressable style={({ pressed }) => [styles.kidCard, pressed && styles.pressed]}>
          <Text style={styles.kidAvatar}>＋</Text>
          <Text style={styles.kidName}>{t("auth.createAccount")}</Text>
        </Pressable>
      </View>

      <View style={styles.divider} />

      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}>G · {t("auth.continueWithGoogle")}</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}> · {t("auth.continueWithApple")}</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}>✉️ · {t("auth.createAccount")}</Text>
      </Pressable>

      <Text style={styles.note}>PIN · Ebeveyn kapısı (S-90)</Text>
      <Pressable style={({ pressed }) => [styles.parentLink, pressed && styles.pressed]} onPress={() => router.push("/gate")}>
        <Text style={styles.parentLinkText}>🔒 Ebeveynim</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.dark,
    padding: spacing.lg,
    gap: spacing.md,
  },
  greeting: { color: colors.textOnDark, fontSize: 26, fontWeight: "800" },
  kidRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  kidCard: {
    minHeight: MIN_TOUCH_TARGET + 40,
    minWidth: 96,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    borderColor: colors.accent,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.sm,
  },
  kidAvatar: { fontSize: 34 },
  kidName: { color: colors.textOnDark, fontWeight: "700", marginTop: 4 },
  divider: { height: 1, backgroundColor: colors.muted, opacity: 0.3 },
  oauth: {
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  oauthText: { color: colors.textOnDark, fontSize: 16, fontWeight: "600" },
  note: { color: colors.muted, fontSize: 12, textAlign: "center", marginTop: "auto" },
  parentLink: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  parentLinkText: { color: colors.muted, fontWeight: "700" },
  pressed: { opacity: 0.7 },
});
