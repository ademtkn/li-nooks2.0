import { ReadingRoom } from "@/components/kid/reading-room";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.kid.title", index: false });
export default function ExplorePage() {
  return <ReadingRoom />;
}
