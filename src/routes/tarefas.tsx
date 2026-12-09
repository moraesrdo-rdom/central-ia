import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/central/records";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/tarefas")({
  head: () =>
    pageMeta(
      "Tarefas",
      "Acompanhe suas tarefas por prioridade, prazo, projeto e status, do primeiro passo à conclusão.",
    ),
  component: Tasks,
});
function Tasks() {
  return <RecordsPage key="tasks" kind="tasks" />;
}
