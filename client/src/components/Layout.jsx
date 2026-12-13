import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  ChartNoAxesCombined,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ConfirmDialog, useToast } from "./ui";
import { monthLabel } from "../lib/format";

const LINKS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: Receipt },
  { to: "/budgets", label: "Budgets", icon: Wallet },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [currentLabel] = useState(() => {
    const d = new Date();
    return monthLabel(d.getMonth() + 1, d.getFullYear());
  });
  const pageTitle =
    LINKS.find((l) => (l.to === "/" ? location.pathname === "/" : location.pathname.startsWith(l.to)))
      ?.label || "ExpenseFlow";

  const handleLogout = () => {
    setConfirmLogout(false);
    setMenuOpen(false);
    logout();
    toast.success("You have been signed out.");
    navigate("/login");
  };

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="app-layout">
      {menuOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Wallet size={19} />
          </span>
          <span className="brand-text">
            <strong>ExpenseFlow</strong>
            <small>Personal finance</small>
          </span>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav aria-label="Primary">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="avatar" aria-hidden="true">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
          <button
            type="button"
            className="logout-btn"
            onClick={() => setConfirmLogout(true)}
          >
            <LogOut size={18} aria-hidden="true" /> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="topbar-titles">
              <span className="topbar-title">{pageTitle}</span>
              <span className="topbar-sub">{currentLabel}</span>
            </div>
          </div>
          <div className="topbar-user">
            <span className="topbar-user-name">
              {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
            </span>
            <span className="topbar-avatar avatar" aria-hidden="true">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out of ExpenseFlow?"
        message={`You will be signed out of ${user?.email || "your account"}. You can sign back in any time.`}
        confirmLabel="Sign out"
        danger={false}
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
