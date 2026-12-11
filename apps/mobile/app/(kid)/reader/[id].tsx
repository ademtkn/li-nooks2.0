import type { BookDetail, BookPage, ReadingLog } from "@linooks/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { BadgeCelebration } from "../../../src/components/profile-widgets";
import { Button, Card, Dialog, EmptyState, Screen } from "../../../src/components/ui";
import { readingCopy } from "../../../src/features/reading/copy";
import {
  type ReadingReward,
  createReadingFlow,
  readingResume,
  routeBookId,
} from "../../../src/features/reading/flow";
import { createAttemptKey, mobileApi, useMobileQuery } from "../../../src/lib/mobile-api";
import { useSession } from "../../../src/store/session";
import { colors } from "../../../src/theme";

export default function ReaderScreen() {
  const params = useLocalSearchParams<{
    id: string;
    mode?: string;
    position?: string;
    visit?: string;
  }>();
  const id = routeBookId(params.id);
  const { kid, epoch, locale, verified } = useSession();
  const copy = readingCopy(locale);
  const router = useRouter();
  const book = useMobileQuery(
    `reading-book-${id}`,
    () => mobileApi.book(id ?? 0),
    Boolean(id && kid && verified),
  );
  const pages = useMobileQuery(
    `reading-pages-${id}`,
    () => mobileApi.pages(id ?? 0),
    Boolean(id && kid && verified),
  );
  // A deliberate reader visit fetches the authoritative log again, including
  // progress saved in another mode or on another device.
  const logs = useMobileQuery(
    `reading-resume:${id}:${params.mode}:${params.visit ?? "direct"}`,
    mobileApi.logs,
    Boolean(id && kid && verified),
  );
  if (!kid || !verified)
    return (
      <Screen>
        <EmptyState
          title={copy.profileRequired}
          actionLabel={copy.chooseProfile}
          onAction={() => router.replace("/profiles")}
        />
      </Screen>
    );
  if (!id || book.isError || pages.isError || logs.isError)
    return (
      <Screen>
        <EmptyState
          title={copy.unavailable}
          description={copy.error}
          actionLabel={copy.retry}
          onAction={() => {
            void book.refetch();
            void pages.refetch();
            void logs.refetch();
          }}
        />
        <Button label={copy.back} onPress={() => router.back()} />
      </Screen>
    );
  if (!book.data || !pages.data || !logs.data)
    return (
      <Screen>
        <Text style={{ color: "white" }}>{copy.loading}</Text>
      </Screen>
    );
  if (!pages.data.length)
    return (
      <Screen>
        <EmptyState
          title={copy.unavailable}
          actionLabel={copy.back}
          onAction={() => router.back()}
        />
      </Screen>
    );
  const mode =
    params.mode === "listen" && pages.data.every((page) => page.audioUrl) ? "listen" : "read";
  const resume = readingResume(logs.data, id, mode);
  return (
    <Reader
      key={`${kid.id}-${epoch}-${id}-${mode}-${String(params.visit ?? "direct").slice(0, 64)}`}
      kidId={kid.id}
      epoch={epoch}
      book={book.data}
      pages={pages.data}
      startPage={routeBookId(params.position) ?? Math.max(1, resume?.pagesRead ?? 1)}
      mode={mode}
      resume={resume}
      refresh={() => pages.refetch()}
    />
  );
}

function Reader({
  kidId,
  epoch,
  book,
  pages,
  startPage,
  mode,
  refresh,
  resume,
}: {
  kidId: number;
  epoch: number;
  book: BookDetail;
  pages: BookPage[];
  startPage: number;
  mode: "read" | "listen";
  refresh: () => Promise<unknown>;
  resume?: ReadingLog;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locale = useSession((state) => state.locale);
  const copy = readingCopy(locale);
  const { width, height } = useWindowDimensions();
  const paired = width >= 740 && width > height;
  const [index, setIndex] = useState(Math.min(pages.length - 1, startPage - 1));
  const [controls, setControls] = useState(true);
  const [settings, setSettings] = useState(false);
  const [night, setNight] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [sleepAt, setSleepAt] = useState<number | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState<ReadingReward | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [imageErrors, setImageErrors] = useState<number[]>([]);
  // Cache refreshes must not replace an in-flight or completed reading session.
  const [restored] = useState(resume);
  const active = useRef(true);
  const focused = useRef(true);
  const current = pages[Math.min(index, pages.length - 1)];
  const player = useAudioPlayer(current.audioUrl ? { uri: current.audioUrl } : null, {
    updateInterval: 250,
  });
  const audio = useAudioPlayerStatus(player);
  const flow = useMemo(
    () =>
      createReadingFlow({
        input: { kidId, bookId: book.id, mode, source: "app" },
        pageCount: pages.length,
        api: mobileApi,
        resume: restored,
        isCurrent: () =>
          active.current &&
          useSession.getState().epoch === epoch &&
          useSession.getState().kid?.id === kidId,
      }),
    [kidId, book.id, mode, pages.length, epoch, restored],
  );
  const scopeCurrent = useCallback(
    () =>
      active.current &&
      useSession.getState().epoch === epoch &&
      useSession.getState().kid?.id === kidId,
    [epoch, kidId],
  );
  useEffect(() => {
    active.current = true;
    void flow.open().catch(() => {
      if (scopeCurrent()) setError(copy.syncError);
    });
    return () => {
      active.current = false;
    };
  }, [flow, copy.syncError, scopeCurrent]);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        try {
          player.pause();
        } catch {}
      };
    }, [player]),
  );
  useEffect(() => {
    let ticks = 0;
    const timer = setInterval(() => {
      if (!scopeCurrent() || !focused.current || AppState.currentState !== "active" || reward)
        return;
      flow.tick(1);
      if (++ticks % 15 === 0)
        void flow.progress().catch(() => {
          if (scopeCurrent()) setError(copy.syncError);
        });
    }, 1000);
    return () => clearInterval(timer);
  }, [flow, reward, copy.syncError, scopeCurrent]);
  useEffect(() => {
    flow.visit(Math.min(pages.length, index + (paired ? 2 : 1)));
    const timer = setTimeout(
      () =>
        void flow
          .progress()
          .then(() => {
            if (scopeCurrent()) setError("");
          })
          .catch(() => {
            if (scopeCurrent()) setError(copy.syncError);
          }),
      600,
    );
    return () => clearTimeout(timer);
  }, [flow, index, paired, pages.length, copy.syncError, scopeCurrent]);
  useEffect(() => {
    player.pause();
  }, [player]);
  useEffect(() => {
    player.setPlaybackRate(speed);
    player.volume = volume;
  }, [player, speed, volume]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        try {
          player.pause();
        } catch {}
      }
    });
    return () => subscription.remove();
  }, [player]);
  useEffect(() => {
    if (!sleepAt) return;
    const timer = setTimeout(
      () => {
        player.pause();
        setSleepAt(null);
        setSleepMinutes(0);
        setNotice(copy.timerStopped);
      },
      Math.max(0, sleepAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [sleepAt, player, copy.timerStopped]);
  const go = useCallback(
    (direction: number) => {
      setIndex((previous) =>
        Math.min(pages.length - 1, Math.max(0, previous + direction * (paired ? 2 : 1))),
      );
    },
    [paired, pages.length],
  );
  useEffect(() => {
    if (Platform.OS !== "web") return;
    type Key = { key: string; target?: { tagName?: string }; preventDefault: () => void };
    const browser = globalThis as unknown as {
      addEventListener: (name: string, handler: (event: Key) => void) => void;
      removeEventListener: (name: string, handler: (event: Key) => void) => void;
    };
    const handler = (event: Key) => {
      if (
        !focused.current ||
        settings ||
        ["INPUT", "TEXTAREA"].includes(event.target?.tagName ?? "")
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        go(event.key === "ArrowLeft" ? -1 : 1);
      }
    };
    browser.addEventListener("keydown", handler);
    return () => browser.removeEventListener("keydown", handler);
  }, [go, settings]);
  const finalPage = index + (paired ? 2 : 1) >= pages.length;
  const mark = audio.playing
    ? current.highlightMarks?.find(
        (entry) =>
          entry.startMs <= audio.currentTime * 1000 && entry.endMs > audio.currentTime * 1000,
      )
    : null;
  async function finish() {
    setBusy(true);
    setError("");
    try {
      const result = await flow.complete();
      if (!scopeCurrent()) return;
      setReward(result);
      setCelebrate(result.newBadges.length > 0);
      player.pause();
      void queryClient.invalidateQueries({ queryKey: ["mobile", epoch] });
    } catch {
      if (scopeCurrent()) setError(copy.syncError);
    } finally {
      if (scopeCurrent()) setBusy(false);
    }
  }
  async function leave() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await flow.progress();
      if (!scopeCurrent()) return;
      await queryClient.invalidateQueries({ queryKey: ["mobile", epoch] });
      if (scopeCurrent()) router.back();
    } catch {
      if (scopeCurrent()) setError(copy.syncError);
    } finally {
      if (scopeCurrent()) setBusy(false);
    }
  }
  const shown = paired ? pages.slice(index, index + 2) : [current];
  return (
    <Screen scroll={false} contentStyle={{ padding: 0, paddingBottom: 0, gap: 0 }}>
      {controls && (
        <View style={styles.top}>
          <Button
            label={`‹ ${copy.back}`}
            variant="secondary"
            disabled={busy}
            onPress={() => void leave()}
          />
          <Text numberOfLines={2} style={styles.topTitle}>
            {book.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.settings}
            onPress={() => setSettings(true)}
            style={styles.iconButton}
          >
            <Text style={styles.icon}>⚙</Text>
          </Pressable>
        </View>
      )}
      <View style={[styles.stage, { backgroundColor: night ? colors.paperNight : colors.paper }]}>
        <View style={styles.spread}>
          {shown.map((page) => (
            <View key={page.position} style={styles.sheet}>
              {imageErrors.includes(page.position) ? (
                <EmptyState
                  title={copy.imageError}
                  actionLabel={copy.refreshMedia}
                  onAction={() => {
                    setImageErrors([]);
                    void refresh();
                  }}
                />
              ) : (
                <Image
                  source={{ uri: page.imageUrl }}
                  accessibilityLabel={`${book.title}, ${page.position}`}
                  onError={() => setImageErrors((values) => [...values, page.position])}
                  style={styles.pageImage}
                  resizeMode="contain"
                />
              )}
            </View>
          ))}
          {paired && shown.length === 1 && <View style={styles.sheet} />}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.previousPage}
          accessibilityState={{ disabled: index === 0 }}
          disabled={index === 0}
          style={[styles.zone, { left: 0, width: "30%" }]}
          onPress={() => go(-1)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={controls ? copy.hideControls : copy.showControls}
          style={[styles.zone, { left: "30%", width: "40%" }]}
          onPress={() => setControls((value) => !value)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.nextPage}
          accessibilityState={{ disabled: finalPage }}
          disabled={finalPage}
          style={[styles.zone, { right: 0, width: "30%" }]}
          onPress={() => go(1)}
        />
      </View>
      {controls && (
        <View style={styles.controls}>
          {current.text && (
            <ScrollView style={{ maxHeight: 100 }}>
              <Text style={styles.pageText}>{current.text}</Text>
              {mode === "listen" && mark && <Text style={styles.highlight}>{mark.text}</Text>}
            </ScrollView>
          )}
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.previousPage}
              accessibilityState={{ disabled: index === 0 }}
              disabled={index === 0}
              onPress={() => go(-1)}
              style={styles.iconButton}
            >
              <Text style={styles.icon}>‹</Text>
            </Pressable>
            <Text style={styles.counter}>
              {index + 1}
              {paired && index + 1 < pages.length ? `–${index + 2}` : ""} / {pages.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.nextPage}
              accessibilityState={{ disabled: finalPage }}
              disabled={finalPage}
              onPress={() => go(1)}
              style={styles.iconButton}
            >
              <Text style={styles.icon}>›</Text>
            </Pressable>
            {mode === "listen" && (
              <Button
                label={audio.playing ? copy.pause : copy.play}
                disabled={!current.audioUrl}
                onPress={() => {
                  try {
                    if (audio.playing) player.pause();
                    else player.play();
                  } catch {
                    setNotice(copy.audioError);
                  }
                }}
              />
            )}
          </View>
          {!reward && pages.every((page) => page.audioUrl) && (
            <Button
              label={mode === "read" ? copy.listen : copy.read}
              variant="secondary"
              disabled={busy}
              onPress={() => {
                setBusy(true);
                void flow
                  .progress()
                  .then(() => {
                    if (scopeCurrent())
                      router.replace({
                        pathname: "/reader/[id]",
                        params: {
                          id: String(book.id),
                          mode: mode === "read" ? "listen" : "read",
                          position: String(index + 1),
                          visit: createAttemptKey(),
                        },
                      });
                  })
                  .catch(() => {
                    if (scopeCurrent()) setError(copy.syncError);
                  })
                  .finally(() => {
                    if (scopeCurrent()) setBusy(false);
                  });
              }}
            />
          )}
          {imageErrors.length > 0 && (
            <Button
              label={copy.refreshMedia}
              variant="secondary"
              onPress={() => {
                setImageErrors([]);
                void refresh();
              }}
            />
          )}
          {mode === "listen" && (
            <Text style={styles.meta}>
              {Math.floor(audio.currentTime)} /{" "}
              {Math.ceil(audio.duration || (current.audioDurationMs ?? 0) / 1000)} s · {speed}×
            </Text>
          )}
          {(error || audio.error || notice) && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error || (audio.error ? copy.audioError : notice)}
            </Text>
          )}
          {finalPage && !reward && (
            <Button
              label={busy ? copy.completing : copy.finishBook}
              loading={busy}
              onPress={() => void finish()}
            />
          )}
          {reward && (
            <View style={{ gap: 8 }}>
              <Text style={styles.completed}>{copy.completed}</Text>
              <Text style={styles.meta}>
                +{reward.coinsEarned} {copy.coins}
              </Text>
              {book.hasQuiz && book.quiz && (
                <Button label={copy.startQuiz} onPress={() => router.push(`/quiz/${book.id}`)} />
              )}
              <Button
                label={copy.finish}
                variant="secondary"
                onPress={() => router.replace("/home")}
              />
            </View>
          )}
        </View>
      )}
      <Dialog
        visible={settings}
        title={copy.settings}
        closeLabel={copy.back}
        onClose={() => setSettings(false)}
      >
        <Text style={styles.settingLabel}>{copy.speed}</Text>
        <View style={styles.wrap}>
          {[0.5, 1, 1.5, 2].map((value) => (
            <Button
              key={value}
              label={`${value}×${speed === value ? " ✓" : ""}`}
              variant="secondary"
              onPress={() => setSpeed(value)}
            />
          ))}
        </View>
        <Text style={styles.settingLabel}>{copy.volume}</Text>
        <View style={styles.wrap}>
          {[0, 0.5, 1].map((value) => (
            <Button
              key={value}
              label={`${Math.round(value * 100)}%${volume === value ? " ✓" : ""}`}
              variant="secondary"
              onPress={() => setVolume(value)}
            />
          ))}
        </View>
        <Text style={styles.settingLabel}>{copy.sleep}</Text>
        <View style={styles.wrap}>
          {[0, 5, 10, 20].map((value) => (
            <Button
              key={value}
              label={`${value ? `${value} ${copy.minutes}` : copy.off}${sleepMinutes === value ? " ✓" : ""}`}
              variant="secondary"
              onPress={() => {
                setSleepMinutes(value);
                setSleepAt(value ? Date.now() + value * 60_000 : null);
              }}
            />
          ))}
        </View>
        <Button
          label={night ? copy.paper : copy.night}
          variant="secondary"
          onPress={() => setNight((value) => !value)}
        />
        <Button
          label={copy.refreshMedia}
          variant="secondary"
          onPress={() => {
            setImageErrors([]);
            void refresh();
          }}
        />
      </Dialog>
      <BadgeCelebration
        badges={reward?.newBadges ?? []}
        visible={celebrate}
        onClose={() => setCelebrate(false)}
        locale={locale}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  iconButton: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 28, color: colors.navy },
  top: { padding: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  topTitle: { flex: 1, color: "white", fontWeight: "800", textAlign: "center" },
  stage: { flex: 1, minHeight: 180, position: "relative" },
  spread: { flex: 1, flexDirection: "row", gap: 6, padding: 8 },
  sheet: { flex: 1, minWidth: 0 },
  pageImage: { width: "100%", height: "100%" },
  zone: { position: "absolute", top: 0, bottom: 0, minHeight: 48 },
  controls: { backgroundColor: colors.paper, padding: 12, gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  counter: { fontWeight: "800", color: colors.navy },
  pageText: { color: colors.navy, fontSize: 17, lineHeight: 26 },
  highlight: { backgroundColor: colors.sun, color: colors.navy, fontWeight: "800", padding: 8 },
  meta: { color: colors.navy, textAlign: "center", fontWeight: "600" },
  error: { color: colors.danger, fontSize: 14, textAlign: "center" },
  completed: { fontSize: 22, fontWeight: "800", color: colors.success, textAlign: "center" },
  settingLabel: { fontSize: 17, color: colors.navy, fontWeight: "800" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
