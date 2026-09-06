import TitlePage from "@/components/title/title-page";

export default function Show({ preview = false }: { preview?: boolean }) {
  return <TitlePage kind="show" preview={preview} />;
}
