import { Router } from "express";
import { db } from "@workspace/db";
import { healthLogsTable, appointmentsTable, chatHistoryTable, usersTable } from "@workspace/db";
import { eq, desc, and, gte, count } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/patient-summary", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;

  const [latestLog] = await db
    .select()
    .from(healthLogsTable)
    .where(eq(healthLogsTable.patientId, userId))
    .orderBy(desc(healthLogsTable.loggedAt))
    .limit(1);

  const upcoming = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.patientId, userId),
        gte(appointmentsTable.scheduledAt, new Date()),
      )
    );

  const [chatCountResult] = await db
    .select({ cnt: count() })
    .from(chatHistoryTable)
    .where(eq(chatHistoryTable.patientId, userId));

  const totalChats = Number(chatCountResult?.cnt ?? 0);

  let healthStatus: "excellent" | "good" | "fair" | "poor" = "good";
  if (latestLog?.wellnessScore != null) {
    if (latestLog.wellnessScore >= 85) healthStatus = "excellent";
    else if (latestLog.wellnessScore >= 65) healthStatus = "good";
    else if (latestLog.wellnessScore >= 40) healthStatus = "fair";
    else healthStatus = "poor";
  }

  const bp = latestLog?.bloodPressureSystolic != null && latestLog?.bloodPressureDiastolic != null
    ? `${latestLog.bloodPressureSystolic}/${latestLog.bloodPressureDiastolic}`
    : null;

  res.json({
    latestHeartRate: latestLog?.heartRate ?? null,
    latestBloodPressure: bp,
    latestSleepHours: latestLog?.sleepHours ?? null,
    wellnessScore: latestLog?.wellnessScore ?? null,
    upcomingAppointments: upcoming.length,
    totalChatSessions: Math.floor(totalChats / 2),
    healthStatus,
  });
});

router.get("/dashboard/doctor-summary", requireAuth, requireRole("doctor"), async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const [totalPatientsResult] = await db
    .select({ cnt: count() })
    .from(usersTable)
    .where(eq(usersTable.role, "patient"));

  const allAppts = await db.select().from(appointmentsTable);
  const todayAppts = allAppts.filter(a => a.scheduledAt >= today && a.scheduledAt < tomorrow);
  const pending = allAppts.filter(a => a.status === "pending");
  const completed = allAppts.filter(a => a.status === "completed");

  res.json({
    totalPatients: Number(totalPatientsResult?.cnt ?? 0),
    todayAppointments: todayAppts.length,
    pendingAppointments: pending.length,
    completedAppointments: completed.length,
  });
});

export default router;
