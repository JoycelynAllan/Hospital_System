import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

export const doctorPortalRouter = Router();
doctorPortalRouter.use(authMiddleware, requireRole("DOCTOR"));

doctorPortalRouter.get("/profile", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({
    where: { userId: req.user.id },
    include: { department: true, user: { select: { name: true, email: true } } },
  });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  res.json(profile);
});

/** Doctor sets their own specialty, department (from admin list), and bio */
doctorPortalRouter.patch("/profile", async (req, res) => {
  const { specialty, departmentId, bio } = req.body;
  const profile = await prisma.doctorProfile.findUnique({
    where: { userId: req.user.id },
  });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });

  const spec = specialty != null ? String(specialty).trim() : "";
  if (!spec) {
    return res.status(400).json({ error: "Specialty is required (what you practice)" });
  }

  const updated = await prisma.doctorProfile.update({
    where: { id: profile.id },
    data: {
      specialty: spec,
      departmentId: departmentId === undefined ? profile.departmentId : departmentId || null,
      ...(bio !== undefined ? { bio: bio || null } : {}),
    },
    include: { department: true, user: { select: { name: true, email: true } } },
  });
  res.json(updated);
});

doctorPortalRouter.get("/schedule", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });

  const { from, to } = req.query;
  const where = {
    doctorProfileId: profile.id,
    ...(from && to
      ? {
          startDateTime: { gte: new Date(String(from)) },
          endDateTime: { lte: new Date(String(to)) },
        }
      : {}),
  };

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      patient: { select: { id: true, name: true, email: true, phone: true } },
      interactionNotes: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { startDateTime: "asc" },
  });
  res.json(appointments);
});

/** Doctor cancels an appointment on their schedule */
doctorPortalRouter.post("/appointments/:id/cancel", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const appt = await prisma.appointment.findFirst({
    where: {
      id: req.params.id,
      doctorProfileId: profile.id,
      status: "SCHEDULED",
    },
  });
  if (!appt) return res.status(404).json({ error: "Scheduled appointment not found" });
  const updated = await prisma.appointment.update({
    where: { id: appt.id },
    data: { status: "CANCELLED" },
  });
  res.json(updated);
});

/** All patients who visited this doctor, with visits and notes */
doctorPortalRouter.get("/patient-records", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const appointments = await prisma.appointment.findMany({
    where: { doctorProfileId: profile.id },
    include: {
      patient: { select: { id: true, name: true, email: true, phone: true } },
      interactionNotes: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { startDateTime: "desc" },
  });
  const byPatient = new Map();
  for (const a of appointments) {
    const pid = a.patientId;
    if (!byPatient.has(pid)) {
      byPatient.set(pid, {
        patient: a.patient,
        visits: [],
      });
    }
    byPatient.get(pid).visits.push({
      appointmentId: a.id,
      startDateTime: a.startDateTime,
      endDateTime: a.endDateTime,
      status: a.status,
      notes: a.interactionNotes,
    });
  }
  res.json([...byPatient.values()]);
});

doctorPortalRouter.get("/availability", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const slots = await prisma.availabilitySlot.findMany({
    where: { doctorProfileId: profile.id, endDateTime: { gt: new Date() } },
    orderBy: { startDateTime: "asc" },
  });
  res.json(slots);
});

doctorPortalRouter.post("/availability", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const { startDateTime, endDateTime } = req.body;
  if (!startDateTime || !endDateTime) {
    return res.status(400).json({ error: "startDateTime and endDateTime required" });
  }
  const start = new Date(startDateTime);
  const end = new Date(endDateTime);
  if (!(start < end)) return res.status(400).json({ error: "Invalid range" });
  const slot = await prisma.availabilitySlot.create({
    data: { doctorProfileId: profile.id, startDateTime: start, endDateTime: end },
  });
  res.status(201).json(slot);
});

doctorPortalRouter.delete("/availability/:id", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const slot = await prisma.availabilitySlot.findFirst({
    where: { id: req.params.id, doctorProfileId: profile.id },
  });
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  await prisma.availabilitySlot.delete({ where: { id: slot.id } });
  res.json({ ok: true });
});

doctorPortalRouter.post("/notes", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const { appointmentId, summary } = req.body;
  if (!appointmentId || !summary) {
    return res.status(400).json({ error: "appointmentId and summary required" });
  }
  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorProfileId: profile.id },
  });
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  const note = await prisma.interactionNote.create({
    data: {
      doctorProfileId: profile.id,
      appointmentId: appt.id,
      summary: String(summary),
    },
  });
  res.status(201).json(note);
});

doctorPortalRouter.get("/history/:patientId", async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ error: "Doctor profile missing" });
  const patientId = req.params.patientId;
  const apps = await prisma.appointment.findMany({
    where: { patientId, doctorProfileId: profile.id },
    include: { interactionNotes: true },
    orderBy: { startDateTime: "desc" },
  });
  res.json(apps);
});
