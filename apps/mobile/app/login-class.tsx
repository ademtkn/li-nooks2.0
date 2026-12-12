import { CreateKidRequest } from "@linooks/contracts";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { AuthCard } from "../src/components/auth-card";
import { Button, Field } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { mobileApi } from "../src/lib/mobile-api";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";
export default function ClassLogin() {
  const router = useRouter();
  const locale = useSession((s) => s.locale);
  const c = (key: Parameters<typeof mobileCopy>[1]) => mobileCopy(locale, key);
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  function next() {
    const value = code.trim().toUpperCase();
    if (!value || !CreateKidRequest.shape.classCode.safeParse(value).success) {
      setError(true);
      return;
    }
    useSession.getState().setClassCode(value);
    mobileApi.switchProfile();
    router.push(useSession.getState().accessToken ? "/profiles" : "/login-individual");
  }
  return (
    <AuthCard title={c("classDoor")} subtitle={c("classCodeHint")}>
      <Field
        label={c("classCode")}
        autoCapitalize="characters"
        maxLength={10}
        value={code}
        onChangeText={(s) => {
          setCode(s);
          setError(false);
        }}
        onSubmitEditing={next}
      />
      {error && <Text style={{ color: colors.danger }}>{c("codeRequired")}</Text>}
      <Button label={c("join")} onPress={next} />
      <Text style={{ color: colors.muted, lineHeight: 22 }}>{c("classSecurity")}</Text>
    </AuthCard>
  );
}
