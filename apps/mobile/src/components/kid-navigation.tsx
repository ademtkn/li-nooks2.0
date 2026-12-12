import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mobileCopy } from "../copy";
import { useSession } from "../store/session";
import { colors } from "../theme";
import { Avatar, Button, Dialog } from "./ui";
const destinations = [
  { key: "browse", route: "/home", icon: "▥" },
  { key: "search", route: "/search", icon: "⌕" },
  { key: "profile", route: null, icon: "" },
  { key: "library", route: "/library", icon: "♡" },
  { key: "assignments", route: "/assignments", icon: "▤" },
] as const;
export function KidNavigation({
  tablet = false,
  onProfile,
}: { tablet?: boolean; onProfile: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const kid = useSession((s) => s.kid);
  const locale = useSession((s) => s.locale);
  const inset = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.nav,
        tablet
          ? {
              width: 112,
              paddingTop: inset.top + 20,
              flexDirection: "column",
              justifyContent: "center",
            }
          : { paddingBottom: Math.max(inset.bottom, 8), flexDirection: "row" },
      ]}
    >
      {destinations.map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="tab"
          accessibilityLabel={mobileCopy(locale, item.key)}
          accessibilityState={{ selected: item.route ? path === item.route : false }}
          onPress={() => (item.route ? router.navigate(item.route) : onProfile())}
          style={({ pressed }) => [
            styles.item,
            {
              flex: tablet ? undefined : 1,
              minHeight: tablet ? 90 : 64,
              opacity: pressed ? 0.7 : 1,
              backgroundColor: item.route === path ? "#285A7D" : "transparent",
            },
          ]}
        >
          {item.key === "profile" ? (
            <Avatar uri={kid?.avatarUrl} name={kid?.name} size={48} />
          ) : (
            <Text style={{ fontSize: 28, color: "white" }}>{item.icon}</Text>
          )}
          <Text
            numberOfLines={2}
            style={{ color: "white", fontSize: 11, fontWeight: "700", textAlign: "center" }}
          >
            {item.key === "profile"
              ? (kid?.name ?? mobileCopy(locale, "profile"))
              : mobileCopy(locale, item.key)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function ProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const kid = useSession((s) => s.kid);
  const locale = useSession((s) => s.locale);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(locale, key);
  return (
    <Dialog
      sheet
      visible={visible}
      onClose={onClose}
      title={kid?.name ?? c("profile")}
      closeLabel={c("close")}
    >
      <View style={{ alignItems: "center" }}>
        <Avatar uri={kid?.avatarUrl} name={kid?.name} size={88} />
      </View>
      <Button
        label={c("profile")}
        onPress={() => {
          onClose();
          router.push("/profile");
        }}
      />
      <Button
        label={c("settings")}
        variant="secondary"
        onPress={() => {
          onClose();
          router.push("/settings");
        }}
      />
    </Dialog>
  );
}
const styles = StyleSheet.create({
  nav: {
    backgroundColor: colors.navy,
    borderTopWidth: 1,
    borderColor: "#47799E",
    paddingHorizontal: 4,
    gap: 2,
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 16,
    paddingHorizontal: 5,
    paddingVertical: 8,
    minWidth: 48,
  },
});
