import { useState } from "react";
import { CreditCard, CalendarDays, Wallet, TrendingUp, AlertCircle, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCentral } from "./store";
import { PageHeading, ToolMark, Badge, EmptyState, statusTone } from "./visuals";
import { Stat } from "./dashboard";
import {
  financialSummary,
  money,
  dateLabel,
  isRenewalSoon,
  daysUntil,
  type Entry,
} from "@/lib/central-data";

export function FinancePage() {
  const { data, today, openEditor } = useCentral();
  const [activeOnly, setActiveOnly] = useState(false);
  const summary = financialSummary(data.tools, today ?? new Date(2026, 0, 1));
  const tools = data.tools.filter(
    (t) => t.plan === "Pago" && (!activeOnly || t.status === "Ativa"),
  );
  const soon = today ? summary.renewals.filter((t) => isRenewalSoon(t.renewal ?? "", today)) : [];
  const overdue = today
    ? summary.renewals.filter((t) => daysUntil(t.renewal ?? "", today) < 0)
    : [];
  function renewalText(entry: Entry) {
    if (!entry.renewal) return "Sem data";
    if (!today) return dateLabel(entry.renewal);
    const days = daysUntil(entry.renewal, today);
    return days < 0
      ? "Data passada · atualize a renovação"
      : days === 0
        ? "Renova hoje"
        : `Renova em ${days} ${days === 1 ? "dia" : "dias"}`;
  }
  return (
    <>
      <PageHeading
        title="Assinaturas"
        description="Clareza nos gastos. Mais controle para criar."
        kind="tools"
      />
      <div className="stats-grid">
        <Stat label="Total mensal" value={money(summary.monthly)} icon={Wallet} tone="green">
          <span>Somente assinaturas ativas</span>
        </Stat>
        <Stat label="Estimativa anual" value={money(summary.annual)} icon={TrendingUp}>
          <span>12 meses no valor atual</span>
        </Stat>
        <Stat
          label="Assinaturas ativas"
          value={summary.paid.length.toString().padStart(2, "0")}
          icon={CreditCard}
        >
          <span>{tools.length} IAs pagas cadastradas</span>
        </Stat>
        <Stat
          label="Próxima renovação"
          value={summary.next ? dateLabel(summary.next.renewal).slice(0, 5) : "—"}
          icon={CalendarDays}
          tone="amber"
        >
          <span>{summary.next?.name ?? "Nenhuma data futura informada"}</span>
        </Stat>
      </div>
      {soon.length > 0 && (
        <div className="notice mt-6">
          <AlertCircle size={15} />
          <span>
            {soon.map((t) => t.name).join(", ")}: renovação em até 7 dias. Confira os planos antes
            da cobrança.
          </span>
        </div>
      )}
      {overdue.length > 0 && (
        <div className="notice mt-4">
          <AlertCircle size={15} />
          <span>
            Há {overdue.length}{" "}
            {overdue.length === 1 ? "data de renovação passada" : "datas de renovação passadas"}.
            Atualize as datas para acompanhar a próxima cobrança.
          </span>
        </div>
      )}
      {summary.paid.some((t) => !t.amount || !t.renewal) && (
        <div className="notice mt-4">
          <AlertCircle size={15} />
          <span>
            Algumas assinaturas estão sem valor ou data. Edite os registros para completar seu
            controle financeiro. Valores não informados não entram no total.
          </span>
        </div>
      )}
      <div className="section-heading mt-8">
        <h2>
          Suas assinaturas<span className="subtle-count">{tools.length}</span>
        </h2>
        <label className="checkbox-label text-muted-foreground">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
          />
          Só ativas
        </label>
      </div>
      {tools.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhuma assinatura por aqui."
          description="As ferramentas cadastradas com plano Pago aparecerão nesta área."
          kind="tools"
        />
      ) : (
        <div className="table-wrap">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Ferramenta</th>
                <th>Valor mensal</th>
                <th>Renovação</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {tools.map((tool) => (
                <tr key={tool.id}>
                  <td>
                    <div className="table-tool">
                      <ToolMark name={tool.name} />
                      <div>
                        <strong className="font-medium">{tool.name}</strong>
                        <p className="text-[10px] text-muted-foreground mt-1">{tool.category}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {tool.amount ? (
                      money(tool.amount)
                    ) : (
                      <span className="text-muted-foreground">Não informado</span>
                    )}
                  </td>
                  <td>
                    <div>{dateLabel(tool.renewal)}</div>
                    <p
                      className={`text-[10px] mt-1 ${today && (isRenewalSoon(tool.renewal ?? "", today) || daysUntil(tool.renewal ?? "", today) < 0) ? "text-warning" : "text-muted-foreground"}`}
                    >
                      {renewalText(tool)}
                    </p>
                  </td>
                  <td>
                    <Badge tone={statusTone(tool.status)}>{tool.status}</Badge>
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar assinatura"
                      aria-label={`Editar assinatura ${tool.name}`}
                      onClick={() => openEditor("tools", tool)}
                    >
                      <Pencil size={15} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
