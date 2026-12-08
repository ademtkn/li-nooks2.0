import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../../src/theme";

const CORRECT = "1111";

/** PIN kapısı — çocuk profili seçiminden sonra (mock: 1111). Hafta 3: backend doğrulama. */
export default function PinScreen() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const press = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      if (next === CORRECT) {
        router.replace("/home");
      } else {
        setError(true);
        setTimeout(() => {
          setPin("");
          setError(false);
        }, 600);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PIN</Text>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>
      {error && <Text style={styles.error}>Yanlış PIN — tekrar dene</Text>}

      <View style={styles.pad}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((key, i) =>
          key === "" ? (
            <View key={i} style={styles.padKey} />
          ) : (
            <Pressable
              key={i}
              style={({ pressed }) => [styles.padKey, pressed && styles.pressed]}
              onPress={() => (key === "⌫" ? setPin((p) => p.slice(0, -1)) : press(key))}
            >
              <Text style={styles.padText}>{key}</Text>
            </Pressable>
          ),
        )}
      </View>

      <Text style={styles.note}>Ebeveyn Alanı → şifre ile (S-90)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.darkDeep,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing.lg,
  },
  title: { color: colors.textOnDark, fontSize: 24, fontWeight: "800" },
  dots: { flexDirection: "row", gap: spacing.md },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  dotFilled: { backgroundColor: colors.accent },
  error: { color: colors.danger, fontWeight: "600" },
  pad: { flexDirection: "row", flexWrap: "wrap", width: 260, justifyContent: "center" },
  padKey: {
    width: 72,
    height: 72,
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    margin: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  padText: { color: colors.textOnDark, fontSize: 24, fontWeight: "700" },
  pressed: { opacity: 0.6 },
  note: { color: colors.muted, fontSize: 12 },
});
