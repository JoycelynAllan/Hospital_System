import { Link } from "react-router-dom";

/**
 * Patient-facing medicines / pharmacy placeholder.
 * Extend later with prescriptions from visits or EHR integration.
 */
export default function PatientMedicine() {
  return (
    <div>
      <div className="topbar" style={{ border: "none", marginBottom: "1rem", paddingBottom: 0 }}>
        <div>
          <h1 style={{ margin: 0 }}>Medicine</h1>
          <p className="muted" style={{ margin: 0 }}>
            Track medications and instructions linked to your care
          </p>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Your medications</h2>
        <p className="muted">
          When your doctor records prescriptions during visits, they can appear here. This section
          is ready for integration with your hospital&apos;s pharmacy or EHR.
        </p>
        <p className="muted">
          For now, keep your medication list with your doctor or pharmacist. Book or view visits
          under{" "}
          <Link to="/patient/appointments">Appointments</Link>.
        </p>
      </div>

      <div className="card" style={{ background: "var(--surface2)", borderStyle: "dashed" }}>
        <h3 style={{ marginTop: 0 }}>Tips</h3>
        <ul className="muted" style={{ margin: 0, paddingLeft: "1.25rem" }}>
          <li>Bring a list of current medications to each appointment.</li>
          <li>Ask your doctor about interactions when starting something new.</li>
        </ul>
      </div>
    </div>
  );
}
