import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type NavItem = {
  label: string;
  to: string;
};

export default function AppLayout({
  title,
  subtitle,
  nav,
  children,
}: {
  title: string;
  subtitle?: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <div className="topbar-right">
          <div className="pill">{user?.name} ({user?.role})</div>
          <button className="secondary" onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <nav className="nav-strip">
        {nav.map((item) => (
          <Link className="nav-link" to={item.to} key={item.to}>
            {item.label}
          </Link>
        ))}
      </nav>
      <main>{children}</main>
    </div>
  );
}
