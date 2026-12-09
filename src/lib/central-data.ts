export type EntityKind = "tools" | "prompts" | "projects" | "tasks";
export interface Entry {
  id: string;
  name: string;
  category: string;
  status: string;
  link?: string;
  plan?: string;
  amount?: number;
  renewal?: string;
  purpose?: string;
  notes?: string;
  recommended?: string;
  text?: string;
  tags?: string;
  favorite?: boolean;
  objective?: string;
  deadline?: string;
  description?: string;
  projectId?: string;
  priority?: string;
  completedAt?: string;
}
export interface CentralData {
  tools: Entry[];
  prompts: Entry[];
  projects: Entry[];
  tasks: Entry[];
}
export const STORAGE_KEY = "central-de-ia-v1";
export const toolCategories = [
  "Pesquisa",
  "Texto/Copy",
  "Programação",
  "Análise de dados",
  "Imagem",
  "Vídeo",
  "Automação",
  "Outro",
];
export const promptCategories = [
  "Conteúdo",
  "Shopee",
  "Vídeos curtos",
  "Programação",
  "SQL",
  "Análise de dados",
  "Imagem",
  "Estudos",
  "Outro",
];
export const plans = ["Free", "Pago", "Teste"];
export const toolStatuses = ["Ativa", "Pausada", "Cancelada"];
export const projectStatuses = ["Planejando", "Em andamento", "Pausado", "Concluído"];
export const taskStatuses = ["Pendente", "Em andamento", "Concluída"];
export const priorities = ["Baixa", "Média", "Alta"];
export function initialData(): CentralData {
  return {
    tools: [
      {
        id: "perplexity",
        name: "Perplexity",
        link: "https://www.perplexity.ai",
        category: "Pesquisa",
        plan: "Free",
        amount: 0,
        renewal: "",
        purpose: "Pesquisa e comparação com fontes confiáveis",
        notes: "Também oferece um plano pago.",
        status: "Ativa",
      },
      {
        id: "gemini",
        name: "Gemini",
        link: "https://gemini.google.com",
        category: "Texto/Copy",
        plan: "Pago",
        amount: 0,
        renewal: "",
        purpose: "Criação de conteúdo, textos e análise",
        notes: "Informe o valor da sua assinatura e a data de renovação.",
        status: "Ativa",
      },
      {
        id: "claude",
        name: "Claude",
        link: "https://claude.ai",
        category: "Programação",
        plan: "Free",
        amount: 0,
        renewal: "",
        purpose: "Programação, revisão de código e documentos",
        status: "Ativa",
      },
      {
        id: "adapta",
        name: "Adapta",
        link: "https://adapta.org",
        category: "Outro",
        plan: "Teste",
        amount: 0,
        renewal: "",
        purpose: "Acesso a várias IAs em um único lugar",
        notes: "Também oferece acesso gratuito.",
        status: "Ativa",
      },
      {
        id: "capcut",
        name: "CapCut",
        link: "https://www.capcut.com",
        category: "Vídeo",
        plan: "Free",
        amount: 0,
        renewal: "",
        purpose: "Edição de vídeos curtos",
        status: "Ativa",
      },
      {
        id: "canva",
        name: "Canva",
        link: "https://www.canva.com",
        category: "Imagem",
        plan: "Free",
        amount: 0,
        renewal: "",
        purpose: "Imagens, artes e posts para suas redes",
        status: "Ativa",
      },
    ],
    prompts: [],
    projects: [],
    tasks: [],
  };
}
export const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
export function daysUntil(date: string, today: Date): number {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return Infinity;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - start.getTime()) / 86400000);
}
export function isRenewalSoon(date: string, today: Date): boolean {
  const days = daysUntil(date, today);
  return days >= 0 && days <= 7;
}
export function financialSummary(tools: Entry[], today: Date) {
  const paid = tools.filter((t) => t.plan === "Pago" && t.status === "Ativa");
  const monthly = paid.reduce((sum, t) => sum + (t.amount ?? 0), 0);
  const renewals = paid
    .filter((t) => t.renewal)
    .sort((a, b) => (a.renewal ?? "").localeCompare(b.renewal ?? ""));
  const upcoming = renewals.filter((t) => daysUntil(t.renewal ?? "", today) >= 0);
  return { paid, monthly, annual: monthly * 12, renewals, next: upcoming[0] };
}
export function dateLabel(date?: string) {
  if (!date) return "Sem data";
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}
export function tasksByDeadline(tasks: Entry[], today: Date): Entry[] {
  const undated = Number.MAX_SAFE_INTEGER;
  return [...tasks]
    .filter((t) => t.status !== "Concluída")
    .sort((a, b) => {
      const left = a.deadline ? daysUntil(a.deadline, today) : undated;
      const right = b.deadline ? daysUntil(b.deadline, today) : undated;
      return left - right || a.name.localeCompare(b.name, "pt-BR");
    });
}
export function upcomingTasks(tasks: Entry[], today: Date, limit = 3): Entry[] {
  return tasksByDeadline(tasks, today)
    .filter((t) => t.deadline)
    .slice(0, limit);
}
export function countdownLabel(days: number): string {
  if (!Number.isFinite(days)) return "Sem prazo";
  if (days < 0) return "Atrasada";
  if (days === 0) return "Hoje";
  if (days === 1) return "Amanhã";
  return `Em ${days} dias`;
}
export function toolCategoryStats(tools: Entry[]) {
  const categories = new Map<string, number>();
  for (const tool of tools) {
    const category = tool.category || "Sem categoria";
    categories.set(category, (categories.get(category) ?? 0) + 1);
  }
  return [...categories]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, "pt-BR"));
}
export function toolCostByCategory(tools: Entry[]) {
  const categories = new Map<string, number>();
  for (const tool of tools) {
    if (tool.plan !== "Pago" || tool.status !== "Ativa") continue;
    const category = tool.category || "Sem categoria";
    categories.set(category, (categories.get(category) ?? 0) + (tool.amount ?? 0));
  }
  return [...categories]
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value || a.category.localeCompare(b.category, "pt-BR"));
}
export function completedTasksByMonth(tasks: Entry[], reference: Date, monthCount = 6) {
  const months = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ];
  return Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(
      reference.getFullYear(),
      reference.getMonth() - monthCount + index + 1,
      1,
    );
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: `${months[date.getMonth()] ?? ""}/${String(date.getFullYear()).slice(-2)}`,
      count: tasks.filter(
        (task) =>
          task.status === "Concluída" &&
          /^\d{4}-\d{2}-\d{2}$/.test(task.completedAt ?? "") &&
          task.completedAt?.slice(0, 7) === key,
      ).length,
    };
  });
}
export function prepareTaskForSave(entry: Entry, previous: Entry | undefined, today: Date): Entry {
  if (entry.status !== "Concluída") {
    const { completedAt: _completedAt, ...withoutCompletion } = entry;
    return withoutCompletion;
  }
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
    today.getDate(),
  ).padStart(2, "0")}`;
  return { ...entry, completedAt: entry.completedAt || previous?.completedAt || date };
}
export function safeLink(link?: string): string | undefined {
  if (!link) return undefined;
  try {
    const url = new URL(link);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
export const recommendations = [
  {
    task: "Pesquisa e comparação",
    category: "Pesquisa",
    names: ["Perplexity"],
    advice:
      "Peça uma comparação com fontes, datas e links. Confira as referências antes de usar a resposta.",
  },
  {
    task: "Texto, copy e ideias",
    category: "Texto/Copy",
    names: ["Gemini"],
    advice:
      "Informe seu público, o objetivo e o tom de voz. Peça três versões para comparar e refinar.",
  },
  {
    task: "Programação e revisão de código",
    category: "Programação",
    names: ["Claude"],
    advice:
      "Compartilhe o trecho de código, o resultado esperado e os erros. Peça uma revisão com testes.",
  },
  {
    task: "Análise de dados e SQL",
    category: "Análise de dados",
    names: ["Claude", "Gemini"],
    advice:
      "Descreva as tabelas e a pergunta que quer responder. Use uma amostra sem dados pessoais.",
  },
  {
    task: "Imagem",
    category: "Imagem",
    names: ["Canva AI"],
    advice:
      "Defina o formato, as cores e o estilo da peça. No Canva, use as opções de IA para criar e ajustar a arte.",
  },
  {
    task: "Vídeo",
    category: "Vídeo",
    names: ["CapCut"],
    advice:
      "Comece com um roteiro curto e defina a duração. Use legendas, cortes e edição para finalizar o vídeo.",
  },
  {
    task: "Automação",
    category: "Automação",
    names: [],
    advice:
      "Descreva o gatilho, as etapas e o resultado esperado. Escolha uma ferramenta cadastrada na categoria Automação.",
  },
];
