import { Locale } from "@linooks/contracts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import i18n from "../src/i18n";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 60000 } },
});
export default function RootLayout() {
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem("linooks.locale")
      .then((value) => {
        const parsed = Locale.safeParse(value);
        if (active && parsed.success) useSession.getState().setLocale(parsed.data);
      })
      .catch(() => undefined);
    const unsubscribe = useSession.subscribe((state, previous) => {
      if (state.epoch !== previous.epoch) {
        void queryClient.cancelQueries();
        queryClient.clear();
      }
      if (state.locale !== previous.locale) {
        void i18n.changeLanguage(state.locale);
        if (Platform.OS === "web") document.documentElement.lang = state.locale;
        void AsyncStorage.setItem("linooks.locale", state.locale).catch(() => undefined);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.sky },
            animation: "none",
          }}
        />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
