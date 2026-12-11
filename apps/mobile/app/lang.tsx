import { useRouter } from "expo-router";
import { AuthCard } from "../src/components/auth-card";
import { Button } from "../src/components/ui";
import { useSession } from "../src/store/session";
export default function Languages() {
  const router = useRouter();
  return (
    <AuthCard title="Language · Тил · Язык">
      {(
        [
          ["en", "English"],
          ["ky", "Кыргызча"],
          ["ru", "Русский"],
        ] as const
      ).map(([locale, label]) => (
        <Button
          key={locale}
          label={label}
          variant="secondary"
          onPress={() => {
            useSession.getState().setLocale(locale);
            router.replace("/");
          }}
        />
      ))}
    </AuthCard>
  );
}
