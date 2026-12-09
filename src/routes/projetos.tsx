import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/central/records";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/projetos")({
  head: () =>
    pageMeta(
      "Projetos",
      "Organize objetivos, prazos e tarefas vinculadas aos seus projetos na Central de IA.",
    ),
  component: Projects,
});
function Projects() {
  return <RecordsPage key="projects" kind="projects" />;
}
