import { LoginRequest } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { AuthCard } from "../src/components/auth-card";
import { Button, Field } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { MobileApiError, mobileApi } from "../src/lib/mobile-api";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
export default function IndividualLogin() {
  const router = useRouter();
  const locale = useSession((s) => s.locale);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(locale, key);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (busy) return;
    const parsed = LoginRequest.safeParse({ username: username.trim(), password });
    setPassword("");
    if (!parsed.success) {
      setError(c("invalid"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await mobileApi.login(parsed.data);
      router.replace("/profiles");
    } catch (e) {
      setError(c(e instanceof MobileApiError && e.kind === "offline" ? "offline" : "error"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title={c("signIn")}>
      <Field
        label={c("username")}
        autoComplete="username"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
        editable={!busy}
      />
      <Field
        label={c("password")}
        autoComplete="current-password"
        secureTextEntry={!visible}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => void submit()}
        editable={!busy}
      />
      <Button
        label={c(visible ? "hide" : "show")}
        variant="ghost"
        onPress={() => setVisible(!visible)}
      />
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      <Button label={c("signIn")} onPress={() => void submit()} loading={busy} />
      <Button label={c("create")} variant="secondary" onPress={() => router.push("/register")} />
    </AuthCard>
  );
}
