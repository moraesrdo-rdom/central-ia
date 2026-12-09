import {
  plans,
  priorities,
  projectStatuses,
  safeLink,
  taskStatuses,
  toolStatuses,
  type CentralData,
  type EntityKind,
  type Entry,
} from "@/lib/central-data";

export const CSV_HEADERS = [
  "tipo",
  "id",
  "nome",
  "categoria",
  "status",
  "link",
  "plano",
  "valor_mensal",
  "renovacao",
  "finalidade",
  "observacoes",
  "ia_recomendada",
  "texto",
  "tags",
  "favorito",
  "objetivo",
  "prazo",
  "descricao",
  "projeto_id",
  "prioridade",
  "data_conclusao",
] as const;

export type ImportMode = "merge" | "replace";
export interface CsvImportResult {
  data: CentralData;
  errors: string[];
}

const kindLabels: Record<EntityKind, string> = {
  tools: "IA",
  prompts: "Prompt",
  projects: "Projeto",
  tasks: "Tarefa",
};
const kinds: EntityKind[] = ["tools", "prompts", "projects", "tasks"];
const defaultStatuses: Record<EntityKind, string> = {
  tools: "Ativa",
  prompts: "",
  projects: "Planejando",
  tasks: "Pendente",
};
const validStatuses: Record<EntityKind, readonly string[]> = {
  tools: toolStatuses,
  prompts: [],
  projects: projectStatuses,
  tasks: taskStatuses,
};
type OptionalStringKey =
  | "link"
  | "plan"
  | "renewal"
  | "purpose"
  | "notes"
  | "recommended"
  | "text"
  | "tags"
  | "objective"
  | "deadline"
  | "description"
  | "projectId"
  | "priority";
const stringColumns: readonly [(typeof CSV_HEADERS)[number], OptionalStringKey][] = [
  ["link", "link"],
  ["finalidade", "purpose"],
  ["observacoes", "notes"],
  ["ia_recomendada", "recommended"],
  ["texto", "text"],
  ["tags", "tags"],
  ["objetivo", "objective"],
  ["descricao", "description"],
];

function emptyData(): CentralData {
  return { tools: [], prompts: [], projects: [], tasks: [] };
}
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}
function normalizeHeader(value: string): string {
  const header = normalize(value)
    .replace(/^\uFEFF/, "")
    .replace(/[\s-]+/g, "_");
  const aliases: Record<string, string> = {
    titulo: "nome",
    valor: "valor_mensal",
    data_renovacao: "renovacao",
    recomendacao: "ia_recomendada",
    projeto: "projeto_id",
  };
  return aliases[header] ?? header;
}
function parseKind(value: string): EntityKind | undefined {
  const type = normalize(value);
  if (["ia", "ias", "ferramenta", "ferramentas", "tools"].includes(type)) return "tools";
  if (["prompt", "prompts"].includes(type)) return "prompts";
  if (["projeto", "projetos", "project", "projects"].includes(type)) return "projects";
  if (["tarefa", "tarefas", "task", "tasks"].includes(type)) return "tasks";
  return undefined;
}
function spreadsheetSafe(value: string): string {
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}
function quote(value: string): string {
  const safe = spreadsheetSafe(value);
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
function entryValue(entry: Entry, header: (typeof CSV_HEADERS)[number]): string {
  switch (header) {
    case "tipo":
      return "";
    case "id":
      return entry.id;
    case "nome":
      return entry.name;
    case "categoria":
      return entry.category;
    case "status":
      return entry.status;
    case "plano":
      return entry.plan ?? "";
    case "valor_mensal":
      return entry.amount === undefined ? "" : String(entry.amount).replace(".", ",");
    case "favorito":
      return entry.favorite === undefined ? "" : entry.favorite ? "Sim" : "Não";
    case "renovacao":
      return entry.renewal ?? "";
    case "prazo":
      return entry.deadline ?? "";
    case "projeto_id":
      return entry.projectId ?? "";
    case "prioridade":
      return entry.priority ?? "";
    case "data_conclusao":
      return entry.completedAt ?? "";
    case "link":
      return entry.link ?? "";
    case "finalidade":
      return entry.purpose ?? "";
    case "observacoes":
      return entry.notes ?? "";
    case "ia_recomendada":
      return entry.recommended ?? "";
    case "texto":
      return entry.text ?? "";
    case "tags":
      return entry.tags ?? "";
    case "objetivo":
      return entry.objective ?? "";
    case "descricao":
      return entry.description ?? "";
  }
}
export function dataToCsv(data: CentralData): string {
  const rows = [CSV_HEADERS.join(";")];
  for (const kind of kinds) {
    for (const entry of data[kind]) {
      rows.push(
        CSV_HEADERS.map((header) =>
          quote(header === "tipo" ? kindLabels[kind] : entryValue(entry, header)),
        ).join(";"),
      );
    }
  }
  return `\uFEFF${rows.join("\r\n")}\r\n`;
}
function detectDelimiter(text: string): ";" | "," {
  let semicolons = 0;
  let commas = 0;
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') index += 1;
      else quoted = !quoted;
    } else if (!quoted && char === ";") semicolons += 1;
    else if (!quoted && char === ",") commas += 1;
    else if (!quoted && (char === "\n" || char === "\r")) break;
  }
  return semicolons >= commas ? ";" : ",";
}
function parseRows(text: string): { rows: string[][]; error?: string } {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      if (char === "\r" && text[index + 1] === "\n") index += 1;
    } else {
      field += char;
    }
  }
  if (quoted) return { rows: [], error: "Há um campo com aspas abertas. Revise o arquivo CSV." };
  row.push(field);
  rows.push(row);
  return { rows: rows.filter((cells) => cells.some((cell) => cell.trim() !== "")) };
}
function generatedId(kind: EntityKind, row: number, name: string): string {
  const slug = normalize(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return `csv-${kind}-${row}-${slug || "registro"}`;
}
function validDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
function parseAmount(raw: string): number {
  let value = raw.trim().replace(/^R\$\s*/i, "");
  if (value.includes(",")) value = value.replace(/\./g, "").replace(",", ".");
  return Number(value);
}
export function parseCentralCsv(text: string): CsvImportResult {
  const data = emptyData();
  const errors: string[] = [];
  const parsed = parseRows(text.replace(/^\uFEFF/, ""));
  if (parsed.error) return { data, errors: [parsed.error] };
  const [headerRow, ...records] = parsed.rows;
  if (!headerRow) return { data, errors: ["O arquivo está vazio."] };
  const headers = headerRow.map(normalizeHeader);
  if (new Set(headers).size !== headers.length)
    errors.push("O cabeçalho contém colunas repetidas.");
  for (const required of ["tipo", "nome"])
    if (!headers.includes(required))
      errors.push(`A coluna obrigatória "${required}" está ausente.`);
  if (errors.length) return { data, errors };
  if (!records.length) return { data, errors: ["O arquivo não contém registros para importar."] };
  const seen = new Set<string>();
  records.forEach((cells, index) => {
    const row = index + 2;
    if (cells.length > headers.length) {
      errors.push(`Registro ${row}: há mais colunas do que o cabeçalho permite.`);
      return;
    }
    const get = (header: string) => {
      const column = headers.indexOf(header);
      const value = column < 0 ? "" : (cells[column] ?? "").trim();
      return /^'\s*[=+\-@]/.test(value) ? value.slice(1) : value;
    };
    const kind = parseKind(get("tipo"));
    if (!kind) {
      errors.push(`Registro ${row}: use IA, Prompt, Projeto ou Tarefa na coluna "tipo".`);
      return;
    }
    const name = get("nome");
    if (!name) {
      errors.push(`Registro ${row}: informe o nome.`);
      return;
    }
    const id = get("id") || generatedId(kind, row, name);
    const uniqueId = `${kind}:${id}`;
    if (seen.has(uniqueId)) errors.push(`Registro ${row}: o ID "${id}" está repetido.`);
    seen.add(uniqueId);
    const status = get("status") || defaultStatuses[kind];
    if (status && !validStatuses[kind].includes(status))
      errors.push(`Registro ${row}: o status "${status}" não é válido.`);
    const entry: Entry = { id, name, category: get("categoria") || "Outro", status };
    for (const [header, key] of stringColumns) {
      const value = get(header);
      if (value) entry[key] = value;
    }
    const link = get("link");
    if (link) {
      if (!safeLink(link)) errors.push(`Registro ${row}: use um link http:// ou https:// válido.`);
      else entry.link = link;
    }
    const plan = get("plano");
    if (plan) {
      if (!plans.includes(plan)) errors.push(`Registro ${row}: o plano "${plan}" não é válido.`);
      else entry.plan = plan;
    }
    const amount = get("valor_mensal");
    if (amount) {
      const value = parseAmount(amount);
      if (!Number.isFinite(value) || value < 0)
        errors.push(`Registro ${row}: informe um valor mensal válido.`);
      else entry.amount = value;
    }
    for (const [header, key] of [
      ["renovacao", "renewal"],
      ["prazo", "deadline"],
      ["data_conclusao", "completedAt"],
    ] as const) {
      const value = get(header);
      if (value) {
        if (!validDate(value)) errors.push(`Registro ${row}: use AAAA-MM-DD em "${header}".`);
        else entry[key] = value;
      }
    }
    const favorite = normalize(get("favorito"));
    if (favorite) {
      if (!["sim", "nao", "true", "false", "1", "0"].includes(favorite))
        errors.push(`Registro ${row}: use Sim ou Não na coluna "favorito".`);
      else entry.favorite = ["sim", "true", "1"].includes(favorite);
    }
    const priority = get("prioridade");
    if (priority) {
      if (!priorities.includes(priority))
        errors.push(`Registro ${row}: a prioridade "${priority}" não é válida.`);
      else entry.priority = priority;
    }
    const projectId = get("projeto_id");
    if (projectId) entry.projectId = projectId;
    data[kind].push(entry);
  });
  return { data, errors };
}
export function applyImportedData(
  current: CentralData,
  incoming: CentralData,
  mode: ImportMode,
): CentralData {
  const next = emptyData();
  for (const kind of kinds) {
    if (mode === "replace") next[kind] = [...incoming[kind]];
    else {
      const merged = new Map(current[kind].map((entry) => [entry.id, entry]));
      for (const entry of incoming[kind]) merged.set(entry.id, entry);
      next[kind] = [...merged.values()];
    }
  }
  const projectIds = new Set(next.projects.map((project) => project.id));
  next.tasks = next.tasks.map((task) =>
    task.projectId && !projectIds.has(task.projectId) ? { ...task, projectId: "" } : task,
  );
  return next;
}
