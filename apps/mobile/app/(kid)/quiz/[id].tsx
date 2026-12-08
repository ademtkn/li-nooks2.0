import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, MIN_TOUCH_TARGET, radius, spacing } from "../../../src/theme";
import { mockAnswerKey, mockQuiz, mockQuizBadge } from "../../../src/mocks/quizzes";

type Phase = "intro" | "question" | "result";

/** Q-01..Q-03 Quiz akışı — giriş, soru (geri bildirimli), sonuç (coin+rozet animasyonu). */
export default function QuizScreen() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const coinAnim = useRef(new Animated.Value(0)).current;
  const badgeAnim = useRef(new Animated.Value(0)).current;

  const { quiz, questions } = mockQuiz;
  const question = questions[index];

  useEffect(() => {
    if (phase === "result") {
      Animated.sequence([
        Animated.timing(coinAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(badgeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]).start();
    }
  }, [phase, coinAnim, badgeAnim]);

  const choose = (choiceId: number) => {
    if (answered) return;
    setSelected([choiceId]);
    setAnswered(true);
    if ((mockAnswerKey[question.id] ?? []).includes(choiceId)) {
      setCorrectCount((c) => c + 1);
    }
  };

  const next = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected([]);
      setAnswered(false);
    } else {
      setPhase("result");
    }
  };

  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= quiz.passingScore;

  if (phase === "intro") {
    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.emoji}>✅</Text>
          <Text style={styles.title}>{quiz.title}</Text>
          <Text style={styles.meta}>
            {questions.length} soru · geçme %{quiz.passingScore} · +{quiz.points} puan
          </Text>
          <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={() => setPhase("question")}>
            <Text style={styles.primaryText}>Başla</Text>
          </Pressable>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>Vazgeç</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (phase === "result") {
    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.emoji}>{passed ? "🎉" : "💪"}</Text>
          <Text style={styles.title}>%{score}</Text>
          <Text style={styles.meta}>
            {correctCount}/{questions.length} doğru {passed ? "— Geçtin!" : "— Tekrar dene!"}
          </Text>
          <Animated.View style={{ opacity: coinAnim, transform: [{ scale: coinAnim }] }}>
            <Text style={styles.coin}>🪙 +20 coin kazandın!</Text>
          </Animated.View>
          {passed && (
            <Animated.View style={[styles.badge, { opacity: badgeAnim, transform: [{ translateY: badgeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
              <Text style={styles.badgeText}>🏅 {mockQuizBadge.title} rozeti açıldı!</Text>
            </Animated.View>
          )}
          <View style={styles.row}>
            <Pressable
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              onPress={() => {
                setIndex(0);
                setSelected([]);
                setAnswered(false);
                setCorrectCount(0);
                setPhase("intro");
              }}
            >
              <Text style={styles.secondaryText}>Tekrar Dene</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={() => router.replace("/home")}>
              <Text style={styles.primaryText}>Bitir</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const key = mockAnswerKey[question.id] ?? [];

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={() => setPhase("intro")} hitSlop={8}>
          <Text style={styles.topText}>‹ Çık</Text>
        </Pressable>
        <View style={styles.dots}>
          {questions.map((q, i) => (
            <View key={q.id} style={[styles.dot, i === index && styles.dotActive, i < index && styles.dotDone]} />
          ))}
        </View>
        <Text style={styles.topText}>
          {index + 1}/{questions.length}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.question}>{question.text}</Text>
        {question.choices.map((choice) => {
          const isKey = key.includes(choice.id);
          const isPicked = selected.includes(choice.id);
          const showCorrect = answered && isKey;
          const showWrong = answered && isPicked && !isKey;
          return (
            <Pressable
              key={choice.id}
              onPress={() => choose(choice.id)}
              style={({ pressed }) => [
                styles.choice,
                showCorrect && styles.choiceCorrect,
                showWrong && styles.choiceWrong,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.choiceText, (showCorrect || showWrong) && styles.choiceTextBright]}>
                {showCorrect ? "✓ " : showWrong ? "✗ " : ""}
                {choice.text}
              </Text>
            </Pressable>
          );
        })}
        {answered && (
          <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={next}>
            <Text style={styles.primaryText}>{index + 1 < questions.length ? "Sonraki" : "Sonucu Gör"}</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkDeep },
  card: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  emoji: { fontSize: 64 },
  title: { color: colors.textOnDark, fontSize: 26, fontWeight: "800", textAlign: "center" },
  meta: { color: colors.muted, fontSize: 15, textAlign: "center" },
  coin: { color: colors.coinGold, fontSize: 20, fontWeight: "800" },
  badge: {
    backgroundColor: colors.coin,
    borderRadius: radius.card,
    padding: spacing.sm,
  },
  badgeText: { color: colors.textOnDark, fontWeight: "700" },
  row: { flexDirection: "row", gap: spacing.sm },
  primary: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.textOnDark, fontSize: 17, fontWeight: "800" },
  secondary: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { color: colors.textOnDark, fontWeight: "600" },
  link: { color: colors.muted, textDecorationLine: "underline" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    backgroundColor: colors.dark,
  },
  topText: { color: colors.textOnDark, fontWeight: "600" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.muted },
  dotActive: { backgroundColor: colors.accent, transform: [{ scale: 1.4 }] },
  dotDone: { backgroundColor: colors.success },
  body: { padding: spacing.lg, gap: spacing.md },
  question: { color: colors.textOnDark, fontSize: 20, fontWeight: "700", lineHeight: 28, marginBottom: spacing.sm },
  choice: {
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: radius.card,
    backgroundColor: colors.dark,
    padding: spacing.md,
    justifyContent: "center",
  },
  choiceCorrect: { backgroundColor: colors.success },
  choiceWrong: { backgroundColor: colors.danger },
  choiceText: { color: colors.textOnDark, fontSize: 16, fontWeight: "600" },
  choiceTextBright: { color: colors.textOnLight, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
