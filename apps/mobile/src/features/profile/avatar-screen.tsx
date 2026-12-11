import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, Button, Card, EmptyState, Heading, Screen, Status } from "../../components/ui";
import { mobileApi, useMobileQuery } from "../../lib/mobile-api";
import { useSession } from "../../store/session";
import { colors } from "../../theme";
import {
  BackButton,
  LoadingCard,
  ProfileError,
  ProfileGate,
  profileStyles as p,
} from "./components";
import { profileText } from "./copy";

export default function AvatarScreen() {
  const { user, kid, locale, verified, epoch } = useSession();
  const router = useRouter();
  const query = useMobileQuery("profile:avatars", mobileApi.avatars, !!kid && verified);
  const [selection, setSelection] = useState<{ epoch: number; id: number } | null>(null);
  const [operation, setOperation] = useState<{
    pending: boolean;
    error: unknown;
    epoch: number;
  } | null>(null);
  if (!kid || !verified) return <ProfileGate />;
  const items =
    query.data?.filter((item) => item.kind === "avatar" && (item.owned || item.price === 0)) ?? [];
  const selected =
    selection?.epoch === epoch ? items.find((item) => item.id === selection.id) : undefined;
  const pending = operation?.pending ?? false;
  const error = operation?.epoch === epoch ? operation.error : null;
  async function save() {
    if (!selected || pending) return;
    const captured = { userId: user?.id, kidId: kid?.id, epoch };
    setOperation({ pending: true, error: null, epoch });
    try {
      const updated = await mobileApi.updateKid({ avatarId: selected.id });
      const current = useSession.getState();
      if (!updated) throw new Error("Avatar update not confirmed");
      if (current.user?.id === captured.userId && current.kid?.id === captured.kidId) router.back();
    } catch (caught) {
      if (useSession.getState().epoch === captured.epoch)
        setOperation({ pending: false, error: caught, epoch: captured.epoch });
    } finally {
      setOperation((previous) => (previous ? { ...previous, pending: false } : null));
    }
  }
  return (
    <Screen>
      <Heading
        title={profileText(locale, "avatar")}
        subtitle={profileText(locale, "avatarLead")}
        action={<BackButton locale={locale} disabled={pending} onPress={() => router.back()} />}
      />
      <Card style={{ maxWidth: 760, width: "100%", alignSelf: "center" }}>
        <View style={s.preview}>
          <Avatar uri={selected?.imageUrl ?? kid.avatarUrl} name={kid.name} size={184} />
          <Text style={p.cardTitle}>{selected?.name ?? kid.name}</Text>
          {selected && (
            <Status tone="success">
              {profileText(locale, selected.price === 0 ? "free" : "owned")}
            </Status>
          )}
        </View>
        <Text accessibilityRole="header" style={p.sectionTitle}>
          {profileText(locale, "availableAvatars")}
        </Text>
        {query.isPending ? (
          <LoadingCard locale={locale} />
        ) : query.isError ? (
          <ProfileError
            error={query.error}
            locale={locale}
            retry={() => {
              void query.refetch();
            }}
          />
        ) : items.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={s.options}>
            {items.map((item) => (
              <Pressable
                key={item.id}
                disabled={pending}
                accessibilityRole="button"
                accessibilityLabel={item.name}
                accessibilityState={{ selected: selected?.id === item.id, disabled: pending }}
                onPress={() => setSelection({ epoch, id: item.id })}
                style={[s.option, selected?.id === item.id && s.selected]}
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={s.image}
                  resizeMode="contain"
                  accessible={false}
                />
                <Text style={[p.meta, { textAlign: "center" }]}>{item.name}</Text>
                {selected?.id === item.id && (
                  <Text style={p.cardTitle} accessible={false}>
                    ✓
                  </Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <EmptyState
            title={profileText(locale, "noAvatars")}
            description={profileText(locale, "noAvatarsHint")}
          />
        )}
        {error != null && (
          <Text accessibilityRole="alert" style={[p.body, { color: colors.danger }]}>
            {profileText(locale, "avatarError")}
          </Text>
        )}
        <Button
          label={profileText(locale, pending ? "updating" : "update")}
          onPress={() => {
            void save();
          }}
          disabled={!selected || pending}
          loading={pending}
        />
      </Card>
    </Screen>
  );
}
const s = StyleSheet.create({
  preview: {
    minHeight: 260,
    padding: 24,
    backgroundColor: colors.paper,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  options: { gap: 14, paddingVertical: 10 },
  option: {
    width: 112,
    minHeight: 150,
    borderRadius: 18,
    padding: 10,
    gap: 8,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: "white",
  },
  selected: { borderColor: colors.navy, backgroundColor: colors.paper },
  image: { width: 82, height: 82 },
});
