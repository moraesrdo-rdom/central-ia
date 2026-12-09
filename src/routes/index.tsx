import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/central/dashboard";
import { pageMeta } from "@/lib/page-meta";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageMeta(
      "Visão geral",
      "Organize suas ferramentas de IA, acompanhe assinaturas e reúna prompts, projetos e tarefas na sua Central de IA.",
    ),
  component: Dashboard,
});
