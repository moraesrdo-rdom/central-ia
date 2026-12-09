import {
  Asterisk,
  ArrowUpRight,
  Boxes,
  Clapperboard,
  Sparkles,
  Triangle,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EntityKind } from "@/lib/central-data";
import { useCentral } from "./store";

export function ToolMark({ name }: { name: string }) {
  const key = name.toLowerCase().includes("canva") ? "canva" : name.toLowerCase();
  return (
    <div className={`tool-mark ${key}`} aria-hidden="true">
      {key === "perplexity" ? (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M16 2v28M6 6l20 20V6L6 26V6Zm-3 7h26v13H3V13Z" />
        </svg>
      ) : key === "gemini" ? (
        <svg viewBox="0 0 32 32" fill="currentColor">
          <path d="M16 1C15 10 10 15 1 16c9 1 14 6 15 15 1-9 6-14 15-15C22 15 17 10 16 1Z" />
        </svg>
      ) : key === "claude" ? (
        <Asterisk strokeWidth={1.7} />
      ) : key === "canva" ? (
        <span className="canva-letter">C</span>
      ) : key === "capcut" ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
        >
          <path d="m5 5 23 20H6V9h22L5 29M5 3l23 20" />
        </svg>
      ) : key === "adapta" ? (
        <Triangle strokeWidth={2.4} />
      ) : (
        <Boxes />
      )}
    </div>
  );
}
export function Badge({ children, tone = "" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function planTone(plan?: string) {
  return plan === "Free" ? "green" : plan === "Pago" ? "blue" : "amber";
}
export function statusTone(status: string) {
  return ["Ativa", "Concluído", "Concluída"].includes(status)
    ? "green"
    : ["Pendente", "Planejando", "Pausada", "Pausado"].includes(status)
      ? "amber"
      : "";
}
export const singular: Record<EntityKind, string> = {
  tools: "IA",
  prompts: "prompt",
  projects: "projeto",
  tasks: "tarefa",
};
export function PageHeading({
  title,
  description,
  kind,
  children,
}: {
  title: string;
  description: string;
  kind?: EntityKind;
  children?: React.ReactNode;
}) {
  const { openEditor } = useCentral();
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">Seu espaço de trabalho</div>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      <div className="heading-actions">
        {children}
        {kind && (
          <Button
            className="add-button"
            onClick={() => openEditor(kind)}
            aria-label={`Adicionar ${singular[kind]}`}
          >
            <Plus />
            <span className="add-label">Adicionar {singular[kind]}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
export function EmptyState({
  icon: Icon = Sparkles,
  title,
  description,
  kind,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  kind?: EntityKind;
}) {
  const { openEditor } = useCentral();
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={22} />
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      {kind && (
        <Button variant="outline" onClick={() => openEditor(kind)}>
          <Plus />
          Adicionar {singular[kind]}
        </Button>
      )}
    </div>
  );
}
export function ExternalLink({
  link,
  label = "Abrir IA",
}: {
  link?: string | undefined;
  label?: string;
}) {
  return link ? (
    <Button asChild variant="ghost" size="sm">
      <a href={link} target="_blank" rel="noopener noreferrer">
        {label}
        <ArrowUpRight size={14} />
      </a>
    </Button>
  ) : (
    <span className="text-xs text-muted-foreground">Sem link</span>
  );
}
