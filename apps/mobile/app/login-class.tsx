import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../src/theme";

/**
 * Öğrenci & Kurum girişi — sınıf kodu ile.
 * Orijinal akış: kod gir → sınıfa bağlan → profil seç (Ada's şifresiz) → içeri.
 * Mock: kod "1111" (gerçek veride 4A sınıfı). Hafta 4: /auth/kid + class_join_request.
 */
const VALID_CODE = "1111";
const CLASS_NAME = "4A · Greenwood Elementary";
const KIDS = [{ id: 1720, name: "Ada’s", age: 9, avatar: "🦉", pinless: true }];

export default function ClassLoginScreen() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  const check = () => {
    if (code.trim() === VALID_CODE) {
      setJoined(true);
      setError("");
    } else {
      setError("Sınıf kodu bulunamadı. Örnek: 1111");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Öğrenci & Kurum</Text>
      <Text style={styles.subtitle}>
        Öğretmeninizin verdiği sınıf kodunu girin{joined ? "" : " (ör. 1111)"}
      </Text>

      {!joined && (
        <>
          <TextInput
            style={styles.codeInput}
            placeholder="Sınıf kodu"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            maxLength={10}
            value={code}
            onChangeText={(t) => {
              setCode(t);
              setError("");
            }}
            onSubmitEditing={check}
          />
          {error !== "" && <Text style={styles.error}>{error}</Text>}
          <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={check}>
            <Text style={styles.primaryText}>Devam</Text>
          </Pressable>
        </>
      )}

      {joined && (
        <>
          <Text style={styles.className}>{CLASS_NAME}</Text>
          {KIDS.map((kid) => (
            <Pressable
              key={kid.id}
              style={({ pressed }) => [styles.kidCard, pressed && styles.pressed]}
              onPress={() => router.replace("/home")}
            >
              <Text style={styles.kidAvatar}>{kid.avatar}</Text>
              <View>
                <Text style={styles.kidName}>{kid.name}</Text>
                <Text style={styles.kidMeta}>
                  {kid.age} yaş · {kid.pinless ? "şifresiz giriş" : "PIN gerekli"}
                </Text>
              </View>
            </Pressable>
          ))}
          <Pressable onPress={() => setJoined(false)}>
            <Text style={styles.link}>Farklı kod gir</Text>
          </Pressable>
        </>
      )}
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
  title: { color: colors.textOnDark, fontSize: 26, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 14 },
  codeInput: {
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    color: colors.textOnDark,
    paddingHorizontal: spacing.md,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 6,
    textAlign: "center",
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
  className: { color: colors.success, fontWeight: "700", textAlign: "center" },
  kidCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.darkDeep,
    borderRadius: radius.card,
    padding: spacing.md,
    borderColor: colors.accent,
    borderWidth: 1,
  },
  kidAvatar: { fontSize: 40 },
  kidName: { color: colors.textOnDark, fontSize: 18, fontWeight: "700" },
  kidMeta: { color: colors.muted, fontSize: 13 },
  link: { color: colors.accent, textAlign: "center", fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
