import { Stack, usePathname, useRouter } from "expo-router";
import { useEffect } from "react";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";
/** Parent confirmation expires even when the screen is left idle. */
export default function ParentLayout() {
  const confirmed = useSession((s) => s.parentVerifiedAt);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (path !== "/panel") return;
    if (!confirmed) {
      router.replace("/gate");
      return;
    }
    const remaining = 300000 - (Date.now() - confirmed);
    if (remaining <= 0) {
      router.replace("/gate");
      return;
    }
    const timer = setTimeout(() => router.replace("/gate"), remaining);
    return () => clearTimeout(timer);
  }, [confirmed, path, router]);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "none",
        contentStyle: { backgroundColor: colors.sky },
      }}
    />
  );
}
