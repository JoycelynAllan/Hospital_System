import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="layout">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  const dash =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "DOCTOR"
        ? "/doctor"
        : user?.role === "PATIENT"
          ? "/patient/appointments"
          : null;

  return (
    <div className="layout">
      <p className="badge" style={{ marginBottom: "0.5rem" }}>
        HAPMS
      </p>

      {user ? (
        <>
          <h1 style={{ fontSize: "2rem", margin: "0 0 0.75rem" }}>Welcome back</h1>
          <p className="muted" style={{ maxWidth: "36rem", margin: "0 0 1.25rem" }}>
            Signed in as <strong>{user.name}</strong> <span className="badge">{user.role}</span>
          </p>
          <Link to={dash} className="btn btn-primary">
            Open your dashboard
          </Link>
        </>
      ) : (
        <>
          <h1 style={{ fontSize: "2.15rem", margin: "0 0 0.5rem" }}>Choose your role</h1>
          <p className="muted" style={{ maxWidth: "42rem", margin: "0 0 1.75rem" }}>
            Each role can <strong>sign up</strong> or <strong>sign in</strong>. Patients, doctors, and
            admins can create accounts from here (admins need an invite code from your server
            config).
          </p>

          <div className="grid-3">
            <div className="card role-card">
              <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Patient</h2>
              <p className="muted">Book appointments, pay visits, and use the Medicine section.</p>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                  marginTop: "1rem",
                }}
              >
                <Link to="/register/patient" className="btn btn-primary">
                  Sign up
                </Link>
                <Link to="/login?role=patient" className="btn btn-ghost">
                  Sign in
                </Link>
              </div>
            </div>
            <div className="card role-card">
              <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Doctor</h2>
              <p className="muted">
                Create your account, then set specialty and available hours in your portal.
              </p>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                  marginTop: "1rem",
                }}
              >
                <Link to="/register/doctor" className="btn btn-primary">
                  Sign up
                </Link>
                <Link to="/login?role=doctor" className="btn btn-ghost">
                  Sign in
                </Link>
              </div>
            </div>
            <div className="card role-card">
              <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Administrator</h2>
              <p className="muted">
                Sign up with an invite code, or sign in if your hospital already created your admin
                account.
              </p>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                  marginTop: "1rem",
                }}
              >
                <Link to="/register/admin" className="btn btn-primary">
                  Sign up
                </Link>
                <Link to="/login?role=admin" className="btn btn-ghost">
                  Sign in
                </Link>
              </div>
            </div>
          </div>

          <p className="muted" style={{ marginTop: "1.5rem", fontSize: "0.9rem" }}>
            <Link to="/register">Browse all registration options</Link>
            {" · "}
            <Link to="/login">Open sign-in</Link>
          </p>
        </>
      )}

      <div className="card" style={{ marginTop: "2rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>About this app</h2>
        <p className="muted" style={{ margin: 0 }}>
          Hospital Appointment &amp; Payment Management — scheduling and payments for your hospital.
        </p>
        <p className="muted" style={{ margin: "0.75rem 0 0" }}>
          API: dev server proxies <code>/api</code> to port 4000. Health: <code>/api/health</code>
        </p>
      </div>
    </div>
  );
}
