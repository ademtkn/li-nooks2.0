import { Redirect, Tabs } from "expo-router";
import { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { KidNavigation, ProfileSheet } from "../../src/components/kid-navigation";
import { useSession } from "../../src/store/session";
import { TABLET_BREAKPOINT } from "../../src/theme";
export default function KidLayout() {
  const user = useSession((s) => s.user);
  const verified = useSession((s) => s.verified);
  const epoch = useSession((s) => s.epoch);
  const { width } = useWindowDimensions();
  const [profileEpoch, setProfileEpoch] = useState<number | null>(null);
  const profile = profileEpoch === epoch;
  if (!user) return <Redirect href="/" />;
  if (!verified) return <Redirect href="/profiles" />;
  const tablet = width >= TABLET_BREAKPOINT;
  return (
    <View style={{ flex: 1, flexDirection: tablet ? "row" : "column" }}>
      {tablet && <KidNavigation tablet onProfile={() => setProfileEpoch(epoch)} />}
      <View style={{ flex: 1 }}>
        <Tabs
          key={epoch}
          tabBar={() =>
            tablet ? null : <KidNavigation onProfile={() => setProfileEpoch(epoch)} />
          }
          screenOptions={{ headerShown: false, animation: "none" }}
        >
          <Tabs.Screen name="home" />
          <Tabs.Screen name="search" />
          <Tabs.Screen name="library" />
          <Tabs.Screen name="assignments" />
          {[
            "profile",
            "settings",
            "reading-log",
            "avatar",
            "explore",
            "store",
            "messages",
            "book/[id]",
            "reader/[id]",
            "quiz/[id]",
          ].map((name) => (
            <Tabs.Screen key={name} name={name} options={{ href: null }} />
          ))}
        </Tabs>
      </View>
      <ProfileSheet visible={profile} onClose={() => setProfileEpoch(null)} />
    </View>
  );
}
