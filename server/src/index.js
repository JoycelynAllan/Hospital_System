import "dotenv/config";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.js";
import { doctorsPublicRouter } from "./routes/doctorsPublic.js";
import { departmentsPublicRouter } from "./routes/departmentsPublic.js";
import { appointmentsRouter } from "./routes/appointments.js";
import { doctorPortalRouter } from "./routes/doctorPortal.js";
import { adminRouter } from "./routes/admin.js";
import { paymentsRouter } from "./routes/payments.js";
import { feedPublicRouter } from "./routes/feedPublic.js";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "HAPMS API" });
});

app.use("/api/auth", authRouter);
app.use("/api/departments", departmentsPublicRouter);
app.use("/api/doctors", doctorsPublicRouter);
app.use("/api/appointments", appointmentsRouter);
app.use("/api/doctor", doctorPortalRouter);
app.use("/api/admin", adminRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/feed", feedPublicRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const server = app.listen(PORT, () => {
  console.log(`HAPMS API listening on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `\nPort ${PORT} is already in use.\n` +
        `• Stop the other process, or set PORT in server/.env (e.g. PORT=4001) and set the same URL in client/vite.config.js proxy.\n` +
        `• Windows: netstat -ano | findstr :${PORT}  then  taskkill /PID <pid> /F\n`
    );
  } else {
    console.error(err);
  }
  process.exit(1);
});
