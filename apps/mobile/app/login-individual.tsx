import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../src/theme";

/**
 * Bireysel giriş / kayıt — orijinal uygulama akışı.
 * Mock: herhangi e-posta + şifre (min 6) → çocuk profili seçimine/PIN'e geçer.
 * Hafta 4: gerçek /auth/login + /auth/register (OAuth: Google/Apple).
 */
export default function IndividualLoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!email.includes("@")) {
      setError("Geçerli bir e-posta girin");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalı");
      return;
    }
    setError("");
    router.replace("/pin");
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{mode === "login" ? "Giriş Yap" : "Hesap Oluştur"}</Text>

      <TextInput
        style={styles.input}
        placeholder="E-posta"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError("");
        }}
      />
      <TextInput
        style={styles.input}
        placeholder="Şifre"
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setError("");
        }}
      />
      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={submit}>
        <Text style={styles.primaryText}>{mode === "login" ? "Giriş Yap" : "Kayıt Ol"}</Text>
      </Pressable>

      <Pressable onPress={() => setMode(mode === "login" ? "signup" : "login")}>
        <Text style={styles.link}>
          {mode === "login" ? "Hesabın yok mu? Kayıt ol" : "Zaten hesabın var mı? Giriş yap"}
        </Text>
      </Pressable>

      <View style={styles.divider} />
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}>G · Google ile devam</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.oauth, pressed && styles.pressed]}>
        <Text style={styles.oauthText}> · Apple ile devam</Text>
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
    justifyContent: "center",
  },
  title: { color: colors.textOnDark, fontSize: 26, fontWeight: "800", marginBottom: spacing.sm },
  input: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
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
  link: { color: colors.accent, textAlign: "center", fontWeight: "600" },
  divider: { height: 1, backgroundColor: colors.muted, opacity: 0.3, marginVertical: spacing.sm },
  oauth: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  oauthText: { color: colors.textOnDark, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
