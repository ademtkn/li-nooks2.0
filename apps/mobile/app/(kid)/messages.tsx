import { EmptyState, Heading, Screen } from "../../src/components/ui";
import { mobileCopy } from "../../src/copy";
import { useSession } from "../../src/store/session";
export default function Messages() {
  const locale = useSession((s) => s.locale);
  return (
    <Screen>
      <Heading title={mobileCopy(locale, "mailbox")} />
      <EmptyState title={mobileCopy(locale, "unavailable")} />
    </Screen>
  );
}
