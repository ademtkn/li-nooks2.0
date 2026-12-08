import { KidHome } from "@/components/kid/kid-home";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.kidHome.title", index: false });

export default function KidHomePage() {
  return <KidHome />;
}
