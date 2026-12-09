import { createFileRoute } from "@tanstack/react-router";
import { FinancePage } from "@/components/central/finance";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/assinaturas")({
  head: () =>
    pageMeta(
      "Assinaturas",
      "Acompanhe o investimento mensal, a estimativa anual e as próximas renovações das suas ferramentas de IA.",
    ),
  component: FinancePage,
});
