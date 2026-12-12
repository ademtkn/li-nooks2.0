import type { Locale } from "@linooks/contracts";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Dialog, Heading, Screen } from "../../components/ui";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import { BackButton, profileStyles as p } from "./components";
import { profileText } from "./copy";

const languages: { locale: Locale; name: string }[] = [
  { locale: "en", name: "English" },
  { locale: "ky", name: "Кыргызча" },
  { locale: "ru", name: "Русский" },
];
const dialogs = {
  howTo: "howToBody",
  faq: "faqBody",
  mailbox: "mailboxBody",
  checkUpdates: "updateUnavailable",
} as const;
export default function SettingsScreen() {
  const { locale, setLocale } = useSession();
  const { i18n } = useTranslation();
  const router = useRouter();
  const [dialog, setDialog] = useState<keyof typeof dialogs | null>(null);
  const version = Constants.expoConfig?.version;
  function row(key: keyof typeof dialogs, icon: string) {
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityLabel={profileText(locale, key)}
        onPress={() => setDialog(key)}
        style={({ pressed }) => [s.settingRow, { opacity: pressed ? 0.75 : 1 }]}
      >
        <View style={s.icon}>
          <Text style={s.iconText} accessible={false}>
            {icon}
          </Text>
        </View>
        <Text style={[p.cardTitle, { flex: 1 }]}>{profileText(locale, key)}</Text>
        <Text style={p.chevron} accessible={false}>
          ›
        </Text>
      </Pressable>
    );
  }
  return (
    <Screen>
      <Heading
        title={profileText(locale, "settings")}
        subtitle={profileText(locale, "settingsLead")}
        action={<BackButton locale={locale} onPress={() => router.back()} />}
      />
      <Image
        source={require("../../../assets/mascot/LN2.png")}
        style={s.mascot}
        resizeMode="contain"
        accessible={false}
      />
      <Card>
        <Text accessibilityRole="header" style={p.sectionTitle}>
          {profileText(locale, "language")}
        </Text>
        <View accessibilityRole="radiogroup" style={p.wrap}>
          {languages.map((language) => (
            <Pressable
              key={language.locale}
              accessibilityRole="radio"
              accessibilityLabel={language.name}
              accessibilityState={{ checked: locale === language.locale }}
              onPress={() => {
                setLocale(language.locale);
                void i18n.changeLanguage(language.locale);
              }}
              style={[p.tab, locale === language.locale && p.selectedTab]}
            >
              <Text style={[p.tabText, locale === language.locale && { color: "white" }]}>
                {locale === language.locale ? "✓ " : ""}
                {language.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>
      <Card>
        <Text accessibilityRole="header" style={p.sectionTitle}>
          {profileText(locale, "help")}
        </Text>
        {row("howTo", "▶")}
        {row("faq", "?")}
        {row("mailbox", "✉")}
      </Card>
      <Card>
        <Text accessibilityRole="header" style={p.sectionTitle}>
          {profileText(locale, "about")}
        </Text>
        {row("checkUpdates", "↓")}
      </Card>
      <Text style={[p.white, { textAlign: "center" }]}>
        {version
          ? profileText(locale, "version", { version })
          : profileText(locale, "versionUnknown")}
      </Text>
      <Dialog
        visible={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog ? profileText(locale, dialog) : profileText(locale, "help")}
        closeLabel={profileText(locale, "close")}
      >
        <Text style={p.body}>{dialog ? profileText(locale, dialogs[dialog]) : ""}</Text>
      </Dialog>
    </Screen>
  );
}
const s = StyleSheet.create({
  mascot: { width: 144, height: 136, alignSelf: "flex-end", marginBottom: -30, zIndex: 1 },
  settingRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  icon: {
    width: 48,
    height: 48,
    backgroundColor: colors.paper,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: { fontSize: 23, fontWeight: "800", color: colors.navy },
});
