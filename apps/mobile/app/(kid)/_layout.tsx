import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { colors } from "../../src/theme";

/** Çocuk alanı: 5 sekmeli alt navigasyon (tablet ≥600dp: NavigationRail — Hafta 7). */
export default function KidLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.dark },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="home" options={{ title: t("tabs.home"), tabBarIcon: () => null }} />
      <Tabs.Screen name="explore" options={{ title: t("tabs.explore"), tabBarIcon: () => null }} />
      <Tabs.Screen name="store" options={{ title: t("tabs.store"), tabBarIcon: () => null }} />
      <Tabs.Screen name="messages" options={{ title: t("tabs.messages"), tabBarIcon: () => null }} />
      <Tabs.Screen name="profile" options={{ title: t("tabs.profile"), tabBarIcon: () => null }} />
      {/* Alt sayfalar — sekme çubuğunda görünmez */}
      <Tabs.Screen name="book/[id]" options={{ href: null }} />
      <Tabs.Screen name="reader/[id]" options={{ href: null }} />
      <Tabs.Screen name="quiz/[id]" options={{ href: null }} />
      <Tabs.Screen name="pin" options={{ href: null }} />
    </Tabs>
  );
}
