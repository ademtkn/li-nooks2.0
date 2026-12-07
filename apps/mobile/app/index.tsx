import { useEffect } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../src/theme";

/** S-00 Splash — marka anı + oturum yönlendirmesi. */
export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      // Hafta 2: token kontrolü (AsyncStorage) → (kid)/home veya lang
      router.replace("/lang");
    }, 1200);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <Image
        source={require("../assets/mascot/Linooks Maskot.png")}
        style={styles.mascot}
        resizeMode="contain"
      />
      <Text style={styles.logo}>li-nooks</Text>
      <Text style={styles.version}>v0.1.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.darkDeep,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  mascot: { width: 180, height: 180 },
  logo: { color: colors.textOnDark, fontSize: 34, fontWeight: "800" },
  version: { color: colors.muted, fontSize: 12 },
});
