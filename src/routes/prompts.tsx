import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/central/records";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/prompts")({
  head: () =>
    pageMeta(
      "Biblioteca de prompts",
      "Salve, favorite e copie seus melhores prompts de conteúdo, programação, estudos e criação.",
    ),
  component: Prompts,
});
function Prompts() {
  return <RecordsPage key="prompts" kind="prompts" />;
}
