import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DatePicker } from "../../components/profile-widgets";
import { Button, Card, EmptyState, Heading, Screen } from "../../components/ui";
import { mobileApi, useMobileQuery } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import {
  BackButton,
  LoadingCard,
  ProfileError,
  ProfileGate,
  ReadingRows,
  profileStyles as p,
} from "./components";
import { profileText } from "./copy";
import { formatDay, localDayKey, logsOnDay, shiftDay } from "./profile-utils";

export default function ReadingLogScreen() {
  const { kid, locale, verified } = useSession();
  const router = useRouter();
  const [day, setDay] = useState(() => localDayKey(new Date()));
  const [picker, setPicker] = useState(false);
  const logs = useMobileQuery("reading:logs", mobileApi.logs, !!kid && verified);
  const today = localDayKey(new Date());
  if (!kid || !verified) return <ProfileGate />;
  const rows = logsOnDay(logs.data ?? [], day);
  return (
    <Screen>
      <Heading
        title={profileText(locale, "readingLog")}
        subtitle={kid.name}
        action={<BackButton locale={locale} onPress={() => router.back()} />}
      />
      <Card>
        <View style={p.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profileText(locale, "previousDay")}
            accessibilityState={{ disabled: day <= "2000-01-01" }}
            disabled={day <= "2000-01-01"}
            onPress={() => setDay((value) => shiftDay(value, -1))}
            style={[s.arrow, day <= "2000-01-01" && { opacity: 0.35 }]}
          >
            <Text style={s.arrowText}>‹</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profileText(locale, "selectDate")}
            onPress={() => setPicker(true)}
            style={s.date}
          >
            <Text style={s.dateText}>{formatDay(day, locale)}</Text>
            <Text style={p.meta}>{profileText(locale, "selectDate")}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profileText(locale, "nextDay")}
            accessibilityState={{ disabled: day >= today }}
            disabled={day >= today}
            onPress={() => setDay((value) => shiftDay(value, 1))}
            style={[s.arrow, day >= today && { opacity: 0.35 }]}
          >
            <Text style={s.arrowText}>›</Text>
          </Pressable>
        </View>
        {day !== today && (
          <Button
            label={profileText(locale, "today")}
            variant="secondary"
            onPress={() => setDay(today)}
          />
        )}
      </Card>
      {logs.isPending ? (
        <LoadingCard locale={locale} />
      ) : logs.isError ? (
        <ProfileError
          error={logs.error}
          locale={locale}
          retry={() => {
            void logs.refetch();
          }}
        />
      ) : rows.length ? (
        <Card>
          <ReadingRows logs={rows} locale={locale} />
        </Card>
      ) : (
        <EmptyState
          title={profileText(locale, "dayEmpty")}
          description={profileText(locale, "dayEmptyHint")}
          actionLabel={profileText(locale, "browse")}
          onAction={() => router.push("/home")}
        />
      )}
      <DatePicker
        visible={picker}
        value={day}
        locale={locale}
        onChange={setDay}
        onClose={() => setPicker(false)}
        maxDate={today}
      />
    </Screen>
  );
}
const s = StyleSheet.create({
  arrow: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.navy,
  },
  arrowText: { fontSize: 32, color: "white" },
  date: { flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", gap: 6 },
  dateText: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "800",
    color: colors.navy,
    textAlign: "center",
  },
});
