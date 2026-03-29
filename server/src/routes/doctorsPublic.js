import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { getBookableSlots } from "../lib/bookableSlots.js";

export const doctorsPublicRouter = Router();

function hasSpecialty(d) {
  return d.specialty != null && String(d.specialty).trim().length > 0;
}

/** List doctors that have set a specialty (admin does not set specialty). Optional text filter. */
doctorsPublicRouter.get("/", async (req, res) => {
  try {
    const { specialty } = req.query;

    const doctors = await prisma.doctorProfile.findMany({
      where: specialty
        ? { specialty: { contains: String(specialty) } }
        : {},
      include: {
        user: { select: { id: true, name: true, email: true } },
        department: true,
        availabilitySlots: {
          where: { endDateTime: { gt: new Date() } },
          orderBy: { startDateTime: "asc" },
        },
      },
    });

    const listed = doctors.filter(hasSpecialty);
    res.json(listed);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list doctors" });
  }
});

/** Discrete bookable slots (30 min) derived from doctor availability minus bookings */
doctorsPublicRouter.get("/:id/bookable-slots", async (req, res) => {
  try {
    const doc = await prisma.doctorProfile.findUnique({
      where: { id: req.params.id },
      include: { user: { select: { name: true } } },
    });
    if (!doc || !hasSpecialty(doc)) {
      return res.status(404).json({ error: "Doctor not found or not accepting bookings yet" });
    }
    const slots = await getBookableSlots(doc.id);
    res.json({ doctorId: doc.id, doctorName: doc.user?.name, slots });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load slots" });
  }
});

doctorsPublicRouter.get("/:id", async (req, res) => {
  try {
    const doc = await prisma.doctorProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        department: true,
        availabilitySlots: {
          where: { endDateTime: { gt: new Date() } },
          orderBy: { startDateTime: "asc" },
        },
      },
    });
    if (!doc) return res.status(404).json({ error: "Doctor not found" });
    res.json(doc);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load doctor" });
  }
});
