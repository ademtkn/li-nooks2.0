import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../../src/theme";

const MOCK_PASSWORD = "linooks123";

/** S-90 Ebeveyn Kapısı — çocuk alanından ayarlara/ödemeye geçiş güvenliği (mock). */
export default function ParentGateScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const enter = () => {
    if (password === MOCK_PASSWORD) {
      router.replace("/panel");
    } else {
      setError(true);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔒 Ebeveyn Alanı</Text>
      <Text style={styles.subtitle}>Bu bölüm ayarlar ve ödeme içerir</Text>

      <TextInput
        style={styles.input}
        placeholder="Şifre (demo: linooks123)"
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setError(false);
        }}
        onSubmitEditing={enter}
      />
      {error && <Text style={styles.error}>Şifre hatalı</Text>}
      <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={enter}>
        <Text style={styles.primaryText}>Giriş</Text>
      </Pressable>

      <View style={styles.divider} />
      <Text style={styles.subtitle}>Hesabınla gir (Hafta 4: gerçek OAuth/şifre)</Text>
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}>G · Google ile devam</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}> · Apple ile devam</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.darkDeep,
    padding: spacing.lg,
    justifyContent: "center",
    gap: spacing.md,
  },
  title: { color: colors.textOnDark, fontSize: 26, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 14 },
  input: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    color: colors.textOnDark,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  error: { color: colors.danger, fontWeight: "600" },
  primary: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: radius.card,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.textOnDark, fontSize: 17, fontWeight: "800" },
  divider: { height: 1, backgroundColor: colors.muted, opacity: 0.3 },
  oauth: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  oauthText: { color: colors.textOnDark, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
