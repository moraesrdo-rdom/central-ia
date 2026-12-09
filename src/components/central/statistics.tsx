import {
  AlertCircle,
  Boxes,
  ChartNoAxesCombined,
  CircleCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  completedTasksByMonth,
  financialSummary,
  money,
  toolCategoryStats,
  toolCostByCategory,
} from "@/lib/central-data";
import { PageHeading } from "./visuals";
import { useCentral } from "./store";

const palette = [
  "var(--primary)",
  "var(--brand-gemini)",
  "var(--brand-claude)",
  "var(--brand-perplexity)",
  "var(--warning)",
  "var(--chart-2)",
];
const tooltipProps = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius)",
    color: "var(--foreground)",
    fontSize: 12,
  },
  itemStyle: { color: "var(--foreground)" },
  labelStyle: { color: "var(--muted-foreground)", marginBottom: 4 },
  wrapperStyle: { outline: "none" },
};
const tick = { fill: "var(--muted-foreground)", fontSize: 10 };
function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">
          <Icon size={15} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-footer">{detail}</div>
    </article>
  );
}
function ChartEmpty({ children }: { children: string }) {
  return (
    <div className="chart-empty">
      <ChartNoAxesCombined size={25} strokeWidth={1.4} />
      <p>{children}</p>
    </div>
  );
}
export function StatisticsPage() {
  const { data, today } = useCentral();
  const reference = today ?? new Date(2026, 0, 1);
  const categories = toolCategoryStats(data.tools);
  const costs = toolCostByCategory(data.tools);
  const monthlyTasks = today ? completedTasksByMonth(data.tasks, reference, 6) : [];
  const summary = financialSummary(data.tools, reference);
  const completed = data.tasks.filter((task) => task.status === "Concluída");
  const missingCompletionDate = completed.filter((task) => !task.completedAt).length;
  return (
    <>
      <PageHeading
        title="Estatísticas"
        description="Uma leitura visual das suas ferramentas, custos e progresso."
      >
        <span className="date-stamp">
          <ChartNoAxesCombined size={13} />
          Dados deste navegador
        </span>
      </PageHeading>
      <div className="stats-grid three-up">
        <Metric
          label="IAs cadastradas"
          value={String(data.tools.length).padStart(2, "0")}
          detail={`${categories.length} ${categories.length === 1 ? "categoria" : "categorias"} em uso`}
          icon={Boxes}
        />
        <Metric
          label="Custo mensal"
          value={money(summary.monthly)}
          detail={`${summary.paid.length} ${summary.paid.length === 1 ? "assinatura ativa" : "assinaturas ativas"}`}
          icon={Wallet}
        />
        <Metric
          label="Concluídas no mês"
          value={String(monthlyTasks.at(-1)?.count ?? 0).padStart(2, "0")}
          detail={`${completed.length} ${completed.length === 1 ? "tarefa concluída" : "tarefas concluídas"} no total`}
          icon={CircleCheck}
        />
      </div>
      <div className="statistics-grid">
        <article className="chart-card">
          <header className="chart-card-header">
            <div>
              <h2>IAs por categoria</h2>
              <p>Distribuição de todas as ferramentas cadastradas.</p>
            </div>
            <span className="chart-total-badge">{data.tools.length} IAs</span>
          </header>
          {categories.length ? (
            <div className="donut-layout">
              <div
                className="chart-frame donut-chart"
                role="img"
                aria-label={`Gráfico de IAs por categoria: ${categories.map((item) => `${item.category}, ${item.count}`).join("; ")}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="count"
                      nameKey="category"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="var(--card)"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {categories.map((item, index) => (
                        <Cell
                          key={item.category}
                          fill={palette[index % palette.length] ?? "var(--primary)"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      {...tooltipProps}
                      formatter={(value) => [
                        `${Number(value)} ${Number(value) === 1 ? "IA" : "IAs"}`,
                        "Quantidade",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center" aria-hidden="true">
                  <strong>{data.tools.length}</strong>
                  <span>{data.tools.length === 1 ? "ferramenta" : "ferramentas"}</span>
                </div>
              </div>
              <ul className="chart-legend" aria-label="Categorias e quantidades">
                {categories.map((item, index) => (
                  <li key={item.category}>
                    <span
                      className="legend-dot"
                      style={{
                        backgroundColor: palette[index % palette.length] ?? "var(--primary)",
                      }}
                    />
                    <span className="legend-label">{item.category}</span>
                    <strong>{item.count}</strong>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ChartEmpty>Cadastre suas primeiras IAs para visualizar as categorias.</ChartEmpty>
          )}
        </article>
        <article className="chart-card">
          <header className="chart-card-header">
            <div>
              <h2>Custo por categoria</h2>
              <p>Somente assinaturas pagas e ativas.</p>
            </div>
            <span className="chart-total-badge">{money(summary.monthly)}/mês</span>
          </header>
          {costs.length ? (
            <>
              <div
                className="chart-frame"
                role="img"
                aria-label={`Gráfico de custo mensal por categoria: ${costs.map((item) => `${item.category}, ${money(item.value)}`).join("; ")}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={costs}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={tick}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => money(Number(value))}
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={100}
                      tick={tick}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      {...tooltipProps}
                      cursor={{ fill: "color-mix(in oklab, var(--primary) 4%, transparent)" }}
                      formatter={(value) => [money(Number(value)), "Custo mensal"]}
                    />
                    <Bar
                      dataKey="value"
                      fill="var(--brand-gemini)"
                      radius={[0, 4, 4, 0]}
                      maxBarSize={28}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-card-footer">
                <span>Total mensal em assinaturas ativas</span>
                <strong>{money(summary.monthly)}</strong>
              </div>
            </>
          ) : (
            <ChartEmpty>Informe uma IA paga e ativa para comparar os custos.</ChartEmpty>
          )}
        </article>
      </div>
      <article className="chart-card chart-wide">
        <header className="chart-card-header">
          <div>
            <h2>Tarefas concluídas por mês</h2>
            <p>Histórico dos últimos seis meses, pela data em que foram concluídas.</p>
          </div>
          <span className="chart-total-badge">{completed.length} no total</span>
        </header>
        {today ? (
          <div
            className="chart-frame chart-frame-wide"
            role="img"
            aria-label={`Gráfico de tarefas concluídas por mês: ${monthlyTasks.map((item) => `${item.label}, ${item.count}`).join("; ")}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTasks} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
                <Tooltip
                  {...tooltipProps}
                  cursor={{ fill: "color-mix(in oklab, var(--primary) 4%, transparent)" }}
                  formatter={(value) => [
                    `${Number(value)} ${Number(value) === 1 ? "tarefa" : "tarefas"}`,
                    "Concluídas",
                  ]}
                />
                <Bar
                  dataKey="count"
                  fill="var(--primary)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <ChartEmpty>Carregando o histórico de conclusões.</ChartEmpty>
        )}
        {missingCompletionDate > 0 && (
          <div className="notice stats-note">
            <AlertCircle size={14} />
            <span>
              {missingCompletionDate}{" "}
              {missingCompletionDate === 1
                ? "tarefa concluída não tem"
                : "tarefas concluídas não têm"}{" "}
              data registrada e não entra no histórico mensal. As próximas conclusões serão
              registradas automaticamente.
            </span>
          </div>
        )}
      </article>
    </>
  );
}
