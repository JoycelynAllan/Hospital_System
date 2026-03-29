import { prisma } from "./prisma.js";

/** Fixed visit length — patients book one slot at a time */
export const SLOT_MS = 30 * 60 * 1000;

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Returns discrete bookable intervals from doctor availability windows,
 * minus any SCHEDULED appointments. Optionally ignore one appointment (reschedule).
 */
export async function getBookableSlots(doctorProfileId, { excludeAppointmentId } = {}) {
  const now = new Date();
  const windows = await prisma.availabilitySlot.findMany({
    where: {
      doctorProfileId,
      endDateTime: { gt: now },
    },
    orderBy: { startDateTime: "asc" },
  });

  const appointments = await prisma.appointment.findMany({
    where: {
      doctorProfileId,
      status: "SCHEDULED",
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
  });

  const apptRanges = appointments.map((a) => ({
    start: new Date(a.startDateTime).getTime(),
    end: new Date(a.endDateTime).getTime(),
  }));

  const out = [];

  for (const w of windows) {
    const wStart = new Date(w.startDateTime);
    const wEnd = new Date(w.endDateTime);
    let t = Math.max(wStart.getTime(), now.getTime());
    const endMs = wEnd.getTime();

    while (t + SLOT_MS <= endMs) {
      const slotStart = new Date(t);
      const slotEnd = new Date(t + SLOT_MS);
      const conflict = apptRanges.some((r) =>
        overlaps(t, t + SLOT_MS, r.start, r.end)
      );
      if (!conflict) {
        out.push({
          startDateTime: slotStart.toISOString(),
          endDateTime: slotEnd.toISOString(),
        });
      }
      t += SLOT_MS;
    }
  }

  return out;
}

/** True if start/end match one generated bookable slot exactly */
export async function isValidBookableSlot(
  doctorProfileId,
  start,
  end,
  excludeAppointmentId
) {
  const slots = await getBookableSlots(doctorProfileId, { excludeAppointmentId });
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return slots.some(
    (sl) =>
      new Date(sl.startDateTime).getTime() === s &&
      new Date(sl.endDateTime).getTime() === e
  );
}
