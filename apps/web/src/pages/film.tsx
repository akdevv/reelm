import TitlePage from "@/components/title/title-page";

export default function Film({ preview = false }: { preview?: boolean }) {
  return <TitlePage kind="film" preview={preview} />;
}
