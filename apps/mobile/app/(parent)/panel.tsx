import { Redirect, useRouter } from "expo-router";
import { Text } from "react-native";
import { Avatar, Button, Card, EmptyState, Heading, Screen } from "../../src/components/ui";
import { mobileCopy } from "../../src/copy";
import { mobileApi, useMobileQuery } from "../../src/lib/mobile-api";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";
export default function ParentPanel() {
  const router = useRouter();
  const session = useSession();
  const query = useMobileQuery("parent-kids", mobileApi.kids, !!session.parentVerifiedAt);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(session.locale, key);
  if (!session.user || !session.parentVerifiedAt || Date.now() - session.parentVerifiedAt > 300000)
    return <Redirect href="/gate" />;
  return (
    <Screen>
      <Heading title={c("parent")} subtitle={c("parentVerified")} />
      {query.isPending ? (
        <Text>{c("loading")}</Text>
      ) : query.isError ? (
        <EmptyState
          title={c("error")}
          actionLabel={c("retry")}
          onAction={() => void query.refetch()}
        />
      ) : query.data?.length ? (
        query.data.map((kid) => (
          <Card key={kid.id}>
            <Avatar uri={kid.avatarUrl} name={kid.name} />
            <Text style={{ fontSize: 20, color: colors.navy, fontWeight: "800" }}>{kid.name}</Text>
            <Text style={{ color: colors.muted }}>
              {kid.levelCode}
              {kid.classCode ? ` · ${kid.classCode}` : ""}
            </Text>
          </Card>
        ))
      ) : (
        <EmptyState title={c("noProfiles")} description={c("noProfilesHint")} />
      )}
      <Button
        label={c("backProfiles")}
        variant="secondary"
        onPress={() => router.replace("/profiles")}
      />
      <Button
        label={c("logout")}
        onPress={() => void mobileApi.logout().finally(() => router.replace("/"))}
      />
    </Screen>
  );
}
