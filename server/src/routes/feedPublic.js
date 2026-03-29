import { Router } from "express";
import { prisma } from "../lib/prisma.js";

/** Public feed: recent doctor availability windows (for patients & transparency) */
export const feedPublicRouter = Router();

feedPublicRouter.get("/recent-availability", async (_req, res) => {
  try {
    const slots = await prisma.availabilitySlot.findMany({
      where: { endDateTime: { gt: new Date() } },
      orderBy: { startDateTime: "asc" },
      take: 50,
      include: {
        doctor: {
          include: {
            user: { select: { name: true } },
            department: true,
          },
        },
      },
    });
    res.json(slots);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load availability feed" });
  }
});
