import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../src/theme";
import { useSession } from "../src/store/session";

/** S-00b Dil seçimi — KY / RU / EN. */
export default function LangScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setLocale = useSession((s) => s.setLocale);

  const pick = (locale: "ky" | "ru" | "en") => {
    setLocale(locale);
    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Til · Язык · Language</Text>
      <Text style={styles.subtitle}>{t("auth.whoIsReading")}</Text>
      {(
        [
          ["ky", "Кыргызча"],
          ["ru", "Русский"],
          ["en", "English"],
        ] as const
      ).map(([code, label]) => (
        <Pressable
          key={code}
          onPress={() => pick(code)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <Text style={styles.cardText}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark,
    padding: spacing.lg,
    justifyContent: "center",
    gap: spacing.md,
  },
  title: { color: colors.textOnDark, fontSize: 28, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 16, marginBottom: spacing.sm },
  card: {
    minHeight: MIN_TOUCH_TARGET + 16,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    borderColor: colors.accent,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { color: colors.textOnDark, fontSize: 20, fontWeight: "700" },
  pressed: { opacity: 0.7 },
});
