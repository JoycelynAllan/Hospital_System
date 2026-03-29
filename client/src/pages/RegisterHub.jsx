import { Link } from "react-router-dom";

/** Pick which role you are signing up as — each has its own form */
export default function RegisterHub() {
  return (
    <div className="layout" style={{ maxWidth: 800 }}>
      <div className="topbar">
        <Link to="/" style={{ color: "var(--accent-dark)" }}>
          ← Home
        </Link>
      </div>
      <h1 style={{ marginTop: 0 }}>Create an account</h1>
      <p className="muted" style={{ maxWidth: "40rem" }}>
        Choose your role to continue. You can also{" "}
        <Link to="/login">sign in</Link> if you already have an account.
      </p>
      <div className="grid-3" style={{ marginTop: "1.25rem" }}>
        <div className="card role-card">
          <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Patient</h2>
          <p className="muted">Book visits, payments, and use the Medicine tab.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
            <Link to="/register/patient" className="btn btn-primary">
              Sign up as patient
            </Link>
            <Link to="/login?role=patient" className="btn btn-ghost">
              Sign in
            </Link>
          </div>
        </div>
        <div className="card role-card">
          <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Doctor</h2>
          <p className="muted">Set your specialty and available hours after you join.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
            <Link to="/register/doctor" className="btn btn-primary">
              Sign up as doctor
            </Link>
            <Link to="/login?role=doctor" className="btn btn-ghost">
              Sign in
            </Link>
          </div>
        </div>
        <div className="card role-card">
          <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Administrator</h2>
          <p className="muted">Manage departments, doctors, and reports. Requires an invite code.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
            <Link to="/register/admin" className="btn btn-primary">
              Sign up as admin
            </Link>
            <Link to="/login?role=admin" className="btn btn-ghost">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
