import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import {
  toolCategories,
  promptCategories,
  plans,
  toolStatuses,
  projectStatuses,
  taskStatuses,
  priorities,
  safeLink,
  type EntityKind,
  type Entry,
} from "@/lib/central-data";
import { useCentral } from "./store";
import { singular } from "./visuals";

interface FieldSpec {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  full?: boolean;
  required?: boolean;
}
const fields: Record<EntityKind, FieldSpec[]> = {
  tools: [
    { key: "name", label: "Nome", required: true },
    { key: "link", label: "Link", type: "url" },
    { key: "category", label: "Categoria", options: toolCategories },
    { key: "plan", label: "Plano", options: plans },
    { key: "amount", label: "Valor mensal (R$)", type: "number" },
    { key: "renewal", label: "Data de renovação", type: "date" },
    { key: "purpose", label: "Finalidade", full: true },
    { key: "notes", label: "Observações", type: "textarea", full: true },
    { key: "status", label: "Status", options: toolStatuses },
  ],
  prompts: [
    { key: "name", label: "Título", required: true, full: true },
    { key: "category", label: "Categoria", options: promptCategories },
    { key: "recommended", label: "IA recomendada" },
    { key: "text", label: "Texto do prompt", type: "textarea", full: true, required: true },
    { key: "tags", label: "Tags (separadas por vírgula)", full: true },
  ],
  projects: [
    { key: "name", label: "Nome", required: true, full: true },
    { key: "objective", label: "Objetivo", type: "textarea", full: true },
    { key: "category", label: "Categoria" },
    { key: "deadline", label: "Prazo", type: "date" },
    { key: "status", label: "Status", options: projectStatuses },
    { key: "notes", label: "Observações", type: "textarea", full: true },
  ],
  tasks: [
    { key: "name", label: "Título", required: true, full: true },
    { key: "description", label: "Descrição", type: "textarea", full: true },
    { key: "projectId", label: "Projeto vinculado", type: "project" },
    { key: "priority", label: "Prioridade", options: priorities },
    { key: "deadline", label: "Prazo", type: "date" },
    { key: "status", label: "Status", options: taskStatuses },
  ],
};
export function RecordEditor() {
  const { editor, closeEditor, save, data, ready, storageError } = useCentral();
  const [error, setError] = useState("");
  if (!editor) return null;
  const { kind, entry } = editor;
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();
    if (!get("name") || (kind === "prompts" && !get("text"))) {
      setError("Preencha os campos obrigatórios.");
      return;
    }
    if (get("link") && !safeLink(get("link"))) {
      setError("Use um link válido começando com https:// ou http://.");
      return;
    }
    const amount = Number(get("amount").replace(",", "."));
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Informe um valor mensal válido.");
      return;
    }
    const next: Entry = {
      ...entry,
      id: entry?.id ?? crypto.randomUUID(),
      name: get("name"),
      category: get("category"),
      status: get("status"),
      link: get("link"),
      plan: get("plan"),
      amount,
      renewal: get("renewal"),
      purpose: get("purpose"),
      notes: get("notes"),
      recommended: get("recommended"),
      text: get("text"),
      tags: get("tags"),
      favorite: form.get("favorite") === "on",
      objective: get("objective"),
      deadline: get("deadline"),
      description: get("description"),
      projectId: get("projectId"),
      priority: get("priority"),
    };
    save(kind, next);
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          closeEditor();
          setError("");
        }
      }}
    >
      <DialogContent className="editor-content">
        <DialogHeader>
          <DialogTitle>
            {entry ? "Editar" : "Adicionar"} {singular[kind]}
          </DialogTitle>
          <DialogDescription>
            {entry ? "Atualize os detalhes do seu registro." : "Um novo registro para sua central."}
          </DialogDescription>
        </DialogHeader>
        <form key={`${kind}-${entry?.id ?? "new"}`} onSubmit={submit}>
          <div className="field-grid">
            {fields[kind].map((field) => {
              const value = entry
                ? String(entry[field.key as keyof Entry] ?? "")
                : field.key === "priority"
                  ? "Média"
                  : "";
              return (
                <div className={`field ${field.full ? "full" : ""}`} key={field.key}>
                  <label htmlFor={`field-${field.key}`}>
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>
                  {field.options ? (
                    <select
                      id={`field-${field.key}`}
                      name={field.key}
                      className="field-select"
                      defaultValue={value || field.options[0]}
                    >
                      {field.options.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : field.type === "project" ? (
                    <select
                      id={`field-${field.key}`}
                      name={field.key}
                      className="field-select"
                      defaultValue={value}
                    >
                      <option value="">Sem projeto</option>
                      {data.projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={`field-${field.key}`}
                      name={field.key}
                      defaultValue={value}
                      required={field.required === true}
                      rows={field.key === "text" ? 7 : 3}
                    />
                  ) : (
                    <Input
                      id={`field-${field.key}`}
                      name={field.key}
                      type={field.type ?? "text"}
                      defaultValue={value}
                      required={field.required === true}
                      {...(field.type === "number" ? { min: 0, step: "0.01" } : {})}
                    />
                  )}
                </div>
              );
            })}
            {kind === "prompts" && (
              <label className="checkbox-label">
                <input type="checkbox" name="favorite" defaultChecked={entry?.favorite ?? false} />
                Marcar como favorito
              </label>
            )}
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive mt-4">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button type="button" variant="outline" onClick={closeEditor}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!ready || storageError}>
              Salvar {singular[kind]}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function DeleteConfirmation({
  kind,
  entry,
  onClose,
}: {
  kind: EntityKind;
  entry: Entry;
  onClose: () => void;
}) {
  const { remove, storageError } = useCentral();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="editor-content">
        <DialogHeader>
          <DialogTitle>Excluir {singular[kind]}?</DialogTitle>
          <DialogDescription>
            “{entry.name}” será excluído permanentemente.
            {kind === "projects" ? " As tarefas serão mantidas, sem vínculo com o projeto." : ""}{" "}
            Esta ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={storageError}
            onClick={() => {
              remove(kind, entry.id);
              onClose();
            }}
          >
            Excluir {singular[kind]}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
