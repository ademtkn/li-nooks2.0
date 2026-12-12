import { CreateKidRequest } from "@linooks/contracts";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AuthCard } from "../src/components/auth-card";
import { Avatar, Button, Card, Dialog, EmptyState, Field } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { MobileApiError, mobileApi, useMobileQuery } from "../src/lib/mobile-api";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
export default function Profiles() {
  const router = useRouter();
  const session = useSession();
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(session.locale, key);
  const query = useMobileQuery("profiles", mobileApi.kids, !!session.user);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!session.user) return <Redirect href="/login-individual" />;
  const kids = (query.data ?? []).filter(
    (k) => !session.classCode || k.classCode?.toUpperCase() === session.classCode,
  );
  async function create() {
    const input = CreateKidRequest.safeParse({
      name: name.trim(),
      birthYear: Number(year),
      pin,
      ...(session.classCode ? { classCode: session.classCode } : {}),
    });
    if (!input.success) {
      setError(c("invalid"));
      return;
    }
    setBusy(true);
    setError("");
    setPin("");
    try {
      await mobileApi.createKid(input.data);
      await query.refetch();
      setOpen(false);
      setName("");
      setYear("");
    } catch (e) {
      setError(c(e instanceof MobileApiError && e.kind === "offline" ? "offline" : "error"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthCard title={c("profiles")} subtitle={c("profilesHint")}>
      <Text style={{ color: colors.muted, textAlign: "center" }}>
        {session.classCode ?? session.user.name}
      </Text>
      {query.isPending ? (
        <Text>{c("loading")}</Text>
      ) : query.isError ? (
        <EmptyState
          title={c("error")}
          actionLabel={c("retry")}
          onAction={() => void query.refetch()}
        />
      ) : kids.length ? (
        kids.map((kid) => (
          <Pressable
            key={kid.id}
            accessibilityRole="button"
            accessibilityLabel={`${kid.name}, ${c("pin")}`}
            style={{
              minHeight: 88,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.cardEdge,
              borderRadius: 20,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
            }}
            onPress={() => {
              session.setKid(kid);
              router.push("/pin");
            }}
          >
            <Avatar uri={kid.avatarUrl} name={kid.name} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: colors.navy }}>
                {kid.name}
              </Text>
              <Text style={{ color: colors.muted }}>
                {kid.levelCode}
                {kid.classCode ? ` · ${kid.classCode}` : ""}
              </Text>
            </View>
            <Text style={{ fontSize: 22, color: colors.navy }}>♙</Text>
          </Pressable>
        ))
      ) : (
        <EmptyState
          title={c(session.classCode ? "noClassProfiles" : "noProfiles")}
          description={c(session.classCode ? "noClassProfilesHint" : "noProfilesHint")}
        />
      )}
      <Button label={c("addChild")} variant="secondary" onPress={() => setOpen(true)} />
      <Button
        label={c("logout")}
        variant="ghost"
        onPress={() => {
          void mobileApi.logout().finally(() => router.replace("/"));
        }}
      />
      <Dialog
        visible={open}
        onClose={() => {
          if (!busy) {
            setOpen(false);
            setPin("");
          }
        }}
        title={c("addChild")}
        closeLabel={c("close")}
      >
        <Field label={c("name")} value={name} onChangeText={setName} maxLength={60} />
        <Field
          label={c("birthYear")}
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          maxLength={4}
        />
        <Field
          label={c("pin")}
          value={pin}
          onChangeText={setPin}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
        />
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        <Button label={c("addChild")} onPress={() => void create()} loading={busy} />
      </Dialog>
    </AuthCard>
  );
}
