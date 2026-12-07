import { KidHome } from "@/components/panels/kid-home";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.kidHome.title", index: false });

export default function KidHomePage() {
  return (
    <div className="lk-page">
      <KidHome />
    </div>
  );
}
