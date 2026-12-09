import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Boxes,
  ListTodo,
  BookOpen,
  Plus,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Sparkles,
  CircleCheck,
  AlertCircle,
  FolderPlus,
  FilePlus2,
  Check,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useCentral } from "./store";
import { ToolMark, Badge, planTone, PageHeading } from "./visuals";
import {
  financialSummary,
  money,
  dateLabel,
  daysUntil,
  isRenewalSoon,
  tasksByDeadline,
  upcomingTasks,
  countdownLabel,
  safeLink,
  type EntityKind,
} from "@/lib/central-data";

export function Stat({
  label,
  value,
  icon: Icon,
  tone = "",
  children,
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  tone?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${tone}`}>
          <Icon size={15} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-footer">{children}</div>
    </div>
  );
}
function chipTone(days: number) {
  return days <= 1 ? "warning" : "";
}
export function Dashboard() {
  const { data, today, openEditor, save, ready, storageError } = useCentral();
  const [newOpen, setNewOpen] = useState(false);
  const reference = today ?? new Date(2026, 0, 1);
  const summary = financialSummary(data.tools, reference);
  const pending = tasksByDeadline(data.tasks, reference);
  const nearest = today ? upcomingTasks(data.tasks, reference, 3) : [];
  const undatedCount = pending.filter((t) => !t.deadline).length;
  const nextRenewal = summary.next;
  const nextDays = nextRenewal ? daysUntil(nextRenewal.renewal ?? "", reference) : Infinity;
  const renewalSoon = Boolean(nextRenewal && isRenewalSoon(nextRenewal.renewal ?? "", reference));
  const firstPaid = summary.paid[0];
  const laterRenewals = summary.renewals
    .filter((t) => daysUntil(t.renewal ?? "", reference) >= 0)
    .slice(1, 3);
  const missingDetails = summary.paid.some((t) => !t.renewal || !t.amount);
  const freeCount = data.tools.filter((t) => t.plan === "Free").length;
  const paidCount = data.tools.filter((t) => t.plan === "Pago").length;
  const trialCount = data.tools.filter((t) => t.plan === "Teste").length;
  const quick: { kind: EntityKind; label: string; icon: LucideIcon }[] = [
    { kind: "tools", label: "Adicionar IA", icon: Plus },
    { kind: "prompts", label: "Novo prompt", icon: FilePlus2 },
    { kind: "projects", label: "Novo projeto", icon: FolderPlus },
    { kind: "tasks", label: "Nova tarefa", icon: ListTodo },
  ];
  return (
    <>
      <PageHeading
        title="Visão geral"
        description="Suas ideias, ferramentas e projetos. Em um só lugar."
      >
        <span className="date-stamp">
          <CalendarDays size={13} />
          {today
            ? today.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" })
            : "Seu workspace"}
        </span>
        <Button className="add-button" onClick={() => setNewOpen(true)} aria-label="Novo registro">
          <Plus />
          <span className="add-label">Novo registro</span>
        </Button>
      </PageHeading>
      <section className="focus-band" aria-label="Resumo do mês">
        <article className="focus-card focus-monthly">
          <div className="focus-top">
            <span className="focus-label">Total mensal</span>
            <Link to="/assinaturas" className="section-link">
              Assinaturas
              <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="focus-value">{money(summary.monthly)}</div>
          {missingDetails && (
            <div className="focus-hint">
              <AlertCircle size={12} />
              <span>Informe o valor e a renovação das suas IAs pagas.</span>
            </div>
          )}
          <div className="focus-foot">
            <span>
              <strong>{money(summary.annual)}</strong> em 12 meses
            </span>
            <span>
              <strong>{summary.paid.length}</strong>{" "}
              {summary.paid.length === 1 ? "assinatura ativa" : "assinaturas ativas"}
            </span>
          </div>
        </article>
        <article className="focus-card">
          <div className="focus-top">
            <span className="focus-label">Próxima renovação</span>
            <Link to="/assinaturas" className="section-link" aria-label="Ver assinaturas">
              <ArrowUpRight size={13} />
            </Link>
          </div>
          {nextRenewal ? (
            <>
              <div className="focus-renewal">
                <ToolMark name={nextRenewal.name} />
                <div className="min-w-0">
                  <strong className="break-words">{nextRenewal.name}</strong>
                  <p>{dateLabel(nextRenewal.renewal)}</p>
                </div>
              </div>
              {laterRenewals.length > 0 && (
                <div className="focus-later">
                  <span className="focus-later-label">Depois</span>
                  {laterRenewals.map((tool) => (
                    <div className="focus-later-row" key={tool.id}>
                      <span className="break-words">{tool.name}</span>
                      <span>{dateLabel(tool.renewal)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="focus-foot">
                <span className={`count-chip ${renewalSoon ? "warning" : ""}`}>
                  {countdownLabel(nextDays)}
                </span>
                <span className="focus-amount">{money(nextRenewal.amount ?? 0)}</span>
              </div>
            </>
          ) : firstPaid ? (
            <div className="focus-renewal">
              <ToolMark name={firstPaid.name} />
              <div className="min-w-0">
                <strong className="break-words">{firstPaid.name}</strong>
                <p>
                  {firstPaid.renewal
                    ? `Data passada: ${dateLabel(firstPaid.renewal)}`
                    : "Renovação não informada"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto h-7 w-7"
                title="Informar renovação"
                onClick={() => openEditor("tools", firstPaid)}
              >
                <ArrowUpRight size={14} />
              </Button>
            </div>
          ) : (
            <div className="focus-empty">
              <CalendarDays size={19} />
              <strong>Nenhuma assinatura ativa</strong>
              <p>Suas próximas renovações aparecerão aqui.</p>
            </div>
          )}
        </article>
        <article className="focus-card">
          <div className="focus-top">
            <span className="focus-label">Prazo mais próximo</span>
            <Link to="/tarefas" className="section-link">
              Ver todas
              <ArrowUpRight size={12} />
            </Link>
          </div>
          {nearest.length > 0 ? (
            <div className="focus-tasks">
              {nearest.map((task) => {
                const days = daysUntil(task.deadline ?? "", reference);
                return (
                  <div className="focus-task" key={task.id}>
                    <div className="min-w-0">
                      <strong className="break-words">{task.name}</strong>
                      <p>
                        {dateLabel(task.deadline)} · {task.priority ?? "Sem prioridade"}
                      </p>
                    </div>
                    <span className={`count-chip ${chipTone(days)}`}>{countdownLabel(days)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="focus-empty">
              <ListTodo size={19} />
              <strong>Nenhuma tarefa com prazo</strong>
              <p>
                {undatedCount > 0
                  ? `${undatedCount} ${undatedCount === 1 ? "tarefa sem prazo" : "tarefas sem prazo"}`
                  : "Defina um prazo para ver o aviso aqui."}
              </p>
              <Button variant="ghost" size="sm" onClick={() => openEditor("tasks")}>
                <Plus />
                Criar tarefa
              </Button>
            </div>
          )}
        </article>
      </section>
      <div className="stats-grid three-up">
        <Stat
          label="IAs cadastradas"
          value={data.tools.length.toString().padStart(2, "0")}
          icon={Boxes}
          tone="green"
        >
          <span>
            <strong>{freeCount}</strong> gratuitas
          </span>
          <span>
            <strong>{paidCount}</strong> pagas
          </span>
          {trialCount > 0 && (
            <span>
              <strong>{trialCount}</strong> teste
            </span>
          )}
        </Stat>
        <Stat
          label="Tarefas pendentes"
          value={pending.length.toString().padStart(2, "0")}
          icon={ListTodo}
          tone="amber"
        >
          <span>{pending.filter((t) => t.priority === "Alta").length} de alta prioridade</span>
        </Stat>
        <Stat
          label="Prompts salvos"
          value={data.prompts.length.toString().padStart(2, "0")}
          icon={BookOpen}
        >
          <span>{data.prompts.filter((p) => p.favorite).length} favoritos na biblioteca</span>
        </Stat>
      </div>
      <div className="dashboard-columns">
        <section>
          <div className="section-heading">
            <h2>
              Suas ferramentas<span className="subtle-count">{data.tools.length}</span>
            </h2>
            <Link to="/ias" className="section-link">
              Ver todas
              <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="tools-grid">
            {data.tools.slice(0, 6).map((tool) => (
              <article className="tool-card" key={tool.id}>
                <div className="tool-card-top">
                  <ToolMark name={tool.name} />
                  <Badge tone={planTone(tool.plan)}>{tool.plan}</Badge>
                </div>
                <h3 className="tool-name">{tool.name}</h3>
                <p className="tool-purpose">
                  {tool.purpose || "Sua próxima ferramenta de criação."}
                </p>
                <div className="tool-card-bottom">
                  <span className="category-tag">{tool.category}</span>
                  {safeLink(tool.link) ? (
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      title={`Abrir ${tool.name}`}
                    >
                      <a
                        href={safeLink(tool.link)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir ${tool.name}`}
                      >
                        <ArrowUpRight size={13} />
                      </a>
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => openEditor("tools", tool)}
                      title="Editar IA"
                    >
                      <Plus />
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {data.tools.length === 0 && (
            <div className="task-empty">
              <strong>Suas ferramentas começam aqui.</strong>
              <Button variant="link" onClick={() => openEditor("tools")}>
                <Plus />
                Adicionar IA
              </Button>
            </div>
          )}
          <div className="quick-section">
            <div className="section-heading">
              <h2>Atalhos rápidos</h2>
            </div>
            <div className="quick-actions">
              {quick.map((q) => (
                <Button
                  variant="outline"
                  className="quick-action"
                  key={q.kind}
                  onClick={() => openEditor(q.kind)}
                >
                  <q.icon size={15} />
                  {q.label}
                </Button>
              ))}
            </div>
          </div>
        </section>
        <aside className="dashboard-aside">
          <section className="side-section">
            <div className="section-heading">
              <h2>
                Para fazer<span className="subtle-count">{pending.length}</span>
              </h2>
              <Link to="/tarefas" className="section-link">
                Ver todas
                <ArrowUpRight size={13} />
              </Link>
            </div>
            {pending.length === 0 ? (
              <div className="task-empty">
                <div className="empty-icon">
                  <CircleCheck size={23} strokeWidth={1.4} />
                </div>
                <strong>Tudo em dia por aqui</strong>
                <p>Um espaço livre para suas próximas ideias.</p>
                <Button variant="ghost" size="sm" onClick={() => openEditor("tasks")}>
                  <Plus />
                  Criar tarefa
                </Button>
              </div>
            ) : (
              pending.slice(0, 6).map((task) => {
                const days = task.deadline ? daysUntil(task.deadline, reference) : Infinity;
                return (
                  <div className="renewal-item" key={task.id}>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      aria-label={`Concluir ${task.name}`}
                      disabled={!ready || storageError}
                      onClick={() => save("tasks", { ...task, status: "Concluída" })}
                    >
                      <Check size={12} />
                    </Button>
                    <div className="min-w-0">
                      <strong className="break-words">{task.name}</strong>
                      <p>
                        {task.deadline ? dateLabel(task.deadline) : "Sem prazo"} ·{" "}
                        {task.priority ?? "Sem prioridade"}
                      </p>
                    </div>
                    {task.deadline && (
                      <span className={`count-chip ${chipTone(days)}`}>{countdownLabel(days)}</span>
                    )}
                  </div>
                );
              })
            )}
          </section>
        </aside>
      </div>
      <section className="recommend-band">
        <span className="recommend-icon">
          <Sparkles size={22} strokeWidth={1.6} />
        </span>
        <div>
          <h2>A ferramenta certa para sua próxima ideia.</h2>
          <p>Não sabe por onde começar? Descubra qual IA usar.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/qual-ia-usar">
            Encontrar minha IA
            <ArrowRight size={14} />
          </Link>
        </Button>
      </section>
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="editor-content">
          <DialogHeader>
            <DialogTitle>O que vamos criar?</DialogTitle>
            <DialogDescription>Escolha um novo registro para sua central.</DialogDescription>
          </DialogHeader>
          {quick.map((q) => (
            <Button
              key={q.kind}
              variant="outline"
              className="justify-start h-12"
              onClick={() => {
                setNewOpen(false);
                openEditor(q.kind);
              }}
            >
              <q.icon />
              {q.label}
              <ArrowRight className="ml-auto" />
            </Button>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
