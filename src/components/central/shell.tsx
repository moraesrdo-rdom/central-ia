import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Boxes,
  BookOpen,
  FolderKanban,
  ListTodo,
  CreditCard,
  Sparkles,
  Search,
  ChevronRight,
  MoreHorizontal,
  UserRound,
  HardDrive,
  Plus,
  ArrowUpRight,
  DatabaseBackup,
  ChartNoAxesCombined,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { CentralProvider, useCentral } from "./store";
import { RecordEditor } from "./editor";
import { DataTransfer } from "./data-transfer";
import type { EntityKind } from "@/lib/central-data";

export const navigation = [
  { to: "/", label: "Visão geral", short: "Início", icon: LayoutDashboard },
  { to: "/ias", label: "Minhas IAs", short: "IAs", icon: Boxes },
  { to: "/prompts", label: "Biblioteca de prompts", short: "Prompts", icon: BookOpen },
  { to: "/projetos", label: "Projetos", short: "Projetos", icon: FolderKanban },
  { to: "/tarefas", label: "Tarefas", short: "Tarefas", icon: ListTodo },
  { to: "/assinaturas", label: "Assinaturas", short: "Assinaturas", icon: CreditCard },
  {
    to: "/estatisticas",
    label: "Estatísticas",
    short: "Estatísticas",
    icon: ChartNoAxesCombined,
  },
  { to: "/qual-ia-usar", label: "Qual IA usar?", short: "Qual IA usar?", icon: Sparkles },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <CentralProvider>
      <Shell>{children}</Shell>
      <Toaster position="top-right" theme="dark" />
    </CentralProvider>
  );
}
function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data, ready, storageError, openEditor } = useCentral();
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
  const current = navigation.find((item) => item.to === pathname) ?? navigation[0];
  const kinds: EntityKind[] = ["tools", "prompts", "projects", "tasks"];
  const labels = { tools: "IA", prompts: "Prompt", projects: "Projeto", tasks: "Tarefa" };
  const results = search.trim()
    ? kinds
        .flatMap((kind) =>
          data[kind]
            .filter((item) =>
              `${item.name} ${item.category} ${item.text ?? ""} ${item.tags ?? ""}`
                .toLocaleLowerCase("pt-BR")
                .includes(search.trim().toLocaleLowerCase("pt-BR")),
            )
            .map((entry) => ({ kind, entry })),
        )
        .slice(0, 30)
    : [];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <Sparkles size={21} strokeWidth={1.8} />
          </span>
          <div>
            Central de IA<div className="brand-caption">Menos abas. Mais possibilidades.</div>
          </div>
        </Link>
        <div className="nav-label">Workspace</div>
        <nav aria-label="Navegação principal">
          {navigation.slice(0, 5).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${pathname === item.to ? "active" : ""}`}
              aria-current={pathname === item.to ? "page" : undefined}
            >
              <item.icon />
              {item.label}
              {item.to === "/ias" && <span className="nav-count">{data.tools.length}</span>}
            </Link>
          ))}
          <div className="nav-label">Organização</div>
          {navigation.slice(5).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${pathname === item.to ? "active" : ""}`}
            >
              <item.icon />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-status">
            <span className="status-dot" />
            <span>
              {storageError
                ? "Armazenamento indisponível"
                : ready
                  ? "Salvo neste navegador"
                  : "Carregando sua central"}
            </span>
          </div>
          <button
            type="button"
            className="workspace-profile"
            onClick={() => setDataOpen(true)}
            aria-label="Abrir exportação e importação de dados"
          >
            <span className="profile-avatar">
              <UserRound size={16} />
            </span>
            <div>
              <strong>Meu workspace</strong>
              <p>Exportar ou importar CSV</p>
            </div>
            <DatabaseBackup size={14} className="ml-auto text-muted-foreground" />
          </button>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <Link to="/" className="mobile-brand">
            <span className="brand-symbol">
              <Sparkles size={18} />
            </span>
            Central de IA
          </Link>
          <div className="breadcrumb">
            <LayoutDashboard size={13} />
            <span>Workspace</span>
            <ChevronRight size={12} />
            <span>{current.label}</span>
          </div>
          <div className="topbar-actions">
            <Button
              variant="ghost"
              className="global-search"
              aria-label="Buscar na central"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={15} />
              <span>Buscar na sua central...</span>
              <kbd>⌘ K</kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="data-transfer-trigger"
              aria-label="Exportar e importar dados"
              title="Dados e backup"
              onClick={() => setDataOpen(true)}
            >
              <DatabaseBackup size={17} />
            </Button>
          </div>
        </header>
        <div className="content">
          {storageError && (
            <div role="alert" className="notice storage-error">
              O armazenamento está indisponível. Seus dados existentes não serão substituídos; novos
              registros não poderão ser salvos.
            </div>
          )}
          {children}
          <footer className="page-footer">
            <span>Central de IA · Seu universo de possibilidades.</span>
            <span className="flex items-center gap-1.5">
              <HardDrive size={10} />
              Dados locais, sempre seus.
            </span>
          </footer>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Navegação no celular">
        {navigation.slice(0, 4).map((item) => (
          <Link to={item.to} key={item.to} className={pathname === item.to ? "active" : ""}>
            <item.icon />
            <span>{item.short}</span>
          </Link>
        ))}
        <Button
          variant="ghost"
          className={navigation.slice(4).some((item) => item.to === pathname) ? "active" : ""}
          onClick={() => setMoreOpen(true)}
        >
          <MoreHorizontal />
          <span>Mais</span>
        </Button>
      </nav>
      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="editor-content">
          <DialogHeader>
            <DialogTitle>Sua central</DialogTitle>
            <DialogDescription>Organização e possibilidades.</DialogDescription>
          </DialogHeader>
          {navigation.slice(4).map((item) => (
            <Button asChild variant="ghost" className="justify-start h-12" key={item.to}>
              <Link to={item.to} onClick={() => setMoreOpen(false)}>
                <item.icon />
                {item.label}
                <ChevronRight className="ml-auto" />
              </Link>
            </Button>
          ))}
          <Button
            variant="ghost"
            className="justify-start h-12 border-t border-border rounded-none mt-2"
            onClick={() => {
              setMoreOpen(false);
              setDataOpen(true);
            }}
          >
            <DatabaseBackup />
            Dados e backup
            <ChevronRight className="ml-auto" />
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="editor-content">
          <DialogHeader>
            <DialogTitle>Buscar na central</DialogTitle>
            <DialogDescription>Encontre suas IAs, prompts, projetos e tarefas.</DialogDescription>
          </DialogHeader>
          <div className="search-field">
            <Search />
            <Input
              aria-label="Pesquisar registros"
              placeholder="O que você está procurando?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="max-h-80 overflow-y-auto">
            {results.map(({ kind, entry }) => (
              <Button
                variant="ghost"
                className="search-result"
                key={`${kind}-${entry.id}`}
                onClick={() => {
                  setSearchOpen(false);
                  openEditor(kind, entry);
                }}
              >
                <span>
                  {entry.name}
                  <small className="block mt-1">
                    {labels[kind]} · {entry.category || "Sem categoria"}
                  </small>
                </span>
                <ArrowUpRight size={14} />
              </Button>
            ))}
            {search.trim() && results.length === 0 && (
              <p className="text-xs text-muted-foreground p-4 text-center">
                Nenhum registro encontrado.
              </p>
            )}
            {!search.trim() && (
              <p className="text-xs text-muted-foreground p-4 text-center">
                Suas próximas ideias estão por aqui.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <DataTransfer open={dataOpen} onOpenChange={setDataOpen} />
      <RecordEditor />
    </div>
  );
}
