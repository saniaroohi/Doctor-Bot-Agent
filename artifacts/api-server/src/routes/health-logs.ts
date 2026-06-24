import { Router } from "express";
import { db } from "@workspace/db";
import { healthLogsTable, patientsTable, appointmentsTable, doctorsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { CreateHealthLogBody } from "@workspace/api-zod";
import { sendHealthAlertSms, sendDoctorEmergencyWhatsApp } from "../services/sms";
import { logger } from "../lib/logger";

const router = Router();

function calcWellnessScore(data: {
  heartRate?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  sugarLevel?: number | null;
  waterIntake?: number | null;
  sleepHours?: number | null;
}): number {
  let score = 100;
  if (data.heartRate != null) {
    if (data.heartRate < 60 || data.heartRate > 100) score -= 15;
  }
  if (data.bloodPressureSystolic != null) {
    if (data.bloodPressureSystolic > 140 || data.bloodPressureSystolic < 90) score -= 15;
  }
  if (data.bloodPressureDiastolic != null) {
    if (data.bloodPressureDiastolic > 90) score -= 10;
  }
  if (data.sugarLevel != null) {
    if (data.sugarLevel > 140 || data.sugarLevel < 70) score -= 15;
  }
  if (data.waterIntake != null) {
    if (data.waterIntake < 1.5) score -= 10;
  }
  if (data.sleepHours != null) {
    if (data.sleepHours < 6 || data.sleepHours > 9) score -= 15;
  }
  return Math.max(0, score);
}

function getCriticalAlerts(data: {
  heartRate?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  sugarLevel?: number | null;
}): string[] {
  const alerts: string[] = [];
  if (data.heartRate != null && (data.heartRate > 120 || data.heartRate < 50)) {
    alerts.push(`Heart rate is ${data.heartRate} bpm (abnormal)`);
  }
  if (data.bloodPressureSystolic != null && data.bloodPressureSystolic > 160) {
    alerts.push(`Blood pressure critically high: ${data.bloodPressureSystolic}/${data.bloodPressureDiastolic ?? "?"} mmHg`);
  }
  if (data.sugarLevel != null && (data.sugarLevel > 200 || data.sugarLevel < 60)) {
    alerts.push(`Blood sugar critical: ${data.sugarLevel} mg/dL`);
  }
  return alerts;
}

function formatLog(l: typeof healthLogsTable.$inferSelect) {
  return { ...l, loggedAt: l.loggedAt.toISOString() };
}

router.get("/health-logs", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const logs = await db
    .select()
    .from(healthLogsTable)
    .where(eq(healthLogsTable.patientId, userId))
    .orderBy(desc(healthLogsTable.loggedAt));
  res.json(logs.map(formatLog));
});

router.get("/health-logs/latest", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const [log] = await db
    .select()
    .from(healthLogsTable)
    .where(eq(healthLogsTable.patientId, userId))
    .orderBy(desc(healthLogsTable.loggedAt))
    .limit(1);
  if (!log) {
    res.status(404).json({ error: "No health logs found" });
    return;
  }
  res.json(formatLog(log));
});

router.post("/health-logs", requireAuth, requireRole("patient"), async (req, res) => {
  const parsed = CreateHealthLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user!.userId;
  const data = parsed.data;
  const wellnessScore = calcWellnessScore(data);
  const [log] = await db.insert(healthLogsTable).values({
    patientId: userId,
    heartRate: data.heartRate ?? null,
    bloodPressureSystolic: data.bloodPressureSystolic ?? null,
    bloodPressureDiastolic: data.bloodPressureDiastolic ?? null,
    sugarLevel: data.sugarLevel ?? null,
    waterIntake: data.waterIntake ?? null,
    sleepHours: data.sleepHours ?? null,
    notes: data.notes ?? null,
    wellnessScore,
  }).returning();

  // Fire-and-forget: send SMS + WhatsApp to doctor for critical readings
  const criticalAlerts = getCriticalAlerts(data);
  if (criticalAlerts.length > 0) {
    (async () => {
      try {
        const patientName = req.user!.name;
        const alertMsg = criticalAlerts.join("; ");

        // Send SMS to patient
        const [patient] = await db.select({ phone: patientsTable.phone }).from(patientsTable).where(eq(patientsTable.userId, userId)).limit(1);
        if (patient?.phone) {
          await sendHealthAlertSms(patient.phone, patientName, alertMsg);
        }

        // Find assigned doctor from most recent appointment
        const [recentAppt] = await db
          .select({ doctorId: appointmentsTable.doctorId })
          .from(appointmentsTable)
          .where(eq(appointmentsTable.patientId, userId))
          .orderBy(desc(appointmentsTable.createdAt))
          .limit(1);

        if (recentAppt?.doctorId) {
          const [doctor] = await db
            .select({ phone: doctorsTable.phone, name: usersTable.name })
            .from(doctorsTable)
            .leftJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
            .where(eq(doctorsTable.userId, recentAppt.doctorId))
            .limit(1);

          if (doctor?.phone) {
            await sendDoctorEmergencyWhatsApp(
              doctor.phone,
              doctor.name ?? "Doctor",
              patientName,
              alertMsg
            );
          }
        }
      } catch (err) {
        logger.error({ err }, "Failed to send health alert notifications");
      }
    })();
  }

  res.status(201).json(formatLog(log));
});

export default router;
