import { Router } from "express";
import { prisma } from "../lib/prisma.js";

/** Departments created by admin — read-only list for doctor profile & filters */
export const departmentsPublicRouter = Router();

departmentsPublicRouter.get("/", async (_req, res) => {
  try {
    const deps = await prisma.department.findMany({
      orderBy: { name: "asc" },
      include: { branch: true },
    });
    res.json(deps);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list departments" });
  }
});
