import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../src/theme";

/** S-01 Giriş — orijinal uygulamadaki iki kapılı yapı:
 *  Bireysel Giriş (giriş/kayıt) + Öğrenci & Kurum (sınıf kodu). */
export default function LoginScreen() {
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image
        source={require("../assets/mascot/Linooks Maskot.png")}
        style={styles.mascot}
        resizeMode="contain"
      />
      <Text style={styles.title}>li-nooks</Text>
      <Text style={styles.subtitle}>Oku · Dinle · Keşfet</Text>

      <Pressable
        style={({ pressed }) => [styles.door, pressed && styles.pressed]}
        onPress={() => router.push("/login-individual")}
      >
        <Text style={styles.doorTitle}>Bireysel Giriş</Text>
        <Text style={styles.doorText}>Giriş yap veya hesap oluştur</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.door, pressed && styles.pressed]}
        onPress={() => router.push("/login-class")}
      >
        <Text style={styles.doorTitle}>Öğrenci & Kurum</Text>
        <Text style={styles.doorText}>Sınıf koduyla giriş (ör. 1111)</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.parentLink, pressed && styles.pressed]}
        onPress={() => router.push("/gate")}
      >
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
    alignItems: "stretch",
  },
  mascot: { width: 140, height: 140, alignSelf: "center", marginTop: spacing.lg },
  title: { color: colors.textOnDark, fontSize: 32, fontWeight: "800", textAlign: "center" },
  subtitle: { color: colors.muted, fontSize: 15, textAlign: "center", marginBottom: spacing.md },
  door: {
    minHeight: MIN_TOUCH_TARGET + 40,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    borderColor: colors.accent,
    borderWidth: 1,
    padding: spacing.md,
    justifyContent: "center",
    gap: 4,
  },
  doorTitle: { color: colors.textOnDark, fontSize: 20, fontWeight: "800" },
  doorText: { color: colors.muted, fontSize: 13 },
  parentLink: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.card,
    backgroundColor: colors.darkDeep,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  parentLinkText: { color: colors.muted, fontWeight: "700" },
  pressed: { opacity: 0.75 },
});
