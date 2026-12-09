import { createFileRoute } from "@tanstack/react-router";
import { AdvisorPage } from "@/components/central/advisor";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/qual-ia-usar")({
  head: () =>
    pageMeta(
      "Qual IA usar?",
      "Encontre uma recomendação prática de IA para pesquisa, texto, programação, dados, imagem, vídeo ou automação.",
    ),
  component: AdvisorPage,
});
