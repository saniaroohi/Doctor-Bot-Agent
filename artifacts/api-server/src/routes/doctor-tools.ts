import { Router } from "express";
import Groq from "groq-sdk";
import { db } from "@workspace/db";
import { usersTable, healthLogsTable, messagesTable, patientsTable, doctorsTable } from "@workspace/db";
import { eq, desc, and, ne } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { sendMessageNotificationSms } from "../services/sms";

const router = Router();
let groq: Groq | null = null;
function getGroq(): Groq {
  if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY ?? "" });
  return groq;
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_{2}(.+?)_{2}/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*]{3,}\s*$/gm, "")
    .replace(/^[-*+]\s+/gm, "• ")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ─── AI Prescription Generator ──────────────────────────────────────────────
router.post("/doctor/ai-prescription", requireAuth, requireRole("doctor"), async (req, res) => {
  const { symptoms, diagnosis, patientName, patientAge } = req.body as {
    symptoms?: string; diagnosis?: string; patientName?: string | null; patientAge?: number | null;
  };
  if (!symptoms?.trim() || !diagnosis?.trim()) {
    res.status(400).json({ error: "symptoms and diagnosis are required" });
    return;
  }

  const patientInfo = [
    patientName ? `Patient: ${patientName}` : null,
    patientAge ? `Age: ${patientAge}` : null,
  ].filter(Boolean).join(", ");

  const prompt = `You are a senior medical doctor. Generate a structured prescription draft for the following case.

${patientInfo ? `Patient Info: ${patientInfo}` : ""}
Reported Symptoms: ${symptoms}
Diagnosis: ${diagnosis}

Generate the prescription in this exact format (no markdown stars or hashes):

Patient Name: [name or N/A]
Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
Diagnosis: [diagnosis]

MEDICINES PRESCRIBED:
1. [Medicine Name] [Dosage] - [Frequency] for [Duration]
   Instructions: [e.g. Take after meals]
2. [Medicine Name] [Dosage] - [Frequency] for [Duration]
   Instructions: [instructions]
3. [Medicine Name] [Dosage] - [Frequency] for [Duration]
   Instructions: [instructions]

PRECAUTIONS:
• [precaution 1]
• [precaution 2]
• [precaution 3]

LIFESTYLE ADVICE:
• [advice 1]
• [advice 2]

FOLLOW-UP: [follow-up recommendation]

Note: This is an AI-generated draft. The prescribing doctor must review and approve before use.`;

  try {
    const completion = await getGroq().chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 600,
      temperature: 0.2,
    });
    const raw = completion.choices[0]?.message?.content ?? "Unable to generate prescription.";
    res.json({ prescription: stripMarkdown(raw) });
  } catch (err) {
    logger.error({ err }, "Groq prescription error");
    res.status(500).json({ error: "AI service temporarily unavailable" });
  }
});

// ─── Voice Notes Generator ───────────────────────────────────────────────────
router.post("/doctor/voice-notes", requireAuth, requireRole("doctor"), async (req, res) => {
  const { transcript, patientName } = req.body as { transcript?: string; patientName?: string | null };
  if (!transcript?.trim()) {
    res.status(400).json({ error: "transcript is required" });
    return;
  }

  const prompt = `You are a medical scribe. Based on the following doctor-patient consultation transcript, generate structured clinical consultation notes.

${patientName ? `Patient: ${patientName}` : ""}
Transcript:
"${transcript}"

Generate notes in this format (no markdown stars or hashes):

Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
${patientName ? `Patient: ${patientName}` : ""}

Chief Complaint: [main complaint]

History of Present Illness: [brief summary]

Key Findings: [findings from the consultation]

Assessment: [doctor's assessment]

Plan: [treatment plan, medications, follow-up]

Notes: This is an AI-generated transcript summary. Please review for accuracy.`;

  try {
    const completion = await getGroq().chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
      temperature: 0.2,
    });
    const raw = completion.choices[0]?.message?.content ?? "Unable to generate notes.";
    res.json({ notes: stripMarkdown(raw) });
  } catch (err) {
    logger.error({ err }, "Groq voice notes error");
    res.status(500).json({ error: "AI service temporarily unavailable" });
  }
});

// ─── Emergency Alerts ────────────────────────────────────────────────────────
router.get("/doctor/alerts", requireAuth, requireRole("doctor"), async (req, res) => {
  const patients = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.role, "patient"));

  const alerts: Array<{
    patientId: number;
    patientName: string;
    alertType: string;
    value: number;
    threshold: string;
    severity: string;
    loggedAt: string;
  }> = [];

  for (const patient of patients) {
    const [latest] = await db
      .select()
      .from(healthLogsTable)
      .where(eq(healthLogsTable.patientId, patient.id))
      .orderBy(desc(healthLogsTable.loggedAt))
      .limit(1);

    if (!latest) continue;

    const checks = [
      { type: "High Heart Rate", value: latest.heartRate, threshold: "> 100 bpm", severity: "warning", check: (v: number) => v > 100 },
      { type: "Low Heart Rate", value: latest.heartRate, threshold: "< 50 bpm", severity: "critical", check: (v: number) => v < 50 },
      { type: "High Blood Pressure", value: latest.bloodPressureSystolic, threshold: "> 140 mmHg systolic", severity: "critical", check: (v: number) => v > 140 },
      { type: "High Blood Sugar", value: latest.sugarLevel, threshold: "> 200 mg/dL", severity: "critical", check: (v: number) => v > 200 },
      { type: "Low Blood Sugar", value: latest.sugarLevel, threshold: "< 70 mg/dL", severity: "critical", check: (v: number) => v < 70 },
      { type: "Low Sleep", value: latest.sleepHours, threshold: "< 4 hours", severity: "warning", check: (v: number) => v < 4 },
    ];

    for (const c of checks) {
      if (c.value != null && c.check(c.value as number)) {
        alerts.push({
          patientId: patient.id,
          patientName: patient.name,
          alertType: c.type,
          value: c.value as number,
          threshold: c.threshold,
          severity: c.severity,
          loggedAt: latest.loggedAt.toISOString(),
        });
      }
    }
  }

  alerts.sort((a, b) => (a.severity === "critical" ? -1 : 1));
  res.json(alerts);
});

// ─── Unread Message Count ─────────────────────────────────────────────────────
router.get("/messages/unread-count", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const role = req.user!.role;

  const rows = await db
    .select()
    .from(messagesTable)
    .where(
      and(
        role === "patient"
          ? eq(messagesTable.patientId, userId)
          : eq(messagesTable.doctorId, userId),
        eq(messagesTable.isRead, false),
        ne(messagesTable.senderRole, role)
      )
    );

  res.json({ count: rows.length });
});

// ─── Doctor-Patient Messaging ─────────────────────────────────────────────────
router.get("/doctor/messages/:patientId", requireAuth, async (req, res) => {
  const patientId = parseInt(req.params.patientId as string);
  const userId = req.user!.userId;
  const role = req.user!.role;

  const resolvedPatientId = role === "patient" ? userId : patientId;
  const resolvedDoctorId = role === "doctor" ? userId : patientId;

  // Mark messages sent by the other party as read
  await db
    .update(messagesTable)
    .set({ isRead: true })
    .where(
      and(
        eq(messagesTable.doctorId, resolvedDoctorId),
        eq(messagesTable.patientId, resolvedPatientId),
        ne(messagesTable.senderRole, role),
        eq(messagesTable.isRead, false)
      )
    );

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.doctorId, resolvedDoctorId),
        eq(messagesTable.patientId, resolvedPatientId)
      )
    )
    .orderBy(messagesTable.createdAt);

  res.json(msgs.map(m => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

router.post("/doctor/messages", requireAuth, async (req, res) => {
  const { patientId, content } = req.body as { patientId?: number; content?: string };
  if (!patientId || !content?.trim()) {
    res.status(400).json({ error: "patientId and content are required" });
    return;
  }
  const userId = req.user!.userId;
  const role = req.user!.role;

  const doctorId = role === "doctor" ? userId : patientId;
  const resolvedPatientId = role === "patient" ? userId : patientId;
  const senderRole = role as "doctor" | "patient";

  const [msg] = await db.insert(messagesTable).values({
    doctorId,
    patientId: resolvedPatientId,
    senderRole,
    content,
    isRead: false,
  }).returning();

  // SMS notification to the recipient
  try {
    const senderName = req.user!.name;
    if (senderRole === "doctor") {
      // Notify patient
      const [pat] = await db.select({ phone: patientsTable.phone }).from(patientsTable).where(eq(patientsTable.userId, resolvedPatientId)).limit(1);
      if (pat?.phone) await sendMessageNotificationSms(pat.phone, `Dr. ${senderName}`);
    } else {
      // Notify doctor
      const [doc] = await db.select({ phone: doctorsTable.phone }).from(doctorsTable).where(eq(doctorsTable.userId, doctorId)).limit(1);
      if (doc?.phone) await sendMessageNotificationSms(doc.phone, senderName);
    }
  } catch (err) {
    logger.error({ err }, "Failed to send message notification SMS");
  }

  res.status(201).json({ ...msg, createdAt: msg.createdAt.toISOString() });
});

export default router;
