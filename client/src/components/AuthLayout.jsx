import { ChartNoAxesCombined, PiggyBank, Target, Wallet } from "lucide-react";

const FEATURES = [
  {
    icon: Wallet,
    title: "Track every rupee",
    text: "Log income and expenses in seconds, then search, filter and review your full history.",
  },
  {
    icon: Target,
    title: "Budgets that keep you honest",
    text: "Set monthly limits by category and see exactly how much room you have left.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Insights you can act on",
    text: "Monthly trends, category breakdowns and your savings rate — calculated from your real data.",
  },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <section className="auth-panel" aria-hidden="true">
        <div className="brand">
          <span className="brand-mark">
            <Wallet size={21} />
          </span>
          <span className="brand-text">
            <strong>ExpenseFlow</strong>
            <small>Personal finance</small>
          </span>
        </div>

        <h2 className="auth-panel-headline">Your money, beautifully in flow.</h2>
        <p className="auth-panel-copy">
          A calm, clear view of your income, spending, budgets and savings — so every
          financial decision starts from the facts.
        </p>

        <ul className="auth-features">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <span className="auth-feature-icon">
                <Icon size={20} />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="auth-panel-foot">
          <PiggyBank size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
          Your figures are always calculated live from your own transactions.
        </p>
      </section>

      <div className="auth-form-side">{children}</div>
    </div>
  );
}
