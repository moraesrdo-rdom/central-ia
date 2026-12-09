import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  initialData,
  prepareTaskForSave,
  STORAGE_KEY,
  type CentralData,
  type EntityKind,
  type Entry,
} from "@/lib/central-data";
import { applyImportedData, type ImportMode } from "@/lib/central-csv";

interface StoreContextValue {
  data: CentralData;
  ready: boolean;
  storageError: boolean;
  today: Date | null;
  save: (kind: EntityKind, entry: Entry) => void;
  importData: (incoming: CentralData, mode: ImportMode) => boolean;
  remove: (kind: EntityKind, id: string) => void;
  toggleFavorite: (id: string) => void;
  editor: { kind: EntityKind; entry?: Entry } | null;
  openEditor: (kind: EntityKind, entry?: Entry) => void;
  closeEditor: () => void;
}
const StoreContext = createContext<StoreContextValue | null>(null);
function isStoredData(value: unknown): value is CentralData {
  if (!value || typeof value !== "object") return false;
  return ["tools", "prompts", "projects", "tasks"].every((key) => {
    const list = (value as Record<string, unknown>)[key];
    return (
      Array.isArray(list) &&
      list.every(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.category === "string" &&
          typeof item.status === "string" &&
          (item.amount === undefined ||
            (typeof item.amount === "number" && Number.isFinite(item.amount) && item.amount >= 0)),
      )
    );
  });
}
export function CentralProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CentralData>(initialData);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [editor, setEditor] = useState<StoreContextValue["editor"]>(null);
  useEffect(() => {
    setToday(new Date());
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!isStoredData(parsed)) throw new Error("Formato inválido");
        setData(parsed);
      } else localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData()));
    } catch {
      setStorageError(true);
      toast.error(
        "Não foi possível carregar os dados do navegador. Os dados existentes não serão substituídos.",
      );
    }
    setReady(true);
  }, []);
  function update(next: CentralData) {
    if (!ready) return false;
    try {
      if (storageError) throw new Error("Armazenamento indisponível");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setData(next);
      setStorageError(false);
      return true;
    } catch {
      setStorageError(true);
      toast.error("Não foi possível salvar. Verifique o armazenamento do navegador.");
      return false;
    }
  }
  function save(kind: EntityKind, entry: Entry) {
    const previous = data[kind].find((item) => item.id === entry.id);
    const exists = Boolean(previous);
    const nextEntry = kind === "tasks" ? prepareTaskForSave(entry, previous, new Date()) : entry;
    const success = update({
      ...data,
      [kind]: exists
        ? data[kind].map((item) => (item.id === entry.id ? nextEntry : item))
        : [...data[kind], nextEntry],
    });
    if (success) {
      setEditor(null);
      toast.success(exists ? "Alterações salvas." : "Registro adicionado à sua central.");
    }
  }
  function importData(incoming: CentralData, mode: ImportMode) {
    const success = update(applyImportedData(data, incoming, mode));
    if (success)
      toast.success(
        mode === "replace"
          ? "Dados substituídos pelo arquivo importado."
          : "Arquivo importado e dados mesclados com sucesso.",
      );
    return success;
  }
  function remove(kind: EntityKind, id: string) {
    const next = { ...data, [kind]: data[kind].filter((item) => item.id !== id) };
    if (kind === "projects")
      next.tasks = next.tasks.map((t) => (t.projectId === id ? { ...t, projectId: "" } : t));
    update(next);
  }
  return (
    <StoreContext.Provider
      value={{
        data,
        ready,
        storageError,
        today,
        save,
        importData,
        remove,
        toggleFavorite: (id) =>
          update({
            ...data,
            prompts: data.prompts.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)),
          }),
        editor,
        openEditor: (kind, entry) => setEditor(entry ? { kind, entry } : { kind }),
        closeEditor: () => setEditor(null),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
export function useCentral() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("CentralProvider não encontrado");
  return context;
}
