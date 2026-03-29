import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { getBookableSlots, isValidBookableSlot } from "../lib/bookableSlots.js";

export const appointmentsRouter = Router();

appointmentsRouter.use(authMiddleware);

appointmentsRouter.get("/me", requireRole("PATIENT"), async (req, res) => {
  try {
    const list = await prisma.appointment.findMany({
      where: { patientId: req.user.id },
      include: {
        doctor: {
          include: { user: { select: { name: true, email: true } }, department: true },
        },
        payments: true,
      },
      orderBy: { startDateTime: "asc" },
    });
    res.json(list);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load appointments" });
  }
});

/** Reschedule options: bookable slots for this appointment's doctor, excluding this booking */
appointmentsRouter.get("/:id/reschedule-slots", requireRole("PATIENT"), async (req, res) => {
  try {
    const appt = await prisma.appointment.findFirst({
      where: { id: req.params.id, patientId: req.user.id },
      include: { doctor: true },
    });
    if (!appt || appt.status !== "SCHEDULED") {
      return res.status(404).json({ error: "Appointment not found" });
    }
    const slots = await getBookableSlots(appt.doctorProfileId, {
      excludeAppointmentId: appt.id,
    });
    res.json({ slots });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load slots" });
  }
});

appointmentsRouter.post("/", requireRole("PATIENT"), async (req, res) => {
  try {
    const { doctorProfileId, startDateTime, endDateTime } = req.body;
    if (!doctorProfileId || !startDateTime || !endDateTime) {
      return res.status(400).json({ error: "doctorProfileId, startDateTime, endDateTime required" });
    }
    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    if (!(start < end)) return res.status(400).json({ error: "Invalid time range" });

    const ok = await isValidBookableSlot(doctorProfileId, start, end);
    if (!ok) {
      return res.status(400).json({
        error: "Pick an available slot from the doctor's published schedule",
      });
    }

    const appt = await prisma.appointment.create({
      data: {
        patientId: req.user.id,
        doctorProfileId,
        startDateTime: start,
        endDateTime: end,
        status: "SCHEDULED",
      },
      include: {
        doctor: { include: { user: { select: { name: true } } } },
      },
    });
    res.status(201).json(appt);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Booking failed" });
  }
});

appointmentsRouter.patch("/:id", requireRole("PATIENT"), async (req, res) => {
  try {
    const { startDateTime, endDateTime } = req.body;
    const appt = await prisma.appointment.findFirst({
      where: { id: req.params.id, patientId: req.user.id },
    });
    if (!appt || appt.status !== "SCHEDULED") {
      return res.status(404).json({ error: "Appointment not found or not editable" });
    }
    const start = startDateTime ? new Date(startDateTime) : new Date(appt.startDateTime);
    const end = endDateTime ? new Date(endDateTime) : new Date(appt.endDateTime);
    if (!(start < end)) return res.status(400).json({ error: "Invalid time range" });

    const ok = await isValidBookableSlot(appt.doctorProfileId, start, end, appt.id);
    if (!ok) {
      return res.status(400).json({
        error: "Pick an available slot from the doctor's published schedule",
      });
    }

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { startDateTime: start, endDateTime: end },
      include: {
        doctor: { include: { user: { select: { name: true } } } },
      },
    });
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Reschedule failed" });
  }
});

appointmentsRouter.post("/:id/cancel", requireRole("PATIENT"), async (req, res) => {
  try {
    const appt = await prisma.appointment.findFirst({
      where: { id: req.params.id, patientId: req.user.id },
    });
    if (!appt) return res.status(404).json({ error: "Not found" });
    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { status: "CANCELLED" },
    });
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Cancel failed" });
  }
});
