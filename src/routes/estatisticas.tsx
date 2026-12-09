import { createFileRoute } from "@tanstack/react-router";
import { StatisticsPage } from "@/components/central/statistics";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/estatisticas")({
  head: () =>
    pageMeta(
      "Estatísticas",
      "Visualize IAs por categoria, custo mensal por categoria e tarefas concluídas por mês na sua Central de IA.",
    ),
  component: StatisticsPage,
});
