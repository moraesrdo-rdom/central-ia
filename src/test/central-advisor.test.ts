import { describe, expect, it } from "vitest";
import { initialData } from "@/lib/central-data";
import { detectCategories, recommendTools } from "@/lib/central-advisor";

const tools = initialData().tools;

describe("recommendTools", () => {
  it("escolhe Claude para dúvidas de código", () => {
    const result = recommendTools("Tem um erro no meu código JavaScript", tools);
    expect(result.primary?.tool.name).toBe("Claude");
    expect(result.confident).toBe(true);
  });
  it("escolhe Perplexity para pesquisa com fontes", () => {
    expect(recommendTools("Compare celulares e mostre as fontes", tools).primary?.tool.name).toBe(
      "Perplexity",
    );
  });
  it("ignora ferramentas pausadas e sugere cadastrar", () => {
    const paused = tools.map((t) => (t.name === "CapCut" ? { ...t, status: "Pausada" } : t));
    const result = recommendTools("Quero editar um vídeo para o reels", paused);
    expect(result.primary).toBeUndefined();
    expect(result.missing).toContain("CapCut");
  });
  it("detecta categorias sem acento", () => {
    expect(detectCategories("analise esta planilha")[0]?.category).toBe("Análise de dados");
  });
});
