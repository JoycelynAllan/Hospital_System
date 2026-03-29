import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function PatientLayout() {
  const { logout } = useAuth();

  return (
    <div className="layout">
      <nav className="app-nav" aria-label="Patient navigation">
        <Link to="/" className="brand">
          HAPMS
        </Link>
        <NavLink
          to="/patient/appointments"
          className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
          end
        >
          Appointments
        </NavLink>
        <NavLink
          to="/patient/medicine"
          className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
        >
          Medicine
        </NavLink>
        <span className="spacer" />
        <Link to="/" className="btn btn-ghost" style={{ padding: "0.4rem 0.75rem" }}>
          Home
        </Link>
        <button type="button" className="btn btn-primary" onClick={logout}>
          Sign out
        </button>
      </nav>
      <Outlet />
    </div>
  );
}
