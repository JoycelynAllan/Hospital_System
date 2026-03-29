import { useEffect, useState } from "react";
import { api } from "../api.js";

function fmt(d) {
  return new Date(d).toLocaleString();
}

export default function PatientDashboard() {
  const [specialty, setSpecialty] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [mine, setMine] = useState([]);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookable, setBookable] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [loadingReschedule, setLoadingReschedule] = useState(false);

  async function loadDoctors() {
    const q = new URLSearchParams();
    if (specialty.trim()) q.set("specialty", specialty.trim());
    const path = `/doctors${q.toString() ? `?${q}` : ""}`;
    const data = await api(path);
    setDoctors(data);
  }

  async function loadMine() {
    const data = await api("/appointments/me");
    setMine(data);
  }

  async function loadFeed() {
    const data = await api("/feed/recent-availability");
    setFeed(data);
  }

  useEffect(() => {
    setLoading(true);
    Promise.all([loadDoctors(), loadMine(), loadFeed()])
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function search(e) {
    e.preventDefault();
    setErr("");
    try {
      await loadDoctors();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function openDoctor(d) {
    setErr("");
    setSelectedDoctor(d);
    setBookable([]);
    setLoadingSlots(true);
    try {
      const data = await api(`/doctors/${d.id}/bookable-slots`);
      setBookable(data.slots || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoadingSlots(false);
    }
  }

  async function bookSlot(slot) {
    if (!selectedDoctor) return;
    setErr("");
    try {
      await api("/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctorProfileId: selectedDoctor.id,
          startDateTime: slot.startDateTime,
          endDateTime: slot.endDateTime,
        }),
      });
      setSelectedDoctor(null);
      setBookable([]);
      await loadMine();
      await loadDoctors();
      await loadFeed();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function openReschedule(appt) {
    setErr("");
    setRescheduleAppt(appt);
    setRescheduleSlots([]);
    setLoadingReschedule(true);
    try {
      const data = await api(`/appointments/${appt.id}/reschedule-slots`);
      setRescheduleSlots(data.slots || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoadingReschedule(false);
    }
  }

  async function applyReschedule(slot) {
    if (!rescheduleAppt) return;
    setErr("");
    try {
      await api(`/appointments/${rescheduleAppt.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          startDateTime: slot.startDateTime,
          endDateTime: slot.endDateTime,
        }),
      });
      setRescheduleAppt(null);
      setRescheduleSlots([]);
      await loadMine();
      await loadDoctors();
      await loadFeed();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function cancel(id) {
    if (!confirm("Cancel this appointment?")) return;
    setErr("");
    try {
      await api(`/appointments/${id}/cancel`, { method: "POST" });
      await loadMine();
      await loadFeed();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function pay(appt) {
    const amount = window.prompt("Amount (USD, e.g. 25 for $25.00)", "25");
    if (amount == null) return;
    const cents = Math.round(parseFloat(amount, 10) * 100);
    if (Number.isNaN(cents) || cents <= 0) return;
    setErr("");
    try {
      await api(`/payments/appointments/${appt.id}/checkout`, {
        method: "POST",
        body: JSON.stringify({
          amountCents: cents,
          currency: "USD",
          provider: "checkout",
        }),
      });
      await loadMine();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div>
      <div className="topbar" style={{ border: "none", marginBottom: "1rem", paddingBottom: 0 }}>
        <div>
          <h1 style={{ margin: 0 }}>Appointments</h1>
          <p className="muted" style={{ margin: 0 }}>
            Choose a doctor, then pick one of their available 30-minute slots. New doctor hours
            appear below when published.
          </p>
        </div>
      </div>

      {err && <p className="error">{err}</p>}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <h2 style={{ marginTop: 0 }}>Recently published doctor hours</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          When doctors add availability, it shows here and updates bookable slots.
        </p>
        {feed.length === 0 ? (
          <p className="muted">No upcoming windows listed yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {feed.slice(0, 12).map((s) => (
              <li
                key={s.id}
                style={{
                  padding: "0.45rem 0",
                  borderBottom: "1px solid var(--border)",
                  fontSize: "0.9rem",
                }}
              >
                <strong>{s.doctor?.user?.name}</strong>
                {s.doctor?.specialty ? ` · ${s.doctor.specialty}` : ""}
                <span className="muted"> — {fmt(s.startDateTime)} → {fmt(s.endDateTime)}</span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn btn-ghost" style={{ marginTop: "0.75rem" }} onClick={() => loadFeed().catch((e) => setErr(e.message))}>
          Refresh list
        </button>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Doctors</h2>
          <form onSubmit={search} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <input
              placeholder="Filter by specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              style={{ flex: 1, minWidth: 200 }}
            />
            <button type="submit" className="btn btn-primary">
              Search
            </button>
          </form>
          {loading ? (
            <p className="muted">Loading…</p>
          ) : doctors.length === 0 ? (
            <p className="muted">
              No doctors listed yet. Doctors must set their specialty and available hours before they
              appear here.
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0 }}>
              {doctors.map((d) => (
                <li
                  key={d.id}
                  className="card"
                  style={{
                    background: "var(--surface2)",
                    marginBottom: "0.75rem",
                    border:
                      selectedDoctor?.id === d.id
                        ? "1px solid rgba(25, 118, 210, 0.45)"
                        : undefined,
                  }}
                >
                  <strong>{d.user?.name}</strong>{" "}
                  <span className="badge">{d.specialty}</span>
                  {d.department && <span className="muted"> · {d.department.name}</span>}
                  <p className="muted" style={{ margin: "0.35rem 0", fontSize: "0.9rem" }}>
                    Select this doctor to see open times from their schedule.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={() => openDoctor(d)}>
                    View available times
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>My appointments</h2>
          {mine.length === 0 ? (
            <p className="muted">No appointments yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Doctor</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((a) => (
                    <tr key={a.id}>
                      <td>{fmt(a.startDateTime)}</td>
                      <td>{a.doctor?.user?.name}</td>
                      <td>{a.status}</td>
                      <td>
                        {a.payments?.length > 0 ? (
                          <span className="badge">Paid</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        {a.status === "SCHEDULED" && (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => openReschedule(a)}
                            >
                              Reschedule
                            </button>{" "}
                            <button type="button" className="btn btn-ghost" onClick={() => pay(a)}>
                              Pay
                            </button>{" "}
                            <button type="button" className="btn btn-danger" onClick={() => cancel(a.id)}>
                              Cancel
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedDoctor && (
        <div className="card" style={{ borderColor: "rgba(25, 118, 210, 0.35)" }}>
          <h3 style={{ marginTop: 0 }}>Book — {selectedDoctor.user?.name}</h3>
          <p className="muted">
            Times are 30 minutes each, taken from this doctor&apos;s published availability.
          </p>
          {loadingSlots ? (
            <p className="muted">Loading open times…</p>
          ) : bookable.length === 0 ? (
            <p className="muted">No open slots right now. Try another doctor or check back later.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {bookable.map((slot, i) => (
                <button
                  key={`${slot.startDateTime}-${i}`}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => bookSlot(slot)}
                >
                  {fmt(slot.startDateTime)}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ marginTop: "1rem" }}
            onClick={() => {
              setSelectedDoctor(null);
              setBookable([]);
            }}
          >
            Close
          </button>
        </div>
      )}

      {rescheduleAppt && (
        <div className="card" style={{ borderColor: "rgba(250, 204, 21, 0.35)" }}>
          <h3 style={{ marginTop: 0 }}>Reschedule</h3>
          <p className="muted">Choose a new 30-minute slot from this doctor&apos;s schedule.</p>
          {loadingReschedule ? (
            <p className="muted">Loading…</p>
          ) : rescheduleSlots.length === 0 ? (
            <p className="muted">No alternative slots available.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {rescheduleSlots.map((slot, i) => (
                <button
                  key={`${slot.startDateTime}-r-${i}`}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => applyReschedule(slot)}
                >
                  {fmt(slot.startDateTime)}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ marginTop: "1rem" }}
            onClick={() => setRescheduleAppt(null)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
