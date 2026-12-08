import { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../../../src/theme";
import { mockPages } from "../../../src/mocks/books";

const SPEEDS = [0.5, 1, 1.5, 2] as const;

/**
 * S-15 Okuyucu çekirdeği (telefon).
 * Hafta 3: gerçek sayfa görselleri + ses (expo-av) + vurgu işaretleri (HighlightMark).
 * Hafta 7: tablet yatay çift sayfa (S-15t).
 */
export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const total = mockPages.length;
  const [page, setPage] = useState(0);
  const [controls, setControls] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"read" | "listen">("listen");
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [narrator, setNarrator] = useState<"Anlatım" | "Anne">("Anlatım");
  const [sleep, setSleep] = useState<0 | 5 | 10 | 20>(0);
  const anim = useRef(new Animated.Value(0)).current;

  const go = (next: number) => {
    if (next < 0 || next >= total) {
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    setPage(next);
  };

  const pageData = mockPages[page];

  return (
    <View style={styles.root}>
      {controls && (
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Text style={styles.topText}>‹ Geri</Text>
          </Pressable>
          <Text style={styles.topTitle}>Kitap #{id}</Text>
          <Text style={styles.topText}>
            {page + 1}/{total}
          </Text>
        </View>
      )}

      <Pressable style={styles.pageArea} onPress={() => setControls((c) => !c)}>
        <Animated.View
          style={[
            styles.page,
            { backgroundColor: pageData.bg, opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
          ]}
        >
          <Text style={styles.pageEmoji}>{pageData.emoji}</Text>
          <Text style={styles.pageText}>{pageData.text}</Text>
          {mode === "listen" && (
            <Text style={styles.highlight}>{pageData.text}</Text>
          )}
        </Animated.View>
      </Pressable>

      <Pressable style={styles.zoneLeft} onPress={() => go(page - 1)} />
      <Pressable style={styles.zoneRight} onPress={() => go(page + 1)} />

      {controls && (
        <View style={styles.controlBar}>
          <View style={styles.controlRow}>
            <Pressable style={styles.iconBtn} onPress={() => setPlaying((p) => !p)}>
              <Text style={styles.iconText}>{playing ? "⏸" : "▶"}</Text>
            </Pressable>
            <Text style={styles.time}>00:{String(page * 7).padStart(2, "0")}</Text>
            <View style={styles.scrubber}>
              <View style={{ width: `${((page + 1) / total) * 100}%`, height: 4, backgroundColor: colors.accent }} />
            </View>
            <Text style={styles.time}>01:45</Text>
            <Pressable style={styles.iconBtn} onPress={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>
              <Text style={styles.iconText}>🐢{speed}x</Text>
            </Pressable>
          </View>
          <View style={styles.controlRow}>
            <Pressable style={styles.modeChip} onPress={() => setMode(mode === "listen" ? "read" : "listen")}>
              <Text style={styles.modeText}>{mode === "listen" ? "🔊 Bana oku" : "🤫 Kendim okuyayım"}</Text>
            </Pressable>
            <Pressable style={styles.modeChip} onPress={() => setNarrator(narrator === "Anlatım" ? "Anne" : "Anlatım")}>
              <Text style={styles.modeText}>🎙️ {narrator}</Text>
            </Pressable>
            <Pressable style={styles.modeChip} onPress={() => setSleep(sleep === 0 ? 10 : sleep === 10 ? 20 : 0)}>
              <Text style={styles.modeText}>🌙 {sleep === 0 ? "—" : `${sleep}dk`}</Text>
            </Pressable>
          </View>
          {page === total - 1 && (
            <View style={styles.endOverlay}>
              <Text style={styles.endTitle}>Kitabı bitirdin! 🎉</Text>
              <Text style={styles.endText}>+20 🪙 · Quiz: 3 soru</Text>
              <View style={styles.endRow}>
                <Pressable style={styles.endBtn} onPress={() => router.replace("/home")}>
                  <Text style={styles.endBtnText}>Bitir</Text>
                </Pressable>
                <Pressable style={styles.endBtnQuiz} onPress={() => router.push(`/quiz/${id}`)}>
                  <Text style={styles.endBtnText}>Quiz'e Geç ✅</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.sm,
    backgroundColor: colors.dark,
  },
  topText: { color: colors.textOnDark, fontWeight: "600" },
  topTitle: { color: colors.muted },
  pageArea: { flex: 1, padding: spacing.sm },
  page: {
    flex: 1,
    borderRadius: radius.card,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  pageEmoji: { fontSize: 72 },
  pageText: { fontSize: 18, color: colors.textOnLight, textAlign: "center", lineHeight: 26 },
  highlight: {
    fontSize: 18,
    color: colors.accent,
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "700",
  },
  zoneLeft: { position: "absolute", left: 0, top: 60, bottom: 120, width: "30%", minWidth: MIN_TOUCH_TARGET },
  zoneRight: { position: "absolute", right: 0, top: 60, bottom: 120, width: "30%", minWidth: MIN_TOUCH_TARGET },
  controlBar: { backgroundColor: colors.dark, padding: spacing.sm, gap: spacing.sm },
  controlRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  iconBtn: { minWidth: 40, alignItems: "center" },
  iconText: { color: colors.textOnDark, fontSize: 16, fontWeight: "700" },
  time: { color: colors.muted, fontSize: 12 },
  scrubber: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.muted, opacity: 0.4 },
  modeChip: { backgroundColor: colors.darkDeep, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 6 },
  modeText: { color: colors.textOnDark, fontSize: 13, fontWeight: "600" },
  endOverlay: { alignItems: "center", gap: 6, paddingVertical: spacing.sm },
  endTitle: { color: colors.sun, fontSize: 20, fontWeight: "800" },
  endText: { color: colors.coinGold, fontWeight: "700" },
  endRow: { flexDirection: "row", gap: spacing.sm },
  endBtn: { backgroundColor: colors.darkDeep, borderRadius: radius.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  endBtnQuiz: { backgroundColor: colors.success, borderRadius: radius.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  endBtnText: { color: colors.textOnDark, fontWeight: "800" },
});
