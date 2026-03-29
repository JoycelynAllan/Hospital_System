import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";

function fmt(d) {
  return new Date(d).toLocaleString();
}

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [deps, setDeps] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appts, setAppts] = useState([]);
  const [availFeed, setAvailFeed] = useState([]);
  const [patientRecs, setPatientRecs] = useState([]);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const [depName, setDepName] = useState("");
  const [docForm, setDocForm] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
    departmentId: "",
  });

  async function load() {
    const [s, d, doc, a, feed, notes, r] = await Promise.all([
      api("/admin/stats"),
      api("/admin/departments"),
      api("/admin/doctors"),
      api("/admin/appointments"),
      api("/admin/availability-feed"),
      api("/admin/patient-records"),
      api("/admin/reports/summary"),
    ]);
    setStats(s);
    setDeps(d);
    setDoctors(doc);
    setAppts(a);
    setAvailFeed(feed);
    setPatientRecs(notes);
    setReport(r);
  }

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function addDep(e) {
    e.preventDefault();
    setErr("");
    try {
      await api("/admin/departments", {
        method: "POST",
        body: JSON.stringify({ name: depName }),
      });
      setDepName("");
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function addDoctor(e) {
    e.preventDefault();
    setErr("");
    try {
      await api("/admin/doctors", {
        method: "POST",
        body: JSON.stringify({
          email: docForm.email,
          password: docForm.password,
          name: docForm.name,
          phone: docForm.phone || null,
          departmentId: docForm.departmentId || null,
        }),
      });
      setDocForm({
        email: "",
        password: "",
        name: "",
        phone: "",
        departmentId: "",
      });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="layout">
      <div className="topbar">
        <div>
          <h1 style={{ margin: 0 }}>Admin dashboard</h1>
          <p className="muted" style={{ margin: 0 }}>
            Create departments and doctor accounts; doctors set specialty and hours
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link to="/" className="btn btn-ghost">
            Home
          </Link>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>

      {err && <p className="error">{err}</p>}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Published doctor hours</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          When any doctor adds availability, it appears here (same feed patients see at a glance).
        </p>
        {availFeed.length === 0 ? (
          <p className="muted">No upcoming availability windows.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Window</th>
                </tr>
              </thead>
              <tbody>
                {availFeed.slice(0, 40).map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.doctor?.user?.name}
                      {s.doctor?.specialty ? (
                        <span className="muted"> · {s.doctor.specialty}</span>
                      ) : null}
                    </td>
                    <td>{s.doctor?.department?.name || "—"}</td>
                    <td>
                      {fmt(s.startDateTime)} → {fmt(s.endDateTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" className="btn btn-ghost" style={{ marginTop: "0.75rem" }} onClick={() => load().catch((e) => setErr(e.message))}>
          Refresh
        </button>
      </div>

      {stats && (
        <div className="grid-2">
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Overview</h2>
            <p>
              Users: <strong>{stats.totalUsers}</strong>
            </p>
            <p>
              Scheduled appointments: <strong>{stats.scheduledAppointments}</strong>
            </p>
            <p>
              Doctors: <strong>{stats.doctors}</strong>
            </p>
            <p>
              Revenue (completed payments):{" "}
              <strong>${(stats.revenueCents / 100).toFixed(2)}</strong>
            </p>
          </div>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Reports</h2>
            {report && (
              <>
                <p className="muted">Appointments by status</p>
                <ul>
                  {report.appointmentsByStatus.map((row) => (
                    <li key={row.status}>
                      {row.status}: {row._count}
                    </li>
                  ))}
                </ul>
                <p>
                  Payment volume: {report.completedPayments.count} / $
                  {(report.completedPayments.totalCents / 100).toFixed(2)}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Departments</h2>
          <p className="muted">Doctors assign themselves to these when editing their profile.</p>
          <form onSubmit={addDep} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            <input
              placeholder="Department name"
              value={depName}
              onChange={(e) => setDepName(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">
              Add
            </button>
          </form>
          <ul>
            {deps.map((d) => (
              <li key={d.id}>
                {d.name} {d.branch && <span className="muted">({d.branch.name})</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Create doctor account</h2>
          <p className="muted">
            Creates login only. The doctor signs in and enters specialty, department, and available
            hours.
          </p>
          <form onSubmit={addDoctor}>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={docForm.email}
                onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={docForm.password}
                onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Full name</label>
              <input
                value={docForm.name}
                onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Phone (optional)</label>
              <input
                value={docForm.phone}
                onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Initial department (optional)</label>
              <select
                value={docForm.departmentId}
                onChange={(e) => setDocForm({ ...docForm, departmentId: e.target.value })}
              >
                <option value="">—</option>
                {deps.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">
              Create doctor account
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Recent appointments (hospital-wide)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          New bookings from patients show up here for every admin.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {appts.slice(0, 40).map((a) => (
                <tr key={a.id}>
                  <td>{fmt(a.startDateTime)}</td>
                  <td>{a.patient?.name}</td>
                  <td>{a.doctor?.user?.name}</td>
                  <td>{a.status}</td>
                  <td>
                    {a.interactionNotes?.length ? (
                      <span title={a.interactionNotes.map((n) => n.summary).join(" · ")}>
                        {a.interactionNotes.length}
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Visit notes (all doctors)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Interaction notes doctors save on appointments; use for oversight and continuity.
        </p>
        {patientRecs.length === 0 ? (
          <p className="muted">No notes recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Doctor</th>
                  <th>Patient</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {patientRecs.slice(0, 50).map((n) => (
                  <tr key={n.id}>
                    <td>{fmt(n.createdAt)}</td>
                    <td>{n.doctor?.user?.name}</td>
                    <td>
                      {n.appointment?.patient?.name}
                      <span className="muted" style={{ display: "block", fontSize: "0.85rem" }}>
                        {n.appointment?.patient?.email}
                      </span>
                    </td>
                    <td style={{ maxWidth: 320 }}>{n.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Doctors</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Specialty</th>
                <th>Department</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td>{d.user?.name}</td>
                  <td>{d.user?.email}</td>
                  <td>{d.specialty || "—"}</td>
                  <td>{d.department?.name || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
