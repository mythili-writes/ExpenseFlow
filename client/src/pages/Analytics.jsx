import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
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
  BarChart3,
  ArrowDownToLine,
  ArrowUpFromLine,
  PiggyBank,
  Percent,
  Scale,
  CalendarRange,
} from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import {
  PageHeading,
  EmptyState,
  Skeleton,
  StatCard,
  MoneyTooltip,
  SavingsTooltip,
} from "../components/ui";
import { formatMoney, formatMoneyShort, formatPercent } from "../lib/format";
import { categoryColor } from "../lib/categoryMeta";

const INCOME_COLOR = "#0F9D8A";
const EXPENSE_COLOR = "#E05260";
const SAVINGS_COLOR = "#16A36A";

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function presetRange(preset) {
  const now = new Date();
  if (preset === "thisMonth") {
    return {
      from: toISODate(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: toISODate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    };
  }
  if (preset === "last6") {
    return {
      from: toISODate(new Date(now.getFullYear(), now.getMonth() - 5, 1)),
      to: toISODate(now),
    };
  }
  if (preset === "thisYear") {
    return {
      from: toISODate(new Date(now.getFullYear(), 0, 1)),
      to: toISODate(new Date(now.getFullYear(), 11, 31)),
    };
  }
  // all: wide historical window — the endpoint only returns real transactions.
  return { from: "2000-01-01", to: toISODate(now) };
}

const PRESETS = [
  { key: "thisMonth", label: "This month" },
  { key: "last6", label: "Last 6 months" },
  { key: "thisYear", label: "This year" },
  { key: "all", label: "All time" },
];

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="content-card" style={{ marginBottom: 0 }} aria-label={title}>
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

const axisProps = {
  tick: { fontSize: 12, fill: "#7A8798" },
};
const yAxisProps = {
  tickFormatter: formatMoneyShort,
  tick: { fontSize: 12, fill: "#7A8798" },
  width: 72,
  axisLine: false,
  tickLine: false,
};
const xAxisProps = {
  axisLine: { stroke: "#E8EDF3" },
  tickLine: false,
};

export default function Analytics() {
  const [range, setRange] = useState(() => presetRange("last6"));
  const [activePreset, setActivePreset] = useState("last6");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (from, to) => {
    setLoading(true);
    try {
      const { data: res } = await API.get("/analytics", { params: { from, to } });
      setData(res);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range.from, range.to);
  }, [range, load]);

  const applyPreset = (key) => {
    setActivePreset(key);
    setRange(presetRange(key));
  };

  const applyCustom = () => {
    if (!range.from || !range.to) {
      setError("Please choose both a from and a to date.");
      return;
    }
    if (range.to < range.from) {
      setError("The to date must be on or after the from date.");
      return;
    }
    setActivePreset("custom");
    load(range.from, range.to);
  };

  const totals = data?.totals;
  const monthly = data?.monthly || [];
  const categories = data?.expensesByCategory || [];
  const hasData =
    totals && (Number(totals.income) > 0 || Number(totals.expenses) > 0);

  const pieData = categories.map((c) => ({
    name: c.category,
    value: c.total,
    sharePct: c.sharePct,
    fill: categoryColor(c.category),
  }));

  return (
    <div>
      <PageHeading
        title="Analytics"
        subtitle="Income, expenses and savings patterns — aggregated from your transactions."
      />

      <div className="content-card">
        <div className="form-card-head" style={{ marginBottom: 16 }}>
          <span className="form-head-icon" aria-hidden="true">
            <CalendarRange size={19} />
          </span>
          <div>
            <h2>Date range</h2>
            <p>Pick a preset or choose your own range — every chart and total follows it.</p>
          </div>
        </div>
        <div className="preset-row" role="group" aria-label="Date presets" style={{ marginBottom: 16 }}>
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`preset-btn ${activePreset === p.key ? "active" : ""}`}
              onClick={() => applyPreset(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="date-range-row">
          <label>
            From
            <input
              type="date"
              value={range.from}
              onChange={(e) => {
                setRange((r) => ({ ...r, from: e.target.value }));
                setActivePreset("custom");
              }}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={range.to}
              onChange={(e) => {
                setRange((r) => ({ ...r, to: e.target.value }));
                setActivePreset("custom");
              }}
            />
          </label>
          <button type="button" onClick={applyCustom} disabled={loading}>
            Apply range
          </button>
        </div>
      </div>

      {error && (
        <div className="error" style={{ marginBottom: 20 }}>
          <span>{error}</span>
          <button
            type="button"
            className="small-btn secondary-btn"
            onClick={() => load(range.from, range.to)}
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div aria-busy="true">
          <div className="stats-grid">
            {Array.from({ length: 3 }).map((_, i) => (
              <div className="stat-card" key={i} aria-hidden="true">
                <Skeleton className="sk-label" />
                <Skeleton className="sk-value" />
                <Skeleton className="sk-foot" />
              </div>
            ))}
          </div>
          <Skeleton className="sk-chart" />
        </div>
      ) : !hasData ? (
        <div className="content-card">
          <EmptyState
            icon={BarChart3}
            title="No data for this range"
            message="There are no transactions in the selected period. Try a wider range, or add transactions to see your trends here."
          />
        </div>
      ) : (
        <>
          <section className="stats-grid" aria-label="Range totals">
            <StatCard
              label="Total income"
              value={formatMoney(totals.income)}
              icon={ArrowDownToLine}
              tint="teal"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">In the selected range</span></div>}
            />
            <StatCard
              label="Total expenses"
              value={formatMoney(totals.expenses)}
              icon={ArrowUpFromLine}
              tint="rose"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">In the selected range</span></div>}
            />
            <StatCard
              label="Net savings"
              value={formatMoney(totals.savings)}
              icon={PiggyBank}
              tint="emerald"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">Income minus expenses</span></div>}
            />
            <StatCard
              label="Savings rate"
              value={formatPercent(totals.savingsRate)}
              icon={Percent}
              tint="emerald"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">Share of income kept</span></div>}
              description={
                Number(totals.income) > 0
                  ? `You kept ${formatPercent(totals.savingsRate)} of income in this range.`
                  : undefined
              }
            />
            <StatCard
              label="Income ÷ expenses"
              value={
                totals.incomeToExpenseRatio === null || totals.incomeToExpenseRatio === undefined
                  ? "—"
                  : `${Number(totals.incomeToExpenseRatio).toFixed(2)}×`
              }
              icon={Scale}
              tint="navy"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">Above 1× means income covers spending</span></div>}
            />
          </section>

          <div className="charts-grid" style={{ marginBottom: 20 }}>
            <ChartCard title="Income vs expenses by month" subtitle="Grouped monthly totals across the selected range.">
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthly} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" {...axisProps} {...xAxisProps} />
                    <YAxis {...yAxisProps} />
                    <Tooltip content={<MoneyTooltip />} cursor={{ fill: "#F6F8FB" }} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Bar dataKey="income" fill={INCOME_COLOR} name="Income" radius={[5, 5, 0, 0]} maxBarSize={34} />
                    <Bar dataKey="expenses" fill={EXPENSE_COLOR} name="Expenses" radius={[5, 5, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Income & expense trend" subtitle="The same monthly totals as a continuous trend.">
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={monthly} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" {...axisProps} {...xAxisProps} />
                    <YAxis {...yAxisProps} />
                    <Tooltip content={<MoneyTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Line type="monotone" dataKey="income" stroke={INCOME_COLOR} strokeWidth={2.5} name="Income" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="expenses" stroke={EXPENSE_COLOR} strokeWidth={2.5} name="Expenses" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="charts-grid">
            <ChartCard title="Monthly savings" subtitle="Net savings each month — hover to see the savings rate.">
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={monthly} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" {...axisProps} {...xAxisProps} />
                    <YAxis {...yAxisProps} />
                    <Tooltip content={<SavingsTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Area
                      type="monotone"
                      dataKey="savings"
                      stroke={SAVINGS_COLOR}
                      fill={SAVINGS_COLOR}
                      fillOpacity={0.14}
                      strokeWidth={2.5}
                      name="Savings"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="content-card-sub" style={{ marginTop: 10, marginBottom: 0 }}>
                Hover a month to see its savings rate alongside income and expenses.
              </p>
            </ChartCard>

            <ChartCard title="Expenses by category" subtitle="Share of spending per category in this range.">
              {pieData.length ? (
                <>
                  <div className="donut-wrap">
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={68}
                          outerRadius={102}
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
                        <Legend wrapperStyle={{ fontSize: 13 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center" aria-hidden="true">
                      <span className="donut-center-value">{formatMoneyShort(totals.expenses)}</span>
                      <span className="donut-center-label">Total expenses</span>
                    </div>
                  </div>
                  <ul className="category-breakdown">
                    {pieData.map((entry) => (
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
                </>
              ) : (
                <p className="content-card-sub" style={{ margin: 0 }}>No expenses in this range.</p>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
