import { Stack } from "expo-router";
import { colors } from "../../src/theme";

/** Veli alanı — S-90 kapısı arkasındaki ekranlar. */
export default function ParentLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.dark },
        headerTintColor: colors.textOnDark,
        contentStyle: { backgroundColor: colors.darkDeep },
      }}
    >
      <Stack.Screen name="gate" options={{ headerShown: false }} />
      <Stack.Screen name="panel" options={{ title: "Aile Panosu" }} />
    </Stack>
  );
}
