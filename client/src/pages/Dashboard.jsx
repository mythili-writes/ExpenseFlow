import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  IndianRupee,
  PiggyBank,
  Percent,
  ReceiptText,
  Wallet,
  AlertCircle,
  CalendarDays,
  Plus,
  ChartNoAxesCombined,
  Sparkles,
  Trophy,
  Scale,
  Gauge,
} from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  PageHeading,
  StatCard,
  StatCardSkeleton,
  EmptyState,
  ProgressBar,
  CategoryBadge,
  MoneyTooltip,
  Skeleton,
} from "../components/ui";
import { formatMoney, formatMoneyShort, formatPercent, formatDate, greetingForHour, formatLongDate } from "../lib/format";
import { categoryColor } from "../lib/categoryMeta";

const ACCENT = {
  income: "#0F9D8A",
  expenses: "#E05260",
  savings: "#16A36A",
  navy: "#172B4D",
};

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function InsightRow({ icon: Icon, tint, label, value, sub }) {
  return (
    <div className="insight-row">
      <span className="insight-label">
        <span className={`insight-icon stat-icon-${tint}`} aria-hidden="true">
          <Icon size={16} />
        </span>
        {label}
      </span>
      <span className="insight-value">
        {value}
        {sub ? <span className="insight-sub">{sub}</span> : null}
      </span>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: res } = await API.get("/dashboard");
      setData(res);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load dashboard."));
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(false);
    try {
      const now = new Date();
      const from = toISODate(new Date(now.getFullYear(), now.getMonth() - 5, 1));
      const to = toISODate(now);
      const { data: res } = await API.get("/analytics", { params: { from, to } });
      setAnalytics(res);
    } catch {
      setAnalyticsError(true);
      setAnalytics(null);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadAnalytics();
  }, [load, loadAnalytics]);

  if (error) {
    return (
      <div>
        <PageHeading title="Dashboard" subtitle="Your financial overview." />
        <div className="error">
          <span>{error}</span>
          <button type="button" className="small-btn secondary-btn" onClick={load}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div aria-busy="true">
        <PageHeading title="Dashboard" subtitle="Loading your financial overview…" />
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="charts-grid">
          <div className="content-card" style={{ marginBottom: 0 }}>
            <Skeleton className="sk-label" />
            <Skeleton className="sk-chart" />
          </div>
          <div className="content-card" style={{ marginBottom: 0 }}>
            <Skeleton className="sk-label" />
            <Skeleton className="sk-chart" />
          </div>
        </div>
      </div>
    );
  }

  const bu = data.budgetUtilization;
  const hasAnyData = (data.totalTransactionCount || 0) > 0;
  const firstName = (user?.name || "").trim().split(" ")[0] || "";
  const monthly = analytics?.monthly || [];
  const categories = analytics?.expensesByCategory || [];
  const atotals = analytics?.totals;
  const analyticsHasData = !!(atotals && (Number(atotals.income) > 0 || Number(atotals.expenses) > 0));

  const pieData = categories.map((c) => ({
    name: c.category,
    value: c.total,
    sharePct: c.sharePct,
    fill: categoryColor(c.category),
  }));

  // Savings insights derived only from the real monthly series.
  const monthsWithIncome = monthly.filter((m) => Number(m.income) > 0);
  const bestMonth = monthsWithIncome.length
    ? monthsWithIncome.reduce((best, m) => (Number(m.savings) > Number(best.savings) ? m : best), monthsWithIncome[0])
    : null;
  const avgSavings = monthly.length
    ? monthly.reduce((sum, m) => sum + Number(m.savings || 0), 0) / monthly.length
    : null;

  const buUsedPct = bu?.utilizationPct;
  const buLeftLabel =
    buUsedPct === null || buUsedPct === undefined
      ? null
      : buUsedPct > 100
        ? `${formatPercent(buUsedPct)} used — over limit`
        : buUsedPct >= 80
          ? `${formatPercent(buUsedPct)} used — approaching limit`
          : `${formatPercent(buUsedPct)} used — on track`;

  return (
    <div>
      <section className="welcome-card">
        <div>
          <span className="welcome-date">
            <CalendarDays size={14} aria-hidden="true" />
            {formatLongDate()}
          </span>
          <h1>
            {greetingForHour()}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          <p>
            Here is your money at a glance for {formatLongDate().split(", ").slice(1).join(" ")} —
            calculated live from your transactions.
          </p>
        </div>
        <div className="welcome-actions">
          <Link to="/transactions" className="btn-link btn-light">
            <Plus size={16} aria-hidden="true" /> Add transaction
          </Link>
          <Link to="/analytics" className="btn-link btn-ghost-light">
            <ChartNoAxesCombined size={16} aria-hidden="true" /> View analytics
          </Link>
        </div>
      </section>

      {!hasAnyData ? (
        <div className="content-card">
          <EmptyState
            icon={Wallet}
            title="No transactions yet"
            message="Add your first income or expense and your dashboard percentages, savings rate and budget utilisation will appear here automatically."
            action={
              <Link to="/transactions" className="btn-link">
                Add a transaction
              </Link>
            }
          />
        </div>
      ) : null}

      <section className="stats-grid" aria-label="Financial summary">
        <StatCard
          label="Total Balance"
          value={formatMoney(data.balance)}
          icon={Wallet}
          tint="navy"
          deltaPct={null}
          description="All-time income minus expenses."
        />
        <StatCard
          label="Monthly Income"
          value={formatMoney(data.monthlyIncome)}
          icon={ArrowDownToLine}
          tint="teal"
          deltaPct={data.incomeChangePct}
          description="This month's income."
        />
        <StatCard
          label="Monthly Expenses"
          value={formatMoney(data.monthlyExpenses)}
          icon={ArrowUpFromLine}
          tint="rose"
          deltaPct={data.expenseChangePct}
          invert
          description="This month's spending."
        />
        <StatCard
          label="Monthly Savings"
          value={formatMoney(data.monthlySavings)}
          icon={PiggyBank}
          tint="emerald"
          deltaPct={data.savingsChangePct}
          description="Income minus expenses this month."
        />
        <StatCard
          label="Savings Rate"
          value={formatPercent(data.savingsRate)}
          icon={Percent}
          tint="emerald"
          deltaPct={null}
          foot={<div className="stat-card-foot"><span className="stat-card-sub">Share of this month&apos;s income kept</span></div>}
          description={
            Number(data.monthlyIncome) > 0
              ? `You kept ${formatPercent(data.savingsRate)} of this month's income.`
              : "No income recorded this month yet."
          }
        />
        <StatCard
          label="Total Transactions"
          value={Number(data.totalTransactionCount || 0).toLocaleString("en-IN")}
          icon={ReceiptText}
          tint="slate"
          deltaPct={null}
          foot={<div className="stat-card-foot"><span className="stat-card-sub">{Number(data.transactionCount || 0).toLocaleString("en-IN")} this month</span></div>}
          description="Every transaction you've recorded."
        />
      </section>

      <div className="charts-grid" style={{ marginBottom: 20 }}>
        <section className="content-card" style={{ marginBottom: 0 }} aria-label="Income versus expenses">
          <div className="card-head">
            <div>
              <h2>Income vs expenses</h2>
              <p className="card-subtitle">Last 6 months, from your transactions.</p>
            </div>
            {analyticsHasData ? (
              <button type="button" className="small-btn secondary-btn" onClick={loadAnalytics} disabled={analyticsLoading}>
                Refresh
              </button>
            ) : null}
          </div>
          {analyticsLoading ? (
            <Skeleton className="sk-chart" />
          ) : analyticsError ? (
            <EmptyState
              icon={AlertCircle}
              title="Chart unavailable"
              message="We couldn't load the monthly chart right now. Your summary above is unaffected."
              action={
                <button type="button" className="secondary-btn" onClick={loadAnalytics}>
                  Try again
                </button>
              }
            />
          ) : !analyticsHasData ? (
            <EmptyState
              icon={ChartNoAxesCombined}
              title="No monthly data yet"
              message="Once you add income or expenses, your last six months will chart here."
            />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthly} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#7A8798" }} axisLine={{ stroke: "#E8EDF3" }} tickLine={false} />
                  <YAxis tickFormatter={formatMoneyShort} tick={{ fontSize: 12, fill: "#7A8798" }} width={72} axisLine={false} tickLine={false} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: "#F6F8FB" }} />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Bar dataKey="income" fill={ACCENT.income} name="Income" radius={[5, 5, 0, 0]} maxBarSize={34} />
                  <Bar dataKey="expenses" fill={ACCENT.expenses} name="Expenses" radius={[5, 5, 0, 0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="content-card" style={{ marginBottom: 0 }} aria-label="Spending by category">
          <div className="card-head">
            <div>
              <h2>Spending by category</h2>
              <p className="card-subtitle">Where your expenses went in the last 6 months.</p>
            </div>
          </div>
          {analyticsLoading ? (
            <Skeleton className="sk-chart" />
          ) : analyticsError ? (
            <EmptyState
              icon={AlertCircle}
              title="Breakdown unavailable"
              message="We couldn't load the category breakdown right now."
              action={
                <button type="button" className="secondary-btn" onClick={loadAnalytics}>
                  Try again
                </button>
              }
            />
          ) : !pieData.length ? (
            <EmptyState
              icon={IndianRupee}
              title="No expenses yet"
              message="Add an expense and its category breakdown will appear here."
            />
          ) : (
            <>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={64}
                      outerRadius={96}
                      paddingAngle={2}
                      stroke="#fff"
                      strokeWidth={2}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name, props) => [
                        `${formatMoney(value)} (${formatPercent(props?.payload?.sharePct)})`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center" aria-hidden="true">
                  <span className="donut-center-value">{formatMoneyShort(atotals?.expenses)}</span>
                  <span className="donut-center-label">Total spent</span>
                </div>
              </div>
              <ul className="category-breakdown">
                {pieData.slice(0, 6).map((entry) => (
                  <li key={entry.name} className="breakdown-row">
                    <span className="cat-name">
                      <span className="cat-dot" style={{ background: entry.fill }} />
                      {entry.name}
                    </span>
                    <span className="cat-bar-track" aria-hidden="true">
                      <span
                        className="cat-bar-fill"
                        style={{ display: "block", width: `${Math.max(0, Math.min(100, Number(entry.sharePct) || 0))}%`, background: entry.fill }}
                      />
                    </span>
                    <span className="cat-values">
                      {formatMoney(entry.value)} · {formatPercent(entry.sharePct)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="content-card-sub" style={{ margin: "12px 0 0" }}>
                <Link to="/analytics">See full analytics</Link>
              </p>
            </>
          )}
        </section>
      </div>

      <div className="charts-grid" style={{ marginBottom: 20 }}>
        <section className="content-card" style={{ marginBottom: 0 }} aria-label="Savings insights">
          <div className="card-head">
            <div>
              <h2>Savings insights</h2>
              <p className="card-subtitle">Computed from your last 6 months of data.</p>
            </div>
            <Sparkles size={18} color="#0F9D8A" aria-hidden="true" />
          </div>
          {analyticsLoading ? (
            <div aria-busy="true">
              <Skeleton className="sk-row" />
              <Skeleton className="sk-row" />
              <Skeleton className="sk-row" />
            </div>
          ) : analyticsError ? (
            <p className="content-card-sub" style={{ margin: 0 }}>
              Insights are unavailable right now. Your savings summary above still shows this
              month&apos;s real figures.{" "}
              <button type="button" className="small-btn secondary-btn" onClick={loadAnalytics}>
                Try again
              </button>
            </p>
          ) : !analyticsHasData ? (
            <p className="content-card-sub" style={{ margin: 0 }}>
              Add income and expenses and your savings insights will appear here automatically.
            </p>
          ) : (
            <div className="insight-list">
              <InsightRow
                icon={PiggyBank}
                tint="emerald"
                label="Saved this month"
                value={formatMoney(data.monthlySavings)}
                sub={`${formatPercent(data.savingsRate)} savings rate`}
              />
              <InsightRow
                icon={Trophy}
                tint="amber"
                label="Best savings month"
                value={bestMonth ? formatMoney(bestMonth.savings) : "—"}
                sub={bestMonth ? bestMonth.label : undefined}
              />
              <InsightRow
                icon={Scale}
                tint="teal"
                label="Average monthly savings"
                value={avgSavings !== null ? formatMoney(avgSavings) : "—"}
                sub="Across the last 6 months"
              />
              <InsightRow
                icon={Gauge}
                tint="navy"
                label="6-month savings rate"
                value={formatPercent(atotals?.savingsRate)}
                sub={
                  atotals?.incomeToExpenseRatio === null || atotals?.incomeToExpenseRatio === undefined
                    ? undefined
                    : `${Number(atotals.incomeToExpenseRatio).toFixed(2)}× income vs expenses`
                }
              />
            </div>
          )}
        </section>

        <section className="content-card" style={{ marginBottom: 0 }} aria-label="Budget utilisation">
          <div className="card-head">
            <div>
              <h2>Budget utilisation — this month</h2>
              <p className="card-subtitle">Spending against this month&apos;s limits.</p>
            </div>
            <Link to="/budgets" className="card-link">
              Manage budgets
            </Link>
          </div>
          {bu ? (
            <>
              <div className="budget-amounts-grid">
                <div>
                  <span className="budget-amount-label">Spent</span>
                  <span className="budget-amount-value">{formatMoney(bu.totalSpent)}</span>
                </div>
                <div>
                  <span className="budget-amount-label">Of limit</span>
                  <span className="budget-amount-value">{formatMoney(bu.totalLimit)}</span>
                </div>
                <div>
                  <span className="budget-amount-label">Remaining</span>
                  <span className={`budget-amount-value${Number(bu.totalRemaining) < 0 ? " budget-amount-value-danger" : ""}`}>
                    {formatMoney(bu.totalRemaining)}
                  </span>
                </div>
              </div>
              <ProgressBar percent={bu.utilizationPct} />
              <div style={{ marginTop: 10 }}>
                <span
                  className={`budget-status ${
                    buUsedPct > 100 ? "budget-status-exceeded" : buUsedPct >= 80 ? "budget-status-warning" : "budget-status-ok"
                  }`}
                >
                  {buLeftLabel}
                </span>
              </div>
              <p className="content-card-sub" style={{ margin: "12px 0 0" }}>
                Based on this month&apos;s expense transactions in your budgeted categories.
              </p>
            </>
          ) : (
            <p className="content-card-sub" style={{ margin: 0 }}>
              No budgets set for this month yet.{" "}
              <Link to="/budgets">Create a budget</Link> to track utilisation against your real
              spending.
            </p>
          )}
        </section>
      </div>

      <section className="content-card" aria-label="Recent transactions">
        <div className="card-head">
          <div>
            <h2>Recent transactions</h2>
            <p className="card-subtitle">Your latest activity across all categories.</p>
          </div>
          <Link to="/transactions" className="card-link">
            View all
          </Link>
        </div>
        {data.recentTransactions?.length ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((item) => (
                  <tr key={item._id}>
                    <td data-label="Title">{item.title}</td>
                    <td data-label="Category">
                      <CategoryBadge category={item.category} />
                    </td>
                    <td data-label="Date">{formatDate(item.date)}</td>
                    <td data-label="Type">
                      <span className={`type-badge type-badge-${item.type}`}>{item.type}</span>
                    </td>
                    <td data-label="Amount" className={item.type}>
                      {item.type === "income" ? "+" : "-"}
                      {formatMoney(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={IndianRupee}
            title="Nothing here yet"
            message="Your latest transactions will show up here once you add some."
            action={
              <Link to="/transactions" className="btn-link">
                Add a transaction
              </Link>
            }
          />
        )}
      </section>

      <p className="stat-card-sub" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <AlertCircle size={13} aria-hidden="true" />
        Percentages use last month as the base and show “—” when there was no data last month —
        never a fabricated 0%.
      </p>
    </div>
  );
}
