import { useState } from "react";
import {
  Boxes,
  BookOpen,
  FolderKanban,
  ListTodo,
  Search,
  Star,
  Pencil,
  Trash2,
  Copy,
  CalendarDays,
  Check,
  Circle,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  toolCategories,
  promptCategories,
  plans,
  toolStatuses,
  projectStatuses,
  taskStatuses,
  priorities,
  dateLabel,
  money,
  safeLink,
  type EntityKind,
  type Entry,
} from "@/lib/central-data";
import { useCentral } from "./store";
import {
  PageHeading,
  ToolMark,
  Badge,
  EmptyState,
  ExternalLink,
  planTone,
  statusTone,
} from "./visuals";
import { DeleteConfirmation } from "./editor";

const config = {
  tools: {
    title: "Minhas IAs",
    description: "Um lugar para cada ferramenta. Mais espaço para suas ideias.",
    icon: Boxes,
    empty: "Sua próxima IA começa aqui.",
    categories: toolCategories,
    statuses: toolStatuses,
  },
  prompts: {
    title: "Biblioteca de prompts",
    description: "Boas ideias merecem ser usadas mais de uma vez.",
    icon: BookOpen,
    empty: "Salve seu primeiro prompt.",
    categories: promptCategories,
    statuses: [],
  },
  projects: {
    title: "Projetos",
    description: "Transforme ideias em projetos. Um passo de cada vez.",
    icon: FolderKanban,
    empty: "Qual é sua próxima ideia?",
    categories: [],
    statuses: projectStatuses,
  },
  tasks: {
    title: "Tarefas",
    description: "Organize os próximos passos e mantenha tudo em movimento.",
    icon: ListTodo,
    empty: "Um novo passo para suas ideias.",
    categories: [],
    statuses: taskStatuses,
  },
};
function Filter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      className="filter-select"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
const opts = (items: string[]) => items.map((value) => ({ value, label: value }));
export function RecordsPage({ kind }: { kind: EntityKind }) {
  const { data, openEditor, save, toggleFavorite, ready, storageError } = useCentral();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [plan, setPlan] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [project, setProject] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [viewing, setViewing] = useState<Entry | null>(null);
  const c = config[kind];
  const filtered = data[kind].filter(
    (item) =>
      (!search ||
        `${item.name} ${item.tags ?? ""} ${item.text ?? ""}`
          .toLocaleLowerCase("pt-BR")
          .includes(search.toLocaleLowerCase("pt-BR"))) &&
      (!category || item.category === category) &&
      (!plan || item.plan === plan) &&
      (!status || item.status === status) &&
      (!priority || item.priority === priority) &&
      (!project || item.projectId === project) &&
      (!favorites || item.favorite),
  );
  async function copy(entry: Entry) {
    try {
      await navigator.clipboard.writeText(entry.text ?? "");
      toast.success("Prompt copiado!");
    } catch {
      toast.error("Não foi possível copiar. Abra o prompt para selecionar o texto.");
    }
  }
  return (
    <>
      <PageHeading title={c.title} description={c.description} kind={kind} />
      <div className="filters">
        <div className="search-field">
          <Search />
          <Input
            aria-label={`Buscar ${c.title.toLowerCase()}`}
            placeholder={
              kind === "prompts" ? "Buscar por título, texto ou tags..." : "Buscar pelo nome..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {c.categories.length > 0 && (
          <Filter
            label="Todas as categorias"
            options={opts(c.categories)}
            value={category}
            onChange={setCategory}
          />
        )}
        {kind === "tools" && (
          <Filter label="Todos os planos" options={opts(plans)} value={plan} onChange={setPlan} />
        )}
        {c.statuses.length > 0 && (
          <Filter
            label="Todos os status"
            options={opts(c.statuses)}
            value={status}
            onChange={setStatus}
          />
        )}
        {kind === "tasks" && (
          <>
            <Filter
              label="Todas as prioridades"
              options={opts(priorities)}
              value={priority}
              onChange={setPriority}
            />
            <Filter
              label="Todos os projetos"
              options={data.projects.map((p) => ({ value: p.id, label: p.name }))}
              value={project}
              onChange={setProject}
            />
          </>
        )}
        {kind === "prompts" && (
          <Button
            variant={favorites ? "secondary" : "outline"}
            aria-pressed={favorites}
            onClick={() => setFavorites(!favorites)}
          >
            <Star className={favorites ? "fill-warning text-warning" : ""} />
            Favoritos
          </Button>
        )}
      </div>
      <div className="section-heading">
        <h2>
          {filtered.length}{" "}
          {kind === "tools"
            ? "ferramentas"
            : kind === "prompts"
              ? "prompts"
              : kind === "projects"
                ? "projetos"
                : "tarefas"}
          <span className="subtle-count">{data[kind].length} no total</span>
        </h2>
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          icon={c.icon}
          title={data[kind].length ? "Nenhum resultado por aqui." : c.empty}
          description={
            data[kind].length
              ? "Tente outra busca ou ajuste os filtros."
              : kind === "prompts"
                ? "Guarde um prompt que funcionou bem e tenha a próxima inspiração sempre à mão."
                : kind === "projects"
                  ? "Dê um nome ao seu projeto e organize os próximos passos."
                  : kind === "tasks"
                    ? "Adicione uma tarefa e escolha o que vem primeiro."
                    : "Cadastre as ferramentas que fazem parte do seu dia a dia."
          }
          {...(data[kind].length ? {} : { kind })}
        />
      ) : (
        <div className="record-grid">
          {filtered.map((entry) => {
            const linked = data.tasks.filter((t) => t.projectId === entry.id);
            const projectName = data.projects.find((p) => p.id === entry.projectId)?.name;
            return (
              <article className="record-card" key={entry.id}>
                <div className="record-top">
                  {kind === "tools" ? (
                    <ToolMark name={entry.name} />
                  ) : (
                    <div className="stat-icon">
                      <c.icon size={19} />
                    </div>
                  )}
                  {kind === "prompts" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      title={entry.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                      aria-label={`${entry.favorite ? "Remover dos" : "Adicionar aos"} favoritos: ${entry.name}`}
                      aria-pressed={entry.favorite ?? false}
                      onClick={() => toggleFavorite(entry.id)}
                      disabled={!ready || storageError}
                    >
                      <Star
                        className={
                          entry.favorite ? "text-warning fill-warning" : "text-muted-foreground"
                        }
                      />
                    </Button>
                  ) : (
                    <Badge
                      tone={kind === "tools" ? planTone(entry.plan) : statusTone(entry.status)}
                    >
                      {kind === "tools" ? entry.plan : entry.status}
                    </Badge>
                  )}
                </div>
                <h2>{entry.name}</h2>
                {kind === "tools" && (
                  <>
                    <p className="record-text">{entry.purpose || "Finalidade não informada."}</p>
                    <div className="record-meta">
                      <span className="category-tag">{entry.category}</span>
                      <Badge tone={statusTone(entry.status)}>{entry.status}</Badge>
                      {entry.plan === "Pago" && (
                        <span>
                          {entry.amount ? `${money(entry.amount)}/mês` : "Valor não informado"}
                        </span>
                      )}
                    </div>
                    {entry.renewal && (
                      <div className="record-meta">
                        <CalendarDays size={12} />
                        Renova em {dateLabel(entry.renewal)}
                      </div>
                    )}
                    {entry.notes && <p className="record-text mt-3">{entry.notes}</p>}
                  </>
                )}
                {kind === "prompts" && (
                  <>
                    <p className="record-text prompt-preview">{entry.text}</p>
                    <div className="record-meta">
                      <span className="category-tag">{entry.category}</span>
                      {entry.recommended && <span>Para {entry.recommended}</span>}
                    </div>
                    {entry.tags && (
                      <div className="record-meta">
                        {entry.tags
                          .split(",")
                          .filter((t) => t.trim())
                          .map((tag, i) => (
                            <span key={i} className="category-tag">
                              #{tag.trim()}
                            </span>
                          ))}
                      </div>
                    )}
                    <Button
                      variant="link"
                      size="sm"
                      className="px-0 mt-2"
                      onClick={() => setViewing(entry)}
                    >
                      Ver prompt completo
                      <ArrowRight size={12} />
                    </Button>
                  </>
                )}
                {kind === "projects" && (
                  <>
                    <p className="record-text">{entry.objective || "Objetivo não informado."}</p>
                    <div className="record-meta">
                      {entry.category && <span className="category-tag">{entry.category}</span>}
                      <CalendarDays size={12} />
                      {dateLabel(entry.deadline)}
                    </div>
                    {entry.notes && <p className="record-text mt-3">{entry.notes}</p>}
                    <div className="linked-tasks">
                      <span className="text-xs text-muted-foreground">
                        {linked.filter((t) => t.status === "Concluída").length}/{linked.length}{" "}
                        tarefas concluídas
                      </span>
                      {linked.map((t) => (
                        <div className="linked-task" key={t.id}>
                          {t.status === "Concluída" ? (
                            <Check size={12} className="text-success" />
                          ) : (
                            <Circle size={10} />
                          )}
                          <span>{t.name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {kind === "tasks" && (
                  <>
                    <p className="record-text">{entry.description || "Sem descrição."}</p>
                    <div className="record-meta">
                      <Badge tone={entry.priority === "Alta" ? "amber" : ""}>
                        {entry.priority}
                      </Badge>
                      <CalendarDays size={12} />
                      {dateLabel(entry.deadline)}
                    </div>
                    {projectName && (
                      <div className="record-meta">
                        <FolderKanban size={12} />
                        {projectName}
                      </div>
                    )}
                  </>
                )}
                <div className="record-actions">
                  <div>
                    {kind === "tools" && (
                      <ExternalLink
                        {...(safeLink(entry.link) ? { link: safeLink(entry.link) } : {})}
                      />
                    )}
                    {kind === "prompts" && (
                      <Button variant="outline" size="sm" onClick={() => copy(entry)}>
                        <Copy />
                        Copiar prompt
                      </Button>
                    )}
                    {kind === "tasks" && entry.status !== "Concluída" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!ready || storageError}
                        onClick={() => save("tasks", { ...entry, status: "Concluída" })}
                      >
                        <Check />
                        Concluir
                      </Button>
                    )}
                  </div>
                  <div className="icon-actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar"
                      aria-label={`Editar ${entry.name}`}
                      onClick={() => openEditor(kind, entry)}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Excluir"
                      aria-label={`Excluir ${entry.name}`}
                      onClick={() => setDeleting(entry)}
                    >
                      <Trash2 size={14} className="text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {deleting && (
        <DeleteConfirmation kind={kind} entry={deleting} onClose={() => setDeleting(null)} />
      )}
      {viewing && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setViewing(null);
          }}
        >
          <DialogContent className="editor-content">
            <DialogHeader>
              <DialogTitle>{viewing.name}</DialogTitle>
              <DialogDescription>
                {viewing.category}
                {viewing.recommended ? ` · Para ${viewing.recommended}` : ""}
              </DialogDescription>
            </DialogHeader>
            <p className="record-text max-h-96 overflow-y-auto select-text">{viewing.text}</p>
            <Button variant="outline" onClick={() => copy(viewing)}>
              <Copy />
              Copiar prompt
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
