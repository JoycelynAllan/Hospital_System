import { useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const roleHint = searchParams.get("role") || "";

  const title = useMemo(() => {
    if (roleHint === "doctor") return "Doctor sign in";
    if (roleHint === "admin") return "Administrator sign in";
    if (roleHint === "patient") return "Patient sign in";
    return "Sign in";
  }, [roleHint]);

  const subtitle = useMemo(() => {
    if (roleHint === "doctor") {
      return "Use the account your hospital administrator created for you.";
    }
    if (roleHint === "admin") {
      return "Use the admin email from your server configuration (ADMIN_EMAIL).";
    }
    if (roleHint === "patient") {
      return "Or register if you are new.";
    }
    return "Patients, doctors, and admins use the same form with their own credentials.";
  }, [roleHint]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const u = await login(email, password);
      if (u.role === "ADMIN") nav("/admin");
      else if (u.role === "DOCTOR") nav("/doctor");
      else nav("/patient/appointments");
    } catch (err) {
      setError(err.message || "Login failed");
    }
  }

  return (
    <div className="layout" style={{ maxWidth: 440 }}>
      <div className="topbar">
        <Link to="/" style={{ color: "var(--accent-dark)" }}>
          ← Home
        </Link>
      </div>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>{title}</h1>
        <p className="muted">{subtitle}</p>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Sign in
          </button>
        </form>
        <p className="muted" style={{ marginTop: "1rem" }}>
          <Link to="/">← Choose your role</Link>
          {" · "}
          Need an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
