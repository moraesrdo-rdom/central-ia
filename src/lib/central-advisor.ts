import type { Entry } from "./central-data";
import { recommendations } from "./central-data";

interface Rule {
  category: string;
  label: string;
  keywords: string[];
}

// "palavra*" = qualquer palavra que comece assim; frases com espaço valem mais.
const rules: Rule[] = [
  {
    category: "Pesquisa",
    label: "pesquisa e comparação",
    keywords: ["pesquis*", "compar*", "font*", "notici*", "atualiz*", "referenc*", "estudo*", "tendenci*", "mercado", "concorrent*", "o que e", "como funciona", "quais sao"],
  },
  {
    category: "Texto/Copy",
    label: "texto e copy",
    keywords: ["text*", "copy*", "legenda*", "roteiro*", "titulo*", "descric*", "escrev*", "redig*", "email", "e mail", "post", "posts", "artigo*", "blog", "anunci*", "resum*", "traduz*", "ideia*", "bio", "slogan", "mensagem*", "carta", "curriculo"],
  },
  {
    category: "Programação",
    label: "programação",
    keywords: ["codigo*", "program*", "bug*", "erro*", "python", "javascript", "typescript", "react", "html", "css", "api", "funcao", "script*", "deploy", "git*", "aplicativo*", "app", "site", "debug*", "refator*", "componente*"],
  },
  {
    category: "Análise de dados",
    label: "análise de dados",
    keywords: ["dado*", "planilha*", "excel", "sql", "query", "tabela*", "grafico*", "dashboard*", "metrica*", "analis*", "csv", "relatorio*", "estatistic*", "kpi", "power bi"],
  },
  {
    category: "Imagem",
    label: "imagem",
    keywords: ["imagem", "imagens", "foto*", "logo*", "arte*", "banner*", "design*", "ilustrac*", "capa*", "miniatura*", "thumbnail*", "mockup*", "poster*", "flyer*", "desenh*"],
  },
  {
    category: "Vídeo",
    label: "vídeo",
    keywords: ["video*", "reels", "shorts", "tiktok", "edicao", "editar video", "corte*", "transicao", "transicoes", "viral*", "vertical"],
  },
  {
    category: "Automação",
    label: "automação",
    keywords: ["automat*", "zapier", "n8n", "webhook*", "integr*", "fluxo*", "agendar", "rotina*", "bot", "toda semana", "todo dia"],
  },
];

const stopwords = new Set([
  "para", "como", "qual", "quais", "quero", "fazer", "minha", "meus", "minhas", "sobre", "mais",
  "preciso", "pode", "voce", "estou", "uma", "umas", "uns", "com", "que", "dos", "das", "pelo",
  "pela", "isso", "esse", "essa", "este", "esta", "ter", "ser", "tem", "melhor", "ajuda", "ajudar",
]);

export interface DetectedCategory {
  category: string;
  label: string;
  score: number;
}
export interface ToolPick {
  tool: Entry;
  score: number;
  reasons: string[];
}
export interface AdvisorResult {
  detected: DetectedCategory[];
  primary?: ToolPick;
  alternatives: ToolPick[];
  missing: string[];
  confident: boolean;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
const tokensOf = (text: string) => {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(" ") : [];
};

function keywordScore(keyword: string, tokens: string[], padded: string): number {
  if (keyword.includes(" ")) return padded.includes(` ${keyword} `) ? 2 : 0;
  if (keyword.endsWith("*")) {
    const stem = keyword.slice(0, -1);
    return tokens.some((t) => t.startsWith(stem)) ? 1 : 0;
  }
  return tokens.includes(keyword) ? 1 : 0;
}

export function detectCategories(question: string): DetectedCategory[] {
  const tokens = tokensOf(question);
  const padded = ` ${tokens.join(" ")} `;
  return rules
    .map((rule) => ({
      category: rule.category,
      label: rule.label,
      score: rule.keywords.reduce((sum, k) => sum + keywordScore(k, tokens, padded), 0),
    }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);
}

const sameTool = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase() || (a === "Canva AI" && b.toLowerCase().includes("canva"));

export function recommendTools(question: string, tools: Entry[]): AdvisorResult {
  const detected = detectCategories(question);
  const words = new Set(tokensOf(question).filter((t) => t.length >= 4 && !stopwords.has(t)));
  const active = tools.filter((t) => t.status === "Ativa");

  const picks = active
    .map((tool): ToolPick => {
      const reasons: string[] = [];
      let score = 0;
      const match = detected.find((d) => d.category === tool.category);
      if (match) {
        score += match.score * 10;
        reasons.push(`Cadastrada na categoria ${tool.category}, que combina com ${match.label}`);
      }
      const preferred = detected.find((d) =>
        recommendations.find((r) => r.category === d.category)?.names.some((n) => sameTool(n, tool.name)),
      );
      if (preferred) {
        score += match ? 3 : preferred.score * 6;
        reasons.push("É a indicação padrão para esse tipo de tarefa");
      }
      const profile = new Set(tokensOf(`${tool.name} ${tool.purpose ?? ""} ${tool.notes ?? ""} ${tool.tags ?? ""}`));
      const shared = [...words].filter((w) => profile.has(w)).slice(0, 3);
      if (shared.length) {
        score += shared.length * 2;
        reasons.push(
          tool.purpose ? `Você cadastrou para: ${tool.purpose}` : "Combina com as palavras da sua dúvida",
        );
      }
      return { tool, score, reasons };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name, "pt-BR"));

  const top = detected[0];
  const missing =
    top && !active.some((t) => t.category === top.category)
      ? (recommendations.find((r) => r.category === top.category)?.names ?? []).filter(
          (n) => !active.some((t) => sameTool(n, t.name)),
        )
      : [];

  return {
    detected,
    primary: picks[0],
    alternatives: picks.slice(1, 3),
    missing,
    confident: (picks[0]?.score ?? 0) >= 10,
  };
}
