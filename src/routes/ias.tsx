import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/central/records";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/ias")({
  head: () =>
    pageMeta(
      "Minhas IAs",
      "Cadastre, organize e encontre suas ferramentas de IA por categoria, plano e status.",
    ),
  component: Tools,
});
function Tools() {
  return <RecordsPage key="tools" kind="tools" />;
}
