import { useRouter } from "expo-router";
import { AuthCard } from "../src/components/auth-card";
import { EmptyState } from "../src/components/ui";
import { mobileCopy } from "../src/copy";
import { useSession } from "../src/store/session";
export default function Register() {
  const router = useRouter();
  const locale = useSession((s) => s.locale);
  return (
    <AuthCard title={mobileCopy(locale, "create")}>
      <EmptyState
        title={mobileCopy(locale, "unavailable")}
        description={mobileCopy(locale, "createHint")}
        actionLabel={mobileCopy(locale, "signIn")}
        onAction={() => router.replace("/login-individual")}
      />
    </AuthCard>
  );
}
