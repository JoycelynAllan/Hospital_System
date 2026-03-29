# HAPMS — Hospital Appointment & Payment Management System

Full-stack demo aligned with the **HAPMS** presentation: patient booking, doctor schedules and notes, admin reporting, and a simulated payment checkout with reminder hooks.

## Stack

- **Frontend:** React (Vite), React Router — port **5173**, proxies `/api` to the backend.
- **Backend:** Node.js, Express, Prisma, **MongoDB Atlas** (connection string in `server/.env` as `DATABASE_URL`).
- **Auth:** JWT bearer tokens.

Copy `server/.env.example` to `server/.env` and set your Atlas URI. The database name is included in the path (e.g. `...mongodb.net/hapms?...`).

**MongoDB Atlas:** Under **Network Access**, allow your current IP (or `0.0.0.0/0` for development only) or the API cannot connect.

### “Failed to fetch” on register / login

The browser could not reach the API. Start the stack from the project root with `npm run dev` (starts API on **4000** and Vite on **5173**). If only the web app is running, requests to `/api` will fail.

## Quick start (recommended)

From the **project root** (`Hospital System`):

```bash
npm install
npm run db:push
npm run dev
```

**First admin:** add to `server/.env`: `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run db:seed` once. The seed does **not** create demo doctors or patients.

This starts **both** the API (**http://localhost:4000**) and the Vite app (**http://localhost:5173**) in one terminal. Open **http://localhost:5173** in your browser.

The API script frees port **4000** before starting (see troubleshooting below).

### Run API and web separately (optional)

**Backend** — `cd server` → `npm install` → `npx prisma db push` → `npx prisma db seed` → `npm run dev`  
**Frontend** — `cd client` → `npm install` → `npm run dev`

API: `http://localhost:4000` — `GET /api/health`  
App: **http://localhost:5173**

### Port 4000 already in use (`EADDRINUSE`)

Another process (often a previous `npm run dev` you closed without stopping Node) is using port **4000**. On Windows, free it:

```powershell
netstat -ano | findstr :4000
taskkill /PID <PID_FROM_LAST_COLUMN> /F
```

Or set a different port in `server/.env`: `PORT=4001`, then in `client/vite.config.js` set the proxy target to `http://localhost:4001`.

## Roles and sign-up

| Role    | Sign up | Sign in |
| ------- | ------- | ------- |
| Patient | `/register/patient` (home page → **Sign up**) | `/login?role=patient` |
| Doctor  | `/register/doctor` | `/login?role=doctor` |
| Admin   | `/register/admin` **requires** `ADMIN_REGISTER_INVITE` in `server/.env` (same string entered in the form) | `/login?role=admin` |

You can still create the first admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` + `npm run db:seed`, or use admin self-signup with an invite code.

## Typical flow

1. **Admin:** Create **departments**. Create **doctor accounts** (login only — no specialty in admin).
2. **Doctor:** Sign in → set **specialty**, optional **department**, and **available hours** (time ranges). Patients only see doctors who have saved a specialty; bookings are **30-minute slots** generated inside those ranges.
3. **Patient:** Register or sign in → choose a **doctor** → pick an **open time** from that doctor’s list → optional pay / reschedule / cancel.

## Payments & notifications

`POST /api/payments/appointments/:appointmentId/checkout` completes a **simulated** payment and logs a reminder hook to the console. Replace with Flutterwave, Paystack, or Stripe and wire SMS/email there.

## Deployment notes

- **Vercel:** Deploy the `client` build; set API URL env and point `vite` proxy or `api` base to your hosted API.
- **Database:** Keep `DATABASE_URL` pointing at MongoDB Atlas (or another MongoDB). Run `npm run db:push` after schema changes. Do **not** commit `server/.env`; rotate database credentials if they are ever exposed.

## License

Educational / project use.
