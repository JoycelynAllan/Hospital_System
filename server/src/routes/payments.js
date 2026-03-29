import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

export const paymentsRouter = Router();
paymentsRouter.use(authMiddleware);

/**
 * Simulated gateway: marks payment complete and logs reminder hook.
 * Replace provider string with Flutterwave/Paystack/Stripe integration.
 */
paymentsRouter.post("/appointments/:appointmentId/checkout", requireRole("PATIENT"), async (req, res) => {
  const { amountCents, currency, provider } = req.body;
  const appointmentId = req.params.appointmentId;
  if (amountCents == null || !provider) {
    return res.status(400).json({ error: "amountCents and provider required" });
  }

  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, patientId: req.user.id, status: "SCHEDULED" },
  });
  if (!appt) return res.status(404).json({ error: "Appointment not found" });

  const payment = await prisma.payment.create({
    data: {
      appointmentId: appt.id,
      amountCents: Number(amountCents),
      currency: currency || "USD",
      provider: String(provider),
      status: "COMPLETED",
      externalRef: `sim_${Date.now()}`,
    },
  });

  // Stub: where SMS/email reminders would be queued
  console.log(
    `[HAPMS] Reminder hook: payment ${payment.id} for patient ${req.user.id} — send SMS/email confirmation`
  );

  res.status(201).json(payment);
});

paymentsRouter.get("/appointments/:appointmentId", authMiddleware, async (req, res) => {
  const appt = await prisma.appointment.findFirst({
    where: { id: req.params.appointmentId },
    include: { payments: true, patient: true },
  });
  if (!appt) return res.status(404).json({ error: "Not found" });
  if (req.user.role === "PATIENT" && appt.patientId !== req.user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }
  res.json(appt.payments);
});
