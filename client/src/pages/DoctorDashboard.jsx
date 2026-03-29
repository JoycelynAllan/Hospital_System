import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";

function fmt(d) {
  return new Date(d).toLocaleString();
}

export default function DoctorDashboard() {
  const { logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [patientRecords, setPatientRecords] = useState([]);
  const [slots, setSlots] = useState([]);
  const [err, setErr] = useState("");
  const [slotStart, setSlotStart] = useState("");
  const [slotEnd, setSlotEnd] = useState("");
  const [noteAppt, setNoteAppt] = useState("");
  const [noteText, setNoteText] = useState("");
  const [profileForm, setProfileForm] = useState({
    specialty: "",
    departmentId: "",
    bio: "",
  });

  async function refresh() {
    const [p, s, sl, deps, rec] = await Promise.all([
      api("/doctor/profile"),
      api("/doctor/schedule"),
      api("/doctor/availability"),
      api("/departments"),
      api("/doctor/patient-records"),
    ]);
    setProfile(p);
    setSchedule(s);
    setSlots(sl);
    setDepartments(deps);
    setPatientRecords(rec);
    setProfileForm({
      specialty: p.specialty || "",
      departmentId: p.departmentId || "",
      bio: p.bio || "",
    });
  }

  useEffect(() => {
    refresh().catch((e) => setErr(e.message));
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setErr("");
    try {
      await api("/doctor/profile", {
        method: "PATCH",
        body: JSON.stringify({
          specialty: profileForm.specialty,
          departmentId: profileForm.departmentId || null,
          bio: profileForm.bio || null,
        }),
      });
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function addSlot(e) {
    e.preventDefault();
    setErr("");
    try {
      await api("/doctor/availability", {
        method: "POST",
        body: JSON.stringify({
          startDateTime: new Date(slotStart).toISOString(),
          endDateTime: new Date(slotEnd).toISOString(),
        }),
      });
      setSlotStart("");
      setSlotEnd("");
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function removeSlot(id) {
    setErr("");
    try {
      await api(`/doctor/availability/${id}`, { method: "DELETE" });
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function cancelAppointment(id) {
    if (!confirm("Cancel this appointment? The patient will see it as cancelled.")) return;
    setErr("");
    try {
      await api(`/doctor/appointments/${id}/cancel`, { method: "POST" });
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function saveNote(e) {
    e.preventDefault();
    setErr("");
    try {
      await api("/doctor/notes", {
        method: "POST",
        body: JSON.stringify({ appointmentId: noteAppt, summary: noteText }),
      });
      setNoteAppt("");
      setNoteText("");
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="layout">
      <div className="topbar">
        <div>
          <h1 style={{ margin: 0 }}>Doctor portal</h1>
          <p className="muted" style={{ margin: 0 }}>
            {profile?.user?.name}
            {profile?.specialty ? ` · ${profile.specialty}` : " · set your specialty below"}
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
        <h2 style={{ marginTop: 0 }}>Your profile</h2>
        <p className="muted">
          Enter your specialty and choose a department (created by admin). Patients see 30-minute
          booking slots derived from your available hours below.
        </p>
        <form onSubmit={saveProfile} className="grid-2">
          <div className="field">
            <label>Specialty</label>
            <input
              value={profileForm.specialty}
              onChange={(e) => setProfileForm({ ...profileForm, specialty: e.target.value })}
              placeholder="e.g. Cardiology"
              required
            />
          </div>
          <div className="field">
            <label>Department</label>
            <select
              value={profileForm.departmentId}
              onChange={(e) => setProfileForm({ ...profileForm, departmentId: e.target.value })}
            >
              <option value="">— None —</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Bio (optional)</label>
            <textarea
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Save profile
          </button>
        </form>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Upcoming schedule</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            New patient bookings appear here. You can cancel a scheduled visit or attach visit notes
            below.
          </p>
          {schedule.length === 0 ? (
            <p className="muted">No appointments.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Patient</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((a) => (
                    <tr key={a.id}>
                      <td>{fmt(a.startDateTime)}</td>
                      <td>{a.patient?.name}</td>
                      <td>{a.status}</td>
                      <td>
                        {a.interactionNotes?.length ? (
                          <span title={a.interactionNotes.map((n) => n.summary).join(" · ")}>
                            {a.interactionNotes.length} note{a.interactionNotes.length > 1 ? "s" : ""}
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        {a.status === "SCHEDULED" && (
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => cancelAppointment(a.id)}
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Available hours</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Add one or more time ranges when you accept visits. Patients book fixed 30-minute slots
            inside these ranges. Published hours also appear on patient and admin dashboards.
          </p>
          <form onSubmit={addSlot} className="grid-2">
            <div className="field">
              <label>From</label>
              <input
                type="datetime-local"
                value={slotStart}
                onChange={(e) => setSlotStart(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>To</label>
              <input
                type="datetime-local"
                value={slotEnd}
                onChange={(e) => setSlotEnd(e.target.value)}
                required
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <button type="submit" className="btn btn-primary">
                Add hours
              </button>
            </div>
          </form>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {slots.map((s) => (
              <li
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.5rem 0",
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <span>
                  {fmt(s.startDateTime)} → {fmt(s.endDateTime)}
                </span>
                <button type="button" className="btn btn-danger" onClick={() => removeSlot(s.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Patient visits & records</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Everyone who has an appointment with you, with visit notes you have saved. Admins can see
          the same notes hospital-wide.
        </p>
        {patientRecords.length === 0 ? (
          <p className="muted">No patient history yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {patientRecords.map((row) => (
              <div
                key={row.patient.id}
                className="card"
                style={{ background: "var(--surface2)", margin: 0 }}
              >
                <strong>{row.patient.name}</strong>
                <span className="muted" style={{ marginLeft: "0.5rem" }}>
                  {row.patient.email}
                  {row.patient.phone ? ` · ${row.patient.phone}` : ""}
                </span>
                <ul style={{ listStyle: "none", padding: 0, margin: "0.75rem 0 0" }}>
                  {row.visits.map((v) => (
                    <li
                      key={v.appointmentId}
                      style={{
                        padding: "0.5rem 0",
                        borderBottom: "1px solid var(--border)",
                        fontSize: "0.92rem",
                      }}
                    >
                      <div>
                        {fmt(v.startDateTime)} · <span className="badge">{v.status}</span>
                      </div>
                      {v.notes?.length > 0 ? (
                        <ul style={{ margin: "0.35rem 0 0 1rem" }}>
                          {v.notes.map((n) => (
                            <li key={n.id}>{n.summary}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted" style={{ margin: "0.25rem 0 0" }}>
                          No notes for this visit.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Add visit note</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Tie a note to a specific appointment from your schedule (paste ID or pick from the list).
        </p>
        <form onSubmit={saveNote} className="grid-2">
          <div className="field">
            <label>Appointment</label>
            <select
              value={noteAppt}
              onChange={(e) => setNoteAppt(e.target.value)}
              required
            >
              <option value="">— Choose appointment —</option>
              {schedule.map((a) => (
                <option key={a.id} value={a.id}>
                  {fmt(a.startDateTime)} — {a.patient?.name} ({a.status})
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Summary</label>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary">
            Save note
          </button>
        </form>
      </div>
    </div>
  );
}
