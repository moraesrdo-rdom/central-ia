import { describe, expect, it } from "vitest";
import {
  countdownLabel,
  completedTasksByMonth,
  financialSummary,
  initialData,
  isRenewalSoon,
  prepareTaskForSave,
  recommendations,
  safeLink,
  tasksByDeadline,
  toolCategoryStats,
  toolCostByCategory,
  upcomingTasks,
  type Entry,
} from "@/lib/central-data";
const today = new Date(2026, 11, 2);
function tool(overrides: Partial<Entry> = {}): Entry {
  return {
    id: "test",
    name: "IA de teste",
    category: "Outro",
    status: "Ativa",
    plan: "Pago",
    amount: 50,
    ...overrides,
  };
}
describe("Controle financeiro", () => {
  it("soma os valores mensais das assinaturas pagas ativas", () => {
    const summary = financialSummary(
      [
        tool({ amount: 50 }),
        tool({ amount: 25 }),
        tool({ plan: "Free", amount: 200 }),
        tool({ status: "Pausada", amount: 200 }),
        tool({ status: "Cancelada", amount: 200 }),
        tool({ plan: "Teste", amount: 200 }),
      ],
      today,
    );
    expect(summary.monthly).toBe(75);
    expect(summary.paid).toHaveLength(2);
  });
  it("estima o total anual como 12 vezes o total mensal", () => {
    expect(financialSummary([tool({ amount: 49.9 })], today).annual).toBeCloseTo(598.8);
  });
  it("alerta quando faltar 7 dias ou menos para renovar, incluindo hoje", () => {
    expect(isRenewalSoon("2026-12-09", today)).toBe(true);
    expect(isRenewalSoon("2026-12-02", today)).toBe(true);
    expect(isRenewalSoon("2026-12-10", today)).toBe(false);
    expect(isRenewalSoon("2026-12-01", today)).toBe(false);
    expect(isRenewalSoon("", today)).toBe(false);
  });
  it("seleciona a próxima renovação futura e ignora datas passadas", () => {
    const summary = financialSummary(
      [
        tool({ id: "past", renewal: "2026-12-01" }),
        tool({ id: "later", renewal: "2026-12-15" }),
        tool({ id: "next", renewal: "2026-12-05" }),
      ],
      today,
    );
    expect(summary.next?.id).toBe("next");
  });
});
describe("Dados e recomendações", () => {
  it("cadastra as seis ferramentas solicitadas sem inventar preços", () => {
    const seed = initialData();
    expect(seed.tools.map((t) => t.name)).toEqual([
      "Perplexity",
      "Gemini",
      "Claude",
      "Adapta",
      "CapCut",
      "Canva",
    ]);
    expect(seed.tools.find((t) => t.name === "Gemini")?.plan).toBe("Pago");
    expect(seed.tools.every((t) => t.amount === 0)).toBe(true);
  });
  it("recomenda Perplexity para pesquisa e Gemini para texto", () => {
    expect(recommendations.find((r) => r.task === "Pesquisa e comparação")?.names).toEqual([
      "Perplexity",
    ]);
    expect(recommendations.find((r) => r.task === "Texto, copy e ideias")?.names).toEqual([
      "Gemini",
    ]);
  });
  it("recomenda Claude para programação e Claude ou Gemini para dados", () => {
    expect(recommendations.find((r) => r.category === "Programação")?.names).toEqual(["Claude"]);
    expect(recommendations.find((r) => r.category === "Análise de dados")?.names).toEqual([
      "Claude",
      "Gemini",
    ]);
  });
  it("recomenda Canva AI para imagem, CapCut para vídeo e cadastro para automação", () => {
    expect(recommendations.find((r) => r.category === "Imagem")?.names).toEqual(["Canva AI"]);
    expect(recommendations.find((r) => r.category === "Vídeo")?.names).toEqual(["CapCut"]);
    expect(recommendations.find((r) => r.category === "Automação")?.names).toEqual([]);
  });
  it("permite somente links http e https", () => {
    expect(safeLink("https://claude.ai")).toBe("https://claude.ai/");
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
  });
});
function task(overrides: Partial<Entry> = {}): Entry {
  return {
    id: "t",
    name: "Tarefa",
    category: "Outro",
    status: "Pendente",
    ...overrides,
  };
}
describe("Prazos das tarefas", () => {
  it("ordena as pendências pelo prazo mais próximo, com as atrasadas primeiro", () => {
    const ordered = tasksByDeadline(
      [
        task({ id: "undated", name: "Sem prazo", deadline: "" }),
        task({ id: "far", name: "Longe", deadline: "2026-12-20" }),
        task({ id: "over", name: "Atrasada", deadline: "2026-11-30" }),
        task({ id: "near", name: "Perto", deadline: "2026-12-04" }),
      ],
      today,
    );
    expect(ordered.map((t) => t.id)).toEqual(["over", "near", "far", "undated"]);
  });
  it("exclui concluídas, ignora sem prazo e limita à quantidade pedida", () => {
    const list = [
      task({ id: "done", name: "Feita", deadline: "2026-12-03", status: "Concluída" }),
      task({ id: "a", name: "A", deadline: "2026-12-03" }),
      task({ id: "b", name: "B", deadline: "2026-12-05" }),
      task({ id: "c", name: "C", deadline: "2026-12-06" }),
      task({ id: "none", name: "D", deadline: "" }),
    ];
    expect(upcomingTasks(list, today, 2).map((t) => t.id)).toEqual(["a", "b"]);
    expect(upcomingTasks(list, today, 9).map((t) => t.id)).toEqual(["a", "b", "c"]);
  });
  it("descreve a contagem regressiva do prazo", () => {
    expect(countdownLabel(-2)).toBe("Atrasada");
    expect(countdownLabel(0)).toBe("Hoje");
    expect(countdownLabel(1)).toBe("Amanhã");
    expect(countdownLabel(5)).toBe("Em 5 dias");
    expect(countdownLabel(Number.POSITIVE_INFINITY)).toBe("Sem prazo");
  });
});
describe("Estatísticas", () => {
  it("agrupa todas as IAs por categoria e ordena pela quantidade", () => {
    const result = toolCategoryStats([
      tool({ id: "1", category: "Imagem" }),
      tool({ id: "2", category: "Pesquisa" }),
      tool({ id: "3", category: "Imagem" }),
      tool({ id: "4", category: "" }),
    ]);
    expect(result).toEqual([
      { category: "Imagem", count: 2 },
      { category: "Pesquisa", count: 1 },
      { category: "Sem categoria", count: 1 },
    ]);
  });
  it("soma por categoria somente valores de IAs pagas e ativas", () => {
    const result = toolCostByCategory([
      tool({ id: "1", category: "Texto/Copy", amount: 50 }),
      tool({ id: "2", category: "Texto/Copy", amount: 25 }),
      tool({ id: "3", category: "Imagem", amount: 30 }),
      tool({ id: "4", category: "Imagem", plan: "Free", amount: 100 }),
      tool({ id: "5", category: "Vídeo", status: "Pausada", amount: 100 }),
    ]);
    expect(result).toEqual([
      { category: "Texto/Copy", value: 75 },
      { category: "Imagem", value: 30 },
    ]);
  });
  it("conta conclusões nos últimos seis meses e ignora tarefas sem data", () => {
    const result = completedTasksByMonth(
      [
        task({ id: "1", status: "Concluída", completedAt: "2026-12-02" }),
        task({ id: "2", status: "Concluída", completedAt: "2026-12-20" }),
        task({ id: "3", status: "Concluída", completedAt: "2026-11-10" }),
        task({ id: "4", status: "Concluída" }),
        task({ id: "5", status: "Pendente", completedAt: "2026-12-01" }),
        task({ id: "6", status: "Concluída", completedAt: "2026-06-30" }),
      ],
      today,
      6,
    );
    expect(result.map((month) => month.key)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(result.map((month) => month.count)).toEqual([0, 0, 0, 0, 1, 2]);
    expect(result.at(-1)?.label).toBe("dez/26");
  });
});
describe("Data de conclusão", () => {
  it("registra o dia local ao concluir uma tarefa", () => {
    const completed = prepareTaskForSave(
      task({ status: "Concluída" }),
      task({ status: "Pendente" }),
      today,
    );
    expect(completed.completedAt).toBe("2026-12-02");
  });
  it("preserva a data original ao editar uma tarefa já concluída", () => {
    const completed = prepareTaskForSave(
      task({ status: "Concluída" }),
      task({ status: "Concluída", completedAt: "2026-11-20" }),
      today,
    );
    expect(completed.completedAt).toBe("2026-11-20");
  });
  it("remove a data quando a tarefa volta a ficar pendente", () => {
    const reopened = prepareTaskForSave(
      task({ status: "Pendente", completedAt: "2026-11-20" }),
      task({ status: "Concluída", completedAt: "2026-11-20" }),
      today,
    );
    expect(reopened.completedAt).toBeUndefined();
  });
});
