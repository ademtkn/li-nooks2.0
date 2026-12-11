import { LoginRequest } from "@linooks/contracts";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { AuthCard } from "../../src/components/auth-card";
import { Button, Field } from "../../src/components/ui";
import { mobileCopy } from "../../src/copy";
import { MobileApiError, mobileApi } from "../../src/lib/mobile-api";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";
export default function ParentGate() {
  const router = useRouter();
  const session = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(session.locale, key);
  if (!session.user) return <Redirect href="/login-individual" />;
  async function verify() {
    const input = LoginRequest.safeParse({ username: username.trim(), password });
    setPassword("");
    if (!input.success) {
      setError(c("invalid"));
      return;
    }
    setBusy(true);
    try {
      await mobileApi.verifyParent(input.data);
      router.replace("/panel");
    } catch (e) {
      setError(
        c(
          e instanceof MobileApiError && e.code === "FORBIDDEN"
            ? "accountMismatch"
            : e instanceof MobileApiError && e.kind === "offline"
              ? "offline"
              : "error",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title={c("parent")} subtitle={c("parentHint")}>
      <Field
        label={c("username")}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoComplete="username"
      />
      <Field
        label={c("password")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={() => void verify()}
      />
      {error && <Text style={{ color: colors.danger }}>{error}</Text>}
      <Button label={c("signIn")} onPress={() => void verify()} loading={busy} />
    </AuthCard>
  );
}
