import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { signToken, authMiddleware } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  try {
    const rawEmail = req.body.email;
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const { password, name, phone, role: roleRaw, inviteCode } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: "email, password, and name are required" });
    }

    const roleUpper = String(roleRaw || "PATIENT").toUpperCase();
    const role =
      roleUpper === "DOCTOR" ? "DOCTOR" : roleUpper === "ADMIN" ? "ADMIN" : "PATIENT";

    if (role === "ADMIN") {
      const expected = process.env.ADMIN_REGISTER_INVITE;
      if (!expected || !inviteCode || inviteCode !== expected) {
        return res.status(403).json({
          error:
            "Admin signup requires a valid invite code. Ask your organization or set ADMIN_REGISTER_INVITE on the server.",
        });
      }
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);

    let user;
    if (role === "DOCTOR") {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          phone: phone || null,
          role: "DOCTOR",
          doctorProfile: { create: { specialty: null } },
        },
      });
    } else if (role === "ADMIN") {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          phone: phone || null,
          role: "ADMIN",
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          phone: phone || null,
          role: "PATIENT",
        },
      });
    }

    const token = signToken({ id: user.id, role: user.role, email: user.email });
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (e) {
    console.error(e);
    const msg = String(e.message || "");
    if (e.code === "P2002" || msg.includes("Unique constraint") || msg.includes("duplicate")) {
      return res.status(409).json({ error: "That email is already registered" });
    }
    res.status(500).json({ error: "Registration failed" });
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { password } = req.body;
    const email =
      typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email || !password) {
      return res.status(400).json({ error: "email and password required" });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = signToken({ id: user.id, role: user.role, email: user.email });
    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Login failed" });
  }
});

authRouter.get("/me", authMiddleware, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, email: true, name: true, phone: true, role: true, branchId: true },
  });
  if (!user) return res.status(404).json({ error: "Not found" });
  res.json(user);
});
