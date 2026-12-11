import type { Badge, BadgeAward, Locale } from "@linooks/contracts";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { profileText } from "../features/profile/copy";
import {
  dateLocale,
  formatInstant,
  localDayKey,
  parseDayKey,
} from "../features/profile/profile-utils";
import { useSession } from "../store/session";
import { colors } from "../theme";
import { Button, Dialog, Status } from "./ui";

export function BadgeCelebration({
  badges,
  visible,
  onClose,
  locale: language,
}: { badges: Badge[]; visible: boolean; onClose: () => void; locale?: Locale }) {
  const sessionLocale = useSession((state) => state.locale);
  const locale = language ?? sessionLocale;
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(true);
  const scale = useRef(new Animated.Value(1)).current;
  const identity = badges.map((badge) => badge.id).join(":");
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(value);
      })
      .catch(() => {
        // Unsupported accessibility APIs retain the safe, motion-free default.
      });
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      active = false;
      listener.remove();
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a different server-earned badge set starts a new celebration sequence.
  useEffect(() => {
    if (visible) setIndex(0);
  }, [identity, visible]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each earned badge starts its own short entrance motion.
  useEffect(() => {
    scale.stopAnimation();
    scale.setValue(1);
    if (visible && !reduced) {
      scale.setValue(0.94);
      Animated.timing(scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    }
    return () => scale.stopAnimation();
  }, [visible, reduced, scale, index]);
  const badge = badges[Math.min(index, badges.length - 1)];
  if (!badge) return null;
  const next = index + 1 < badges.length;
  return (
    <Dialog
      visible={visible}
      title={profileText(locale, "badgeEarned")}
      closeLabel={profileText(locale, "close")}
      onClose={onClose}
    >
      <Animated.View style={[s.center, { transform: [{ scale }] }]}>
        <Image
          source={require("../../assets/mascot/LN2.png")}
          style={s.mascot}
          resizeMode="contain"
          accessible={false}
        />
        <Text style={s.lead}>{profileText(locale, "badgeLead")}</Text>
        <Image
          source={{ uri: badge.iconUrl }}
          style={s.badgeLarge}
          resizeMode="contain"
          accessibilityLabel={badge.title}
        />
        <Text accessibilityRole="header" style={s.title}>
          {badge.title}
        </Text>
        <Text style={s.description}>{badge.description}</Text>
        {badges.length > 1 && (
          <Text style={s.description}>
            {profileText(locale, "badgeNumber", { current: index + 1, total: badges.length })}
          </Text>
        )}
      </Animated.View>
      <Button
        label={profileText(locale, next ? "nextBadge" : "awesome")}
        onPress={() => {
          if (next) setIndex((value) => value + 1);
          else onClose();
        }}
      />
    </Dialog>
  );
}

export function BadgeDetails({
  award,
  onClose,
  locale: language,
}: { award: BadgeAward | null; onClose: () => void; locale?: Locale }) {
  const sessionLocale = useSession((state) => state.locale);
  const locale = language ?? sessionLocale;
  return (
    <Dialog
      visible={award !== null}
      onClose={onClose}
      title={award?.badge.title ?? profileText(locale, "earnedBadges")}
      closeLabel={profileText(locale, "close")}
    >
      {award && (
        <>
          <Image
            source={{ uri: award.badge.iconUrl }}
            style={[s.badgeLarge, { alignSelf: "center" }]}
            resizeMode="contain"
            accessibilityLabel={award.badge.title}
          />
          <View style={s.requirement}>
            <Text style={s.label}>{profileText(locale, "requirement")}</Text>
            <Text style={s.body}>{award.badge.description}</Text>
            <Status tone="success">
              {profileText(locale, "earnedOn", { date: formatInstant(award.earnedAt, locale) })}
            </Status>
          </View>
          <Button label={profileText(locale, "gotIt")} onPress={onClose} />
        </>
      )}
    </Dialog>
  );
}

export function DatePicker({
  visible,
  value,
  onChange,
  onClose,
  locale: language,
  maxDate = localDayKey(new Date()),
}: {
  visible: boolean;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  locale?: Locale;
  maxDate?: string;
}) {
  const sessionLocale = useSession((state) => state.locale);
  const locale = language ?? sessionLocale;
  const [draft, setDraft] = useState(value);
  const [month, setMonth] = useState(() => parseDayKey(value) ?? new Date());
  useEffect(() => {
    if (visible) {
      setDraft(value);
      setMonth(parseDayKey(value) ?? new Date());
    }
  }, [visible, value]);
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12).getDate();
  const monthKey = localDayKey(first).slice(0, 7);
  const nextDisabled = monthKey >= maxDate.slice(0, 7);
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(first);
    day.setDate(first.getDate() - offset + index);
    return new Intl.DateTimeFormat(dateLocale(locale), { weekday: "short" }).format(day);
  });
  function move(amount: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
  }
  return (
    <Dialog
      visible={visible}
      title={profileText(locale, "selectDate")}
      closeLabel={profileText(locale, "close")}
      onClose={onClose}
    >
      <View style={s.monthHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={profileText(locale, "previousMonth")}
          accessibilityState={{ disabled: first.getFullYear() <= 2000 && first.getMonth() === 0 }}
          disabled={first.getFullYear() <= 2000 && first.getMonth() === 0}
          onPress={() => move(-1)}
          style={s.arrow}
        >
          <Text style={s.arrowText}>‹</Text>
        </Pressable>
        <Text style={[s.label, { flex: 1, textAlign: "center" }]}>
          {new Intl.DateTimeFormat(dateLocale(locale), { month: "long", year: "numeric" }).format(
            first,
          )}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={profileText(locale, "nextMonth")}
          accessibilityState={{ disabled: nextDisabled }}
          disabled={nextDisabled}
          onPress={() => move(1)}
          style={[s.arrow, nextDisabled && { opacity: 0.35 }]}
        >
          <Text style={s.arrowText}>›</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}>
        <View style={s.calendar}>
          {weekdays.map((day) => (
            <Text key={day} style={s.weekday}>
              {day}
            </Text>
          ))}
          {Array.from({ length: offset }, (_, index) =>
            localDayKey(new Date(first.getFullYear(), first.getMonth(), index - offset + 1, 12)),
          ).map((day) => (
            <View key={day} style={s.day} />
          ))}
          {Array.from({ length: count }, (_, index) => {
            const day = index + 1;
            const key = localDayKey(new Date(first.getFullYear(), first.getMonth(), day, 12));
            const disabled = key > maxDate;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={new Intl.DateTimeFormat(dateLocale(locale), {
                  dateStyle: "long",
                }).format(new Date(first.getFullYear(), first.getMonth(), day, 12))}
                accessibilityState={{ selected: draft === key, disabled }}
                disabled={disabled}
                onPress={() => setDraft(key)}
                style={[s.day, draft === key && s.selectedDay, disabled && { opacity: 0.3 }]}
              >
                <Text style={[s.dayText, draft === key && { color: "white" }]}>{day}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <Button
        variant="secondary"
        label={profileText(locale, "today")}
        onPress={() => {
          const today = localDayKey(new Date());
          setDraft(today);
          setMonth(new Date());
        }}
        disabled={localDayKey(new Date()) > maxDate}
      />
      <Button
        label={profileText(locale, "apply")}
        disabled={!parseDayKey(draft) || draft > maxDate}
        onPress={() => {
          if (parseDayKey(draft) && draft <= maxDate) {
            onChange(draft);
            onClose();
          }
        }}
      />
    </Dialog>
  );
}
const s = StyleSheet.create({
  center: { alignItems: "center", gap: 14 },
  mascot: { width: 130, height: 122 },
  badgeLarge: { width: 164, height: 164 },
  title: { color: colors.navy, fontWeight: "800", fontSize: 26, textAlign: "center" },
  lead: { color: colors.muted, textAlign: "center", fontSize: 16, lineHeight: 24 },
  description: { color: colors.muted, textAlign: "center", fontSize: 16, lineHeight: 24 },
  body: { color: colors.text, fontSize: 16, lineHeight: 24 },
  label: { color: colors.navy, fontSize: 17, fontWeight: "800" },
  requirement: { backgroundColor: colors.paper, borderRadius: 18, padding: 18, gap: 14 },
  monthHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  arrow: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.paper,
  },
  arrowText: { fontSize: 32, color: colors.navy },
  calendar: { width: 336, flexDirection: "row", flexWrap: "wrap" },
  weekday: {
    width: 48,
    minHeight: 32,
    color: colors.muted,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
  },
  day: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  selectedDay: { backgroundColor: colors.navy },
  dayText: { color: colors.navy, fontSize: 16, fontWeight: "700" },
});
