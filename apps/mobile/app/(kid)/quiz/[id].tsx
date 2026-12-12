import type { QuizAttemptResult, QuizQuestionsPayload } from "@linooks/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { BadgeCelebration } from "../../../src/components/profile-widgets";
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  Heading,
  Screen,
  Status,
} from "../../../src/components/ui";
import { readingCopy } from "../../../src/features/reading/copy";
import { createQuizFlow, routeBookId, scoreStars } from "../../../src/features/reading/flow";
import { createAttemptKey, mobileApi, useMobileQuery } from "../../../src/lib/mobile-api";
import { useSession } from "../../../src/store/session";
import { colors } from "../../../src/theme";

export default function QuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookId = routeBookId(id);
  const { kid, epoch, locale, verified } = useSession();
  const copy = readingCopy(locale);
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const query = useMobileQuery(
    `reading-quiz-${bookId}`,
    () => mobileApi.quiz(bookId ?? 0),
    Boolean(kid && verified && bookId),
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
  if (!bookId || query.isError)
    return (
      <Screen>
        <EmptyState
          title={copy.noQuiz}
          description={copy.error}
          actionLabel={copy.retry}
          onAction={() => void query.refetch()}
        />
        <Button label={copy.back} onPress={() => router.back()} />
      </Screen>
    );
  if (!query.data)
    return (
      <Screen>
        <Text style={{ color: "white" }}>{copy.loading}</Text>
      </Screen>
    );
  if (!query.data.questions.length)
    return (
      <Screen>
        <EmptyState title={copy.noQuiz} actionLabel={copy.back} onAction={() => router.back()} />
      </Screen>
    );
  return (
    <Quiz
      key={`${kid.id}-${epoch}-${bookId}-${attempt}`}
      kidId={kid.id}
      epoch={epoch}
      payload={query.data}
      restart={() => setAttempt((value) => value + 1)}
    />
  );
}

function Quiz({
  payload,
  kidId,
  epoch,
  restart,
}: { payload: QuizQuestionsPayload; kidId: number; epoch: number; restart: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locale = useSession((state) => state.locale);
  const copy = readingCopy(locale);
  const [phase, setPhase] = useState<"intro" | "question" | "submit" | "result">("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [exit, setExit] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const flow = useRef<ReturnType<typeof createQuizFlow> | null>(null);
  const active = useRef(true);
  const current = () =>
    active.current &&
    useSession.getState().epoch === epoch &&
    useSession.getState().kid?.id === kidId;
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const question = payload.questions[index];
  function start() {
    setError("");
    try {
      flow.current = createQuizFlow({
        payload,
        attemptKey: createAttemptKey(),
        submit: mobileApi.submitQuiz,
        isCurrent: current,
      });
      setPhase("question");
    } catch {
      setError(copy.error);
    }
  }
  async function submit() {
    if (!flow.current) return;
    setBusy(true);
    setError("");
    setPhase("submit");
    try {
      const value = await flow.current.submit();
      if (!current()) return;
      setResult(value);
      setPhase("result");
      setCelebrate(value.newBadges.length > 0);
      void queryClient.invalidateQueries({ queryKey: ["mobile", epoch] });
    } catch {
      if (current()) setError(copy.error);
    } finally {
      if (current()) setBusy(false);
    }
  }
  function next() {
    if (!selected.length || !flow.current) return;
    flow.current.choose(question.id, selected);
    if (index + 1 === payload.questions.length) void submit();
    else {
      setIndex((value) => value + 1);
      setSelected([]);
    }
  }
  return (
    <Screen>
      <View style={{ alignSelf: "flex-start" }}>
        <Button
          label={`‹ ${copy.back}`}
          variant="secondary"
          onPress={() =>
            phase === "question" || phase === "submit" ? setExit(true) : router.back()
          }
        />
      </View>
      {phase === "intro" ? (
        <Card>
          <Image
            source={require("../../../assets/mascot/LN2.png")}
            style={styles.mascot}
            resizeMode="contain"
            accessible={false}
          />
          <Text accessibilityRole="header" style={styles.title}>
            {payload.quiz.title}
          </Text>
          <Text style={styles.meta}>
            {payload.questions.length} {copy.questions} · {payload.quiz.points} {copy.points} ·{" "}
            {payload.quiz.passingScore}% {copy.passing}
          </Text>
          <Button label={copy.startQuiz} onPress={start} />
        </Card>
      ) : phase === "result" && result ? (
        <Card>
          <Text style={styles.title}>{result.passed ? copy.passed : copy.keepGoing}</Text>
          <Text accessibilityRole="header" style={styles.score}>
            {result.scorePercent}%
          </Text>
          <Text
            accessibilityLabel={`${scoreStars(result.scorePercent)} / 3 ${copy.stars}`}
            style={styles.stars}
          >
            {"★".repeat(scoreStars(result.scorePercent))}
            {"☆".repeat(3 - scoreStars(result.scorePercent))}
          </Text>
          <Text style={styles.meta}>
            {result.correctCount}/{result.totalQuestions} {copy.correct}
          </Text>
          <Status tone="success">
            +{result.coinsEarned} {copy.coins}
          </Status>
          <Text style={styles.meta}>
            {result.pointsEarned} {copy.points}
          </Text>
          {result.newBadges.map((badge) => (
            <Status key={badge.id} tone="success">
              {copy.badge}: {badge.title}
            </Status>
          ))}
          <Button label={copy.finish} onPress={() => router.replace("/home")} />
          <Button label={copy.again} variant="secondary" onPress={restart} />
        </Card>
      ) : phase === "submit" ? (
        <Card>
          <Text style={styles.title}>{busy ? copy.answerPending : copy.resultPending}</Text>
          {!busy && <Button label={copy.retry} onPress={() => void submit()} />}
        </Card>
      ) : (
        <>
          <Heading title={`${copy.question} ${index + 1}/${payload.questions.length}`} />
          <View style={styles.dots} accessibilityElementsHidden>
            {payload.questions.map((entry, position) => (
              <View
                key={entry.id}
                style={[
                  styles.dot,
                  position === index && styles.activeDot,
                  position < index && styles.doneDot,
                ]}
              />
            ))}
          </View>
          <Card>
            <Text accessibilityRole="header" style={styles.question}>
              {question.text}
            </Text>
            {question.imageUrl && (
              <Image
                source={{ uri: question.imageUrl }}
                style={styles.questionImage}
                resizeMode="contain"
                accessible={false}
              />
            )}
            <Text style={styles.meta}>
              {question.type === "true_false" ? copy.choose : copy.multiple}
            </Text>
            {question.choices.map((choice) => {
              const picked = selected.includes(choice.id);
              return (
                <Pressable
                  key={choice.id}
                  accessibilityRole={question.type === "true_false" ? "radio" : "checkbox"}
                  accessibilityLabel={choice.text}
                  accessibilityState={{ checked: picked }}
                  onPress={() =>
                    setSelected((values) =>
                      question.type === "true_false"
                        ? [choice.id]
                        : values.includes(choice.id)
                          ? values.filter((value) => value !== choice.id)
                          : [...values, choice.id],
                    )
                  }
                  style={[styles.choice, picked && styles.picked]}
                >
                  <Text style={styles.choiceText}>
                    {picked ? "✓ " : "○ "}
                    {choice.text}
                  </Text>
                </Pressable>
              );
            })}
            {selected.length > 0 && <Text style={styles.feedback}>{copy.savedAnswer}</Text>}
            <Button
              label={index + 1 === payload.questions.length ? copy.send : copy.next}
              disabled={!selected.length || busy}
              onPress={next}
            />
          </Card>
        </>
      )}
      {error && (
        <Card>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        </Card>
      )}
      <Dialog
        visible={exit}
        title={copy.exitTitle}
        closeLabel={copy.stay}
        onClose={() => setExit(false)}
      >
        <Text style={styles.meta}>{copy.exitDescription}</Text>
        <Button label={copy.stay} onPress={() => setExit(false)} />
        <Button label={copy.exit} variant="secondary" onPress={() => router.back()} />
      </Dialog>
      <BadgeCelebration
        badges={result?.newBadges ?? []}
        visible={celebrate}
        onClose={() => setCelebrate(false)}
        locale={locale}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  mascot: { width: 132, height: 132, alignSelf: "center" },
  title: {
    color: colors.navy,
    fontSize: 25,
    lineHeight: 34,
    fontWeight: "800",
    textAlign: "center",
  },
  meta: { color: colors.muted, fontSize: 16, lineHeight: 24, textAlign: "center" },
  score: { color: colors.navy, fontSize: 56, fontWeight: "800", textAlign: "center" },
  stars: { fontSize: 42, color: "#8A5B00", textAlign: "center" },
  dots: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#B5BFDA" },
  activeDot: {
    backgroundColor: colors.sun,
    borderWidth: 2,
    borderColor: "white",
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  doneDot: { backgroundColor: colors.paper },
  question: { fontSize: 25, lineHeight: 35, color: colors.navy, fontWeight: "800" },
  questionImage: { width: "100%", height: 190 },
  choice: {
    minHeight: 60,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    padding: 16,
    justifyContent: "center",
  },
  picked: { borderColor: colors.navy, backgroundColor: "#DDEFFB" },
  choiceText: { color: colors.navy, fontSize: 18, fontWeight: "700", lineHeight: 26 },
  feedback: { color: colors.success, fontSize: 15, lineHeight: 22 },
  error: { color: colors.danger, fontSize: 16 },
});
