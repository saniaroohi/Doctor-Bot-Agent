import { Router } from "express";
import { db } from "@workspace/db";
import { appointmentsTable, usersTable, patientsTable, doctorsTable } from "@workspace/db";
import { eq, desc, and, gte, lte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateAppointmentBody, UpdateAppointmentBody, UpdateAppointmentParams, DeleteAppointmentParams } from "@workspace/api-zod";
import { sendAppointmentSms, sendDoctorAppointmentReminderWhatsApp } from "../services/sms";
import { logger } from "../lib/logger";

const router = Router();

function formatAppt(a: typeof appointmentsTable.$inferSelect & { patientName?: string | null }) {
  return {
    ...a,
    scheduledAt: a.scheduledAt.toISOString(),
    createdAt: a.createdAt.toISOString(),
  };
}

async function getPatientPhone(patientId: number): Promise<string | null> {
  const [patient] = await db.select({ phone: patientsTable.phone }).from(patientsTable).where(eq(patientsTable.userId, patientId)).limit(1);
  return patient?.phone ?? null;
}

// ── List appointments (role-aware) ────────────────────────────────────────────
router.get("/appointments", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const role = req.user!.role;

  if (role === "patient") {
    const appts = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.patientId, userId))
      .orderBy(desc(appointmentsTable.scheduledAt));
    res.json(appts.map(a => formatAppt(a)));
  } else {
    // Doctors only see their own appointments (filtered by doctorId)
    const rows = await db
      .select({
        id: appointmentsTable.id,
        patientId: appointmentsTable.patientId,
        doctorId: appointmentsTable.doctorId,
        doctorName: appointmentsTable.doctorName,
        specialization: appointmentsTable.specialization,
        scheduledAt: appointmentsTable.scheduledAt,
        status: appointmentsTable.status,
        notes: appointmentsTable.notes,
        reminderSent: appointmentsTable.reminderSent,
        createdAt: appointmentsTable.createdAt,
        patientName: usersTable.name,
      })
      .from(appointmentsTable)
      .leftJoin(usersTable, eq(appointmentsTable.patientId, usersTable.id))
      .where(eq(appointmentsTable.doctorId, userId))
      .orderBy(desc(appointmentsTable.scheduledAt));

    // Fire-and-forget: check for upcoming appointments needing WhatsApp reminder
    checkAndSendReminders(userId).catch(err => logger.error({ err }, "Reminder check failed"));

    res.json(rows.map(a => formatAppt(a)));
  }
});

// ── Send WhatsApp reminder for appointments within 1 hour ─────────────────────
async function checkAndSendReminders(doctorId: number): Promise<void> {
  const now = new Date();
  const in55min = new Date(now.getTime() + 55 * 60 * 1000);
  const in65min = new Date(now.getTime() + 65 * 60 * 1000);

  const upcoming = await db
    .select({
      id: appointmentsTable.id,
      scheduledAt: appointmentsTable.scheduledAt,
      doctorName: appointmentsTable.doctorName,
      patientId: appointmentsTable.patientId,
      reminderSent: appointmentsTable.reminderSent,
      patientName: usersTable.name,
    })
    .from(appointmentsTable)
    .leftJoin(usersTable, eq(appointmentsTable.patientId, usersTable.id))
    .where(
      and(
        eq(appointmentsTable.doctorId, doctorId),
        eq(appointmentsTable.reminderSent, false),
        gte(appointmentsTable.scheduledAt, in55min),
        lte(appointmentsTable.scheduledAt, in65min)
      )
    );

  if (upcoming.length === 0) return;

  // Get doctor's phone
  const [doctor] = await db
    .select({ phone: doctorsTable.phone, name: usersTable.name })
    .from(doctorsTable)
    .leftJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.userId, doctorId))
    .limit(1);

  if (!doctor?.phone) return;

  for (const appt of upcoming) {
    await sendDoctorAppointmentReminderWhatsApp(
      doctor.phone,
      doctor.name ?? "Doctor",
      appt.patientName ?? `Patient #${appt.patientId}`,
      appt.scheduledAt.toISOString()
    );
    await db.update(appointmentsTable).set({ reminderSent: true }).where(eq(appointmentsTable.id, appt.id));
    logger.info({ apptId: appt.id }, "Appointment reminder WhatsApp sent");
  }
}

// ── Book appointment ──────────────────────────────────────────────────────────
router.post("/appointments", requireAuth, async (req, res) => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user!.userId;
  const { doctorName, specialization, scheduledAt, notes } = parsed.data;

  // Accept doctorId from the body even if the Zod schema doesn't include it
  const doctorId = typeof (req.body as any).doctorId === "number" ? (req.body as any).doctorId : null;

  const [appt] = await db.insert(appointmentsTable).values({
    patientId: userId,
    doctorId,
    doctorName,
    specialization,
    scheduledAt: new Date(scheduledAt),
    notes: notes ?? null,
    status: "pending",
  }).returning();

  const phone = await getPatientPhone(userId);
  if (phone) {
    sendAppointmentSms(phone, req.user!.name, doctorName ?? "your doctor", appt.scheduledAt.toISOString(), "booked")
      .catch(err => logger.error({ err }, "Failed to send appointment booked SMS"));
  }

  res.status(201).json(formatAppt(appt));
});

// ── Update appointment status ─────────────────────────────────────────────────
router.patch("/appointments/:id", requireAuth, async (req, res) => {
  const paramsParsed = UpdateAppointmentParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid appointment ID" });
    return;
  }
  const bodyParsed = UpdateAppointmentBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [appt] = await db.update(appointmentsTable)
    .set(bodyParsed.data)
    .where(eq(appointmentsTable.id, paramsParsed.data.id))
    .returning();
  if (!appt) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const newStatus = bodyParsed.data.status;
  if (newStatus && ["confirmed", "cancelled", "completed"].includes(newStatus)) {
    const phone = await getPatientPhone(appt.patientId);
    if (phone) {
      const smsStatus = newStatus as "confirmed" | "cancelled" | "completed";
      sendAppointmentSms(phone, "", appt.doctorName ?? "your doctor", appt.scheduledAt.toISOString(), smsStatus)
        .catch(err => logger.error({ err }, "Failed to send appointment status SMS"));
    }
  }

  res.json(formatAppt(appt));
});

// ── Delete appointment ────────────────────────────────────────────────────────
router.delete("/appointments/:id", requireAuth, async (req, res) => {
  const paramsParsed = DeleteAppointmentParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid appointment ID" });
    return;
  }
  await db.delete(appointmentsTable).where(eq(appointmentsTable.id, paramsParsed.data.id));
  res.status(204).send();
});

export default router;
