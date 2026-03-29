import { useState } from "react";
import { Link, useNavigate, useParams, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const ROLES = {
  patient: { api: "PATIENT", title: "Patient", login: "?role=patient", after: "/patient/appointments" },
  doctor: { api: "DOCTOR", title: "Doctor", login: "?role=doctor", after: "/doctor" },
  admin: { api: "ADMIN", title: "Administrator", login: "?role=admin", after: "/admin" },
};

export default function RegisterByRole() {
  const { role: param } = useParams();
  const { register } = useAuth();
  const nav = useNavigate();
  const meta = ROLES[param];

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    inviteCode: "",
  });
  const [error, setError] = useState("");

  if (!meta) {
    return <Navigate to="/register" replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone || undefined,
        role: meta.api,
      };
      if (meta.api === "ADMIN") {
        payload.inviteCode = form.inviteCode;
      }
      await register(payload);
      nav(meta.after);
    } catch (err) {
      setError(err.message || "Registration failed");
    }
  }

  return (
    <div className="layout" style={{ maxWidth: 440 }}>
      <div className="topbar">
        <Link to="/register" style={{ color: "var(--accent-dark)" }}>
          ← All sign-up options
        </Link>
        <Link to="/" style={{ color: "var(--accent-dark)" }}>
          Home
        </Link>
      </div>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Sign up — {meta.title}</h1>
        <p className="muted">
          Already registered?{" "}
          <Link to={`/login${meta.login}`}>Sign in as {meta.title.toLowerCase()}</Link>
        </p>

        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Full name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label>Phone (optional)</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              autoComplete="tel"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>
          {meta.api === "ADMIN" && (
            <div className="field">
              <label>Admin invite code</label>
              <input
                value={form.inviteCode}
                onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
                required
                placeholder="Code from your organization"
                autoComplete="off"
              />
              <span className="muted" style={{ fontSize: "0.8rem" }}>
                Your server must set <code>ADMIN_REGISTER_INVITE</code> in <code>server/.env</code>{" "}
                to the same value.
              </span>
            </div>
          )}
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Create {meta.title.toLowerCase()} account
          </button>
        </form>
      </div>
    </div>
  );
}
