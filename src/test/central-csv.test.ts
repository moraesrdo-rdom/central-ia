import { describe, expect, it } from "vitest";
import { applyImportedData, CSV_HEADERS, dataToCsv, parseCentralCsv } from "@/lib/central-csv";
import type { CentralData, Entry } from "@/lib/central-data";

const empty = (): CentralData => ({ tools: [], prompts: [], projects: [], tasks: [] });
const baseTool: Entry = {
  id: "tool-1",
  name: "IA, especial",
  category: "Texto/Copy",
  status: "Ativa",
  link: "https://example.com",
  plan: "Pago",
  amount: 49.9,
  renewal: "2026-12-20",
  purpose: "Escrever; revisar",
  notes: 'Primeira linha\nSegunda "linha"',
};

describe("Exportação e importação CSV", () => {
  it("exporta o cabeçalho em português e faz a volta completa sem perder campos", () => {
    const data = empty();
    data.tools = [baseTool];
    data.prompts = [
      {
        id: "prompt-1",
        name: "Prompt",
        category: "Conteúdo",
        status: "",
        text: "Crie um texto",
        tags: "vendas;social",
        favorite: true,
        recommended: "IA, especial",
      },
    ];
    data.projects = [
      {
        id: "project-1",
        name: "Projeto",
        category: "Pessoal",
        status: "Em andamento",
        objective: "Organizar",
        deadline: "2026-12-30",
      },
    ];
    data.tasks = [
      {
        id: "task-1",
        name: "Tarefa",
        category: "Outro",
        status: "Concluída",
        description: "Fazer",
        projectId: "project-1",
        priority: "Alta",
        deadline: "2026-12-10",
        completedAt: "2026-12-09",
      },
    ];
    const csv = dataToCsv(data);
    expect(csv.startsWith("\uFEFF" + CSV_HEADERS.join(";"))).toBe(true);
    const imported = parseCentralCsv(csv);
    expect(imported.errors).toEqual([]);
    expect(imported.data).toEqual(data);
  });
  it("aceita vírgula decimal, cabeçalhos com acento e gera ID quando ausente", () => {
    const parsed = parseCentralCsv(
      "tipo;nome;categoria;status;plano;valor_mensal;renovação\nIA;Nova IA;Outro;Ativa;Pago;R$ 1.234,56;2027-01-15",
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.data.tools[0]).toMatchObject({
      name: "Nova IA",
      amount: 1234.56,
      renewal: "2027-01-15",
    });
    expect(parsed.data.tools[0]?.id).toMatch(/^csv-tools-2-nova-ia/);
  });
  it("aceita CSV separado por vírgulas com textos entre aspas", () => {
    const parsed = parseCentralCsv(
      'tipo,nome,categoria,status,texto\nPrompt,"Olá, mundo",Outro,,"Diga ""oi"""',
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.data.prompts[0]?.name).toBe("Olá, mundo");
    expect(parsed.data.prompts[0]?.text).toBe('Diga "oi"');
  });
  it("informa o registro com data inválida e bloqueia uma importação inválida", () => {
    const parsed = parseCentralCsv(
      "tipo;nome;categoria;status;prazo\nTarefa;Entrega;Outro;Pendente;31/12/2026",
    );
    expect(parsed.errors).toEqual(['Registro 2: use AAAA-MM-DD em "prazo".']);
  });
  it("rejeita valor negativo, status desconhecido e IDs repetidos no mesmo tipo", () => {
    const parsed = parseCentralCsv(
      "tipo;id;nome;categoria;status;valor_mensal\nIA;mesmo;A;Outro;Ativa;-10\nIA;mesmo;B;Outro;Inventado;20",
    );
    expect(parsed.errors).toContain('Registro 3: o ID "mesmo" está repetido.');
    expect(parsed.errors).toContain('Registro 3: o status "Inventado" não é válido.');
    expect(parsed.errors).toContain("Registro 2: informe um valor mensal válido.");
  });
  it("neutraliza fórmulas de planilha sem alterar o texto ao importar o backup", () => {
    const data = empty();
    data.prompts = [{ id: "p", name: "=PERIGO()", category: "Outro", status: "", text: "+2+3" }];
    const csv = dataToCsv(data);
    expect(csv).toContain("'=PERIGO()");
    expect(csv).toContain("'+2+3");
    expect(parseCentralCsv(csv).data.prompts[0]?.name).toBe("=PERIGO()");
    expect(parseCentralCsv(csv).data.prompts[0]?.text).toBe("+2+3");
  });
});

describe("Aplicação da importação", () => {
  it("mescla mantendo registros atuais e atualizando apenas IDs iguais", () => {
    const current = empty();
    current.tools = [baseTool, { ...baseTool, id: "tool-2", name: "Atual" }];
    const incoming = empty();
    incoming.tools = [{ ...baseTool, id: "tool-2", name: "Importada" }];
    incoming.prompts = [{ id: "new", name: "Novo", category: "Outro", status: "" }];
    const result = applyImportedData(current, incoming, "merge");
    expect(result.tools.map((tool) => tool.name)).toEqual(["IA, especial", "Importada"]);
    expect(result.prompts).toEqual(incoming.prompts);
  });
  it("substitui todos os tipos de dados e remove vínculos de projetos inexistentes", () => {
    const current = empty();
    current.tools = [baseTool];
    const incoming = empty();
    incoming.tasks = [
      {
        id: "task",
        name: "Tarefa",
        category: "Outro",
        status: "Pendente",
        projectId: "apagado",
      },
    ];
    const result = applyImportedData(current, incoming, "replace");
    expect(result.tools).toEqual([]);
    expect(result.tasks[0]?.projectId).toBe("");
  });
});
