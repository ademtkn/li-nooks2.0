import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { useState } from "react";
import { Image, Text, View } from "react-native";
import { mobileCopy } from "../copy";
import { useSession } from "../store/session";
import { colors } from "../theme";
import { Button, Card, Dialog, Screen } from "./ui";

export function LanguageControl() {
  const locale = useSession((s) => s.locale);
  const [open, setOpen] = useState(false);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(locale, key);
  return (
    <>
      <Button
        label={`◎ ${locale.toUpperCase()}`}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      <Dialog
        visible={open}
        onClose={() => setOpen(false)}
        title={c("language")}
        closeLabel={c("close")}
      >
        {(
          [
            ["en", "English"],
            ["ky", "Кыргызча"],
            ["ru", "Русский"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            label={`${value === locale ? "✓ " : ""}${label}`}
            variant="secondary"
            onPress={() => {
              useSession.getState().setLocale(value);
              setOpen(false);
            }}
          />
        ))}
      </Dialog>
    </>
  );
}
export function AuthCard({
  title,
  subtitle,
  children,
  back = true,
}: { title: string; subtitle?: string; children: ReactNode; back?: boolean }) {
  const router = useRouter();
  const locale = useSession((s) => s.locale);
  return (
    <Screen
      contentStyle={{
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 24,
        paddingBottom: 40,
      }}
    >
      <View style={{ width: "100%", maxWidth: 460, gap: 12 }}>
        <View style={{ alignItems: "flex-end" }}>
          <LanguageControl />
        </View>
        <Image
          source={require("../../assets/mascot/LN_1.png")}
          style={{ width: 164, height: 164, alignSelf: "center", marginBottom: -40, zIndex: 2 }}
          resizeMode="contain"
          accessibilityLabel="Akşumkar"
        />
        <Card style={{ paddingTop: 48 }}>
          <Image
            source={require("../../assets/brand/logo.png")}
            style={{ width: 210, height: 58, alignSelf: "center" }}
            resizeMode="contain"
            accessibilityLabel="Li-Nooks"
          />
          <Text
            accessibilityRole="header"
            style={{ color: colors.navy, fontSize: 26, fontWeight: "800", textAlign: "center" }}
          >
            {title}
          </Text>
          {subtitle && (
            <Text
              style={{ color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: "center" }}
            >
              {subtitle}
            </Text>
          )}
          {children}
          {back && (
            <Button
              label={`‹ ${mobileCopy(locale, "back")}`}
              variant="ghost"
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            />
          )}
        </Card>
      </View>
    </Screen>
  );
}
