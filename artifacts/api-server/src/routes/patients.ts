import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, patientsTable, healthLogsTable, appointmentsTable, chatHistoryTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { UpdatePatientProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/patients/profile", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.userId, userId)).limit(1);
  if (!user) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    dateOfBirth: patient?.dateOfBirth ?? null,
    bloodGroup: patient?.bloodGroup ?? null,
    phone: patient?.phone ?? null,
    allergies: patient?.allergies ?? null,
    medicalHistory: patient?.medicalHistory ?? null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/patients/profile", requireAuth, requireRole("patient"), async (req, res) => {
  const parsed = UpdatePatientProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user!.userId;
  const { name, dateOfBirth, bloodGroup, phone, allergies, medicalHistory } = parsed.data;
  if (name) {
    await db.update(usersTable).set({ name }).where(eq(usersTable.id, userId));
  }
  await db.update(patientsTable).set({
    ...(dateOfBirth !== undefined ? { dateOfBirth } : {}),
    ...(bloodGroup !== undefined ? { bloodGroup } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(allergies !== undefined ? { allergies } : {}),
    ...(medicalHistory !== undefined ? { medicalHistory } : {}),
  }).where(eq(patientsTable.userId, userId));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.userId, userId)).limit(1);
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    dateOfBirth: patient?.dateOfBirth ?? null,
    bloodGroup: patient?.bloodGroup ?? null,
    phone: patient?.phone ?? null,
    allergies: patient?.allergies ?? null,
    medicalHistory: patient?.medicalHistory ?? null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/reports/download", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.userId, userId)).limit(1);
  const logs = await db.select().from(healthLogsTable).where(eq(healthLogsTable.patientId, userId)).orderBy(desc(healthLogsTable.loggedAt));
  const appointments = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, userId)).orderBy(desc(appointmentsTable.scheduledAt));
  const chat = await db.select().from(chatHistoryTable).where(eq(chatHistoryTable.patientId, userId)).orderBy(chatHistoryTable.createdAt);
  res.json({
    patient: {
      id: user.id,
      name: user.name,
      email: user.email,
      dateOfBirth: patient?.dateOfBirth ?? null,
      bloodGroup: patient?.bloodGroup ?? null,
      phone: patient?.phone ?? null,
      allergies: patient?.allergies ?? null,
      medicalHistory: patient?.medicalHistory ?? null,
      createdAt: user.createdAt.toISOString(),
    },
    healthLogs: logs.map(l => ({ ...l, loggedAt: l.loggedAt.toISOString() })),
    appointments: appointments.map(a => ({ ...a, scheduledAt: a.scheduledAt.toISOString(), createdAt: a.createdAt.toISOString() })),
    chatHistory: chat.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })),
    generatedAt: new Date().toISOString(),
  });
});

// Doctor-only: fetch a specific patient's report data
router.get("/doctor/reports/:patientId", requireAuth, requireRole("doctor"), async (req, res) => {
  const patientId = parseInt(req.params.patientId, 10);
  if (isNaN(patientId) || patientId <= 0) {
    res.status(400).json({ error: "Invalid patient ID" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, patientId)).limit(1);
  if (!user || user.role !== "patient") {
    res.status(404).json({ error: "Patient not found" });
    return;
  }
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.userId, patientId)).limit(1);
  const logs = await db.select().from(healthLogsTable).where(eq(healthLogsTable.patientId, patientId)).orderBy(desc(healthLogsTable.loggedAt));
  const appointments = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, patientId)).orderBy(desc(appointmentsTable.scheduledAt));
  const chat = await db.select().from(chatHistoryTable).where(eq(chatHistoryTable.patientId, patientId)).orderBy(chatHistoryTable.createdAt);
  res.json({
    patient: {
      id: user.id,
      name: user.name,
      email: user.email,
      dateOfBirth: patient?.dateOfBirth ?? null,
      bloodGroup: patient?.bloodGroup ?? null,
      phone: patient?.phone ?? null,
      allergies: patient?.allergies ?? null,
      medicalHistory: patient?.medicalHistory ?? null,
      createdAt: user.createdAt.toISOString(),
    },
    healthLogs: logs.map(l => ({ ...l, loggedAt: l.loggedAt.toISOString() })),
    appointments: appointments.map(a => ({ ...a, scheduledAt: a.scheduledAt.toISOString(), createdAt: a.createdAt.toISOString() })),
    chatHistory: chat.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })),
    generatedAt: new Date().toISOString(),
  });
});

export default router;
