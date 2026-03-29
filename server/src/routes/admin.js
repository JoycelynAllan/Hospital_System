import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

export const adminRouter = Router();
adminRouter.use(authMiddleware, requireRole("ADMIN"));

adminRouter.get("/stats", async (req, res) => {
  const [users, appointments, doctors, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.appointment.count({ where: { status: "SCHEDULED" } }),
    prisma.doctorProfile.count(),
    prisma.payment.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amountCents: true },
    }),
  ]);
  res.json({
    totalUsers: users,
    scheduledAppointments: appointments,
    doctors: doctors,
    revenueCents: revenue._sum.amountCents ?? 0,
  });
});

adminRouter.get("/branches", async (_req, res) => {
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  res.json(branches);
});

adminRouter.post("/branches", async (req, res) => {
  const { name, address } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  const b = await prisma.branch.create({ data: { name, address: address || null } });
  res.status(201).json(b);
});

adminRouter.get("/departments", async (req, res) => {
  const { branchId } = req.query;
  const deps = await prisma.department.findMany({
    where: branchId ? { branchId: String(branchId) } : {},
    include: { branch: true },
    orderBy: { name: "asc" },
  });
  res.json(deps);
});

adminRouter.post("/departments", async (req, res) => {
  const { name, branchId } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  const d = await prisma.department.create({
    data: { name, branchId: branchId || null },
  });
  res.status(201).json(d);
});

adminRouter.patch("/departments/:id", async (req, res) => {
  const { name, branchId } = req.body;
  const d = await prisma.department.update({
    where: { id: req.params.id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(branchId !== undefined ? { branchId: branchId || null } : {}),
    },
  });
  res.json(d);
});

adminRouter.delete("/departments/:id", async (req, res) => {
  await prisma.department.delete({ where: { id: req.params.id } }).catch(() => null);
  res.json({ ok: true });
});

/** Create doctor login only — doctor sets specialty & availability after sign-in */
adminRouter.post("/doctors", async (req, res) => {
  const { email, password, name, phone, departmentId } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: "email, password, and name are required" });
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "Email taken" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      phone: phone || null,
      role: "DOCTOR",
      doctorProfile: {
        create: {
          specialty: null,
          departmentId: departmentId || null,
        },
      },
    },
    include: { doctorProfile: { include: { department: true } } },
  });
  res.status(201).json(user);
});

adminRouter.get("/doctors", async (_req, res) => {
  const doctors = await prisma.doctorProfile.findMany({
    include: {
      user: { select: { id: true, email: true, name: true, phone: true } },
      department: true,
    },
  });
  doctors.sort((a, b) => (a.user?.name || "").localeCompare(b.user?.name || ""));
  res.json(doctors);
});

/** Assign department only — specialty is owned by the doctor */
adminRouter.patch("/doctors/:id", async (req, res) => {
  const { departmentId, bio } = req.body;
  const updated = await prisma.doctorProfile.update({
    where: { id: req.params.id },
    data: {
      ...(departmentId !== undefined ? { departmentId: departmentId || null } : {}),
      ...(bio !== undefined ? { bio: bio || null } : {}),
    },
    include: { user: true, department: true },
  });
  res.json(updated);
});

adminRouter.get("/appointments", async (req, res) => {
  const list = await prisma.appointment.findMany({
    include: {
      patient: { select: { name: true, email: true, phone: true } },
      doctor: { include: { user: { select: { name: true, email: true } } } },
      interactionNotes: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { startDateTime: "desc" },
    take: 500,
  });
  res.json(list);
});

/** All doctors' upcoming availability windows (when hours are published) */
adminRouter.get("/availability-feed", async (_req, res) => {
  const slots = await prisma.availabilitySlot.findMany({
    where: { endDateTime: { gt: new Date() } },
    orderBy: { startDateTime: "desc" },
    take: 80,
    include: {
      doctor: {
        include: {
          user: { select: { name: true, email: true } },
          department: true,
        },
      },
    },
  });
  res.json(slots);
});

/** Hospital-wide visit notes and patient context for oversight */
adminRouter.get("/patient-records", async (_req, res) => {
  const notes = await prisma.interactionNote.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      doctor: {
        include: { user: { select: { name: true, email: true } } },
      },
      appointment: {
        include: {
          patient: { select: { name: true, email: true, phone: true } },
        },
      },
    },
  });
  res.json(notes);
});

adminRouter.get("/reports/summary", async (req, res) => {
  const { from, to } = req.query;
  const whereAppt = {
    ...(from && to
      ? {
          startDateTime: {
            gte: new Date(String(from)),
            lte: new Date(String(to)),
          },
        }
      : {}),
  };
  const [byStatus, payments] = await Promise.all([
    prisma.appointment.groupBy({
      by: ["status"],
      where: whereAppt,
      _count: true,
    }),
    prisma.payment.aggregate({
      where: {
        status: "COMPLETED",
        ...(from && to
          ? {
              createdAt: {
                gte: new Date(String(from)),
                lte: new Date(String(to)),
              },
            }
          : {}),
      },
      _sum: { amountCents: true },
      _count: true,
    }),
  ]);
  res.json({
    appointmentsByStatus: byStatus,
    completedPayments: {
      count: payments._count,
      totalCents: payments._sum.amountCents ?? 0,
    },
  });
});
