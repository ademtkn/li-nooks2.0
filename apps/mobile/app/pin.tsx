import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { AuthCard } from "../src/components/auth-card";
import { Avatar, Button, Field } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { MobileApiError, mobileApi } from "../src/lib/mobile-api";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
export default function Pin() {
  const router = useRouter();
  const session = useSession();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(session.locale, key);
  if (!session.user) return <Redirect href="/login-individual" />;
  if (!session.kid) return <Redirect href="/profiles" />;
  const kid = session.kid;
  async function unlock() {
    if (!/^\d{4}$/.test(pin)) {
      setError(c("invalid"));
      return;
    }
    setBusy(true);
    setError("");
    const value = pin;
    setPin("");
    try {
      await mobileApi.unlock(kid, value);
      router.replace("/home");
    } catch (e) {
      setError(c(e instanceof MobileApiError && e.kind === "offline" ? "offline" : "error"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title={kid.name} subtitle={c("pin")}>
      <Avatar uri={kid.avatarUrl} name={kid.name} size={88} />
      <Field
        label={c("pin")}
        value={pin}
        onChangeText={setPin}
        maxLength={4}
        secureTextEntry
        keyboardType="number-pad"
        autoComplete="off"
        onSubmitEditing={() => void unlock()}
        editable={!busy}
      />
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      <Button label={c("verify")} onPress={() => void unlock()} loading={busy} />
      <Button
        label={c("switchProfile")}
        variant="secondary"
        onPress={() => {
          mobileApi.switchProfile();
          router.replace("/profiles");
        }}
      />
    </AuthCard>
  );
}
