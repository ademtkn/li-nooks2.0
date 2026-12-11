import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { AuthCard } from "../src/components/auth-card";
import { Button } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
export default function Welcome() {
  const router = useRouter();
  const locale = useSession((s) => s.locale);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(locale, key);
  return (
    <AuthCard title={c("welcome")} subtitle={c("choose")} back={false}>
      <View style={{ gap: 16 }}>
        <Button
          label={`♙  ${c("individual")}  →`}
          onPress={() => {
            useSession.getState().setClassCode(null);
            router.push("/login-individual");
          }}
        />
        <Text style={{ color: colors.muted, textAlign: "center", lineHeight: 20 }}>
          {c("individualHint")}
        </Text>
        <Button
          label={`⌂  ${c("classDoor")}  →`}
          variant="secondary"
          onPress={() => router.push("/login-class")}
        />
        <Text style={{ color: colors.muted, textAlign: "center", lineHeight: 20 }}>
          {c("classHint")}
        </Text>
      </View>
    </AuthCard>
  );
}
