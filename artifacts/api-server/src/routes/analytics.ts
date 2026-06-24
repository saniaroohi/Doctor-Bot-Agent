import { Router } from "express";
import { db } from "@workspace/db";
import {
  healthLogsTable,
  voiceTranscriptsTable,
  voiceCallAnalysesTable,
  chatHistoryTable,
} from "@workspace/db";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import Groq from "groq-sdk";
import { logger } from "../lib/logger";

const router = Router();

let groq: Groq | null = null;
function getGroq(): Groq {
  if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY ?? "" });
  return groq;
}

// GET /analytics/symptoms — pie chart: most reported symptoms (from health logs notes + chat history)
router.get("/analytics/symptoms", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;

  const logs = await db
    .select({ notes: healthLogsTable.notes, heartRate: healthLogsTable.heartRate, sleepHours: healthLogsTable.sleepHours })
    .from(healthLogsTable)
    .where(eq(healthLogsTable.patientId, userId))
    .orderBy(desc(healthLogsTable.loggedAt))
    .limit(50);

  const chatMsgs = await db
    .select({ content: chatHistoryTable.content })
    .from(chatHistoryTable)
    .where(and(eq(chatHistoryTable.patientId, userId), eq(chatHistoryTable.role, "user")))
    .orderBy(desc(chatHistoryTable.createdAt))
    .limit(50);

  const voiceTranscripts = await db
    .select({ message: voiceTranscriptsTable.message })
    .from(voiceTranscriptsTable)
    .where(and(eq(voiceTranscriptsTable.patientId, userId), eq(voiceTranscriptsTable.speaker, "patient")))
    .limit(50);

  // Build symptom keyword frequency map
  const symptomKeywords = [
    "headache", "fever", "cough", "fatigue", "nausea", "pain", "dizziness",
    "shortness of breath", "chest pain", "stomach", "back pain", "sore throat",
    "anxiety", "sleep", "vomiting", "diarrhea", "rash", "swelling", "cold",
  ];

  const counts: Record<string, number> = {};
  for (const kw of symptomKeywords) counts[kw] = 0;

  const allText = [
    ...logs.map(l => (l.notes ?? "").toLowerCase()),
    ...chatMsgs.map(m => m.content.toLowerCase()),
    ...voiceTranscripts.map(v => v.message.toLowerCase()),
  ];

  for (const text of allText) {
    for (const kw of symptomKeywords) {
      if (text.includes(kw)) counts[kw]++;
    }
  }

  // Add vitals-based signals
  for (const log of logs) {
    if (log.heartRate && log.heartRate > 100) counts["fever"]++;
    if (log.sleepHours && log.sleepHours < 5) counts["fatigue"]++;
  }

  // Filter to non-zero and sort by frequency
  const data = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }));

  // If no data, return sensible defaults so chart renders
  if (data.length === 0) {
    return res.json([{ name: "No symptoms logged yet", value: 1 }]);
  }

  res.json(data);
});

// GET /analytics/consultations — line chart: voice consultations per actual date
router.get("/analytics/consultations", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;

  // Get all distinct voice conversation start times (first transcript per conversation)
  const allTranscripts = await db
    .select({ conversationId: voiceTranscriptsTable.conversationId, createdAt: voiceTranscriptsTable.createdAt })
    .from(voiceTranscriptsTable)
    .where(and(eq(voiceTranscriptsTable.patientId, userId), eq(voiceTranscriptsTable.speaker, "patient")))
    .orderBy(asc(voiceTranscriptsTable.createdAt));

  // Deduplicate: one entry per conversationId (first occurrence = call start date)
  const seenConvIds = new Set<string>();
  const callDates: Date[] = [];
  for (const row of allTranscripts) {
    if (!seenConvIds.has(row.conversationId)) {
      seenConvIds.add(row.conversationId);
      callDates.push(row.createdAt);
    }
  }

  // If no calls yet, return empty — don't fabricate data
  if (callDates.length === 0) {
    return res.json([]);
  }

  // Build a day-keyed count map  (YYYY-MM-DD → count)
  const dayCount: Record<string, number> = {};
  for (const d of callDates) {
    const key = d.toISOString().slice(0, 10); // "2026-06-08"
    dayCount[key] = (dayCount[key] ?? 0) + 1;
  }

  // Determine date range: earliest call date → today
  const earliest = new Date(callDates[0]);
  earliest.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Fill every calendar day in range (including days with 0 calls)
  const result: { date: string; consultations: number }[] = [];
  const cursor = new Date(earliest);
  while (cursor <= today) {
    const key = cursor.toISOString().slice(0, 10);
    const label = cursor.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); // "08 Jun 2026"
    result.push({ date: label, consultations: dayCount[key] ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  res.json(result);
});

// GET /analytics/call-history — table: voice call history with duration
router.get("/analytics/call-history", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;

  const analyses = await db
    .select()
    .from(voiceCallAnalysesTable)
    .where(eq(voiceCallAnalysesTable.patientId, userId))
    .orderBy(desc(voiceCallAnalysesTable.createdAt));

  // Also get calls that have transcripts but no analysis yet
  const transcriptConvIds = await db
    .selectDistinct({ conversationId: voiceTranscriptsTable.conversationId })
    .from(voiceTranscriptsTable)
    .where(eq(voiceTranscriptsTable.patientId, userId));

  const analysedIds = new Set(analyses.map(a => a.conversationId));
  const unanalysedIds = transcriptConvIds
    .map(r => r.conversationId)
    .filter(id => !analysedIds.has(id));

  const unanalysedCalls = await Promise.all(
    unanalysedIds.map(async (convId) => {
      const transcripts = await db
        .select()
        .from(voiceTranscriptsTable)
        .where(eq(voiceTranscriptsTable.conversationId, convId))
        .orderBy(asc(voiceTranscriptsTable.createdAt));

      if (transcripts.length === 0) return null;
      const startTime = transcripts[0].createdAt;
      const endTime = transcripts[transcripts.length - 1].createdAt;
      const durationSeconds = Math.round((endTime.getTime() - startTime.getTime()) / 1000);

      return {
        id: 0,
        conversationId: convId,
        patientId: userId,
        symptoms: "Analysis pending",
        condition: "Pending",
        severity: "mild" as const,
        recommendations: "",
        doctorVisitRecommendation: "",
        durationSeconds,
        createdAt: startTime,
      };
    })
  );

  const allCalls = [
    ...analyses,
    ...unanalysedCalls.filter(Boolean),
  ].sort((a, b) => {
    if (!a || !b) return 0;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  res.json(allCalls.map(c => ({
    ...c,
    createdAt: c!.createdAt.toISOString(),
  })));
});

// GET /analytics/call-transcript/:conversationId — fetch transcript for modal
router.get("/analytics/call-transcript/:conversationId", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const { conversationId } = req.params;

  const rows = await db
    .select()
    .from(voiceTranscriptsTable)
    .where(
      and(
        eq(voiceTranscriptsTable.conversationId, conversationId),
        eq(voiceTranscriptsTable.patientId, userId)
      )
    )
    .orderBy(asc(voiceTranscriptsTable.createdAt));

  res.json(rows.map(r => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  })));
});

// POST /analytics/generate-call-analysis — AI analysis of a voice call
router.post("/analytics/generate-call-analysis", requireAuth, requireRole("patient"), async (req, res) => {
  const userId = req.user!.userId;
  const { conversationId } = req.body as { conversationId: string };

  if (!conversationId) {
    res.status(400).json({ error: "conversationId required" });
    return;
  }

  // Check if analysis already exists
  const [existing] = await db
    .select()
    .from(voiceCallAnalysesTable)
    .where(eq(voiceCallAnalysesTable.conversationId, conversationId))
    .limit(1);

  if (existing) {
    res.json(existing);
    return;
  }

  const transcripts = await db
    .select()
    .from(voiceTranscriptsTable)
    .where(
      and(
        eq(voiceTranscriptsTable.conversationId, conversationId),
        eq(voiceTranscriptsTable.patientId, userId)
      )
    )
    .orderBy(asc(voiceTranscriptsTable.createdAt));

  if (transcripts.length === 0) {
    res.status(404).json({ error: "No transcript found" });
    return;
  }

  const transcriptText = transcripts
    .map(t => `${t.speaker === "patient" ? "Patient" : "DoctorBot"}: ${t.message}`)
    .join("\n");

  const durationSeconds = Math.round(
    (transcripts[transcripts.length - 1].createdAt.getTime() - transcripts[0].createdAt.getTime()) / 1000
  );

  try {
    const completion = await getGroq().chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `You are a medical analysis AI. Analyze the following voice call transcript between a patient and a medical AI assistant. 
Return a JSON object with exactly these fields:
- symptoms: string (comma-separated list of symptoms mentioned)
- condition: string (likely condition or "Undetermined" if unclear)
- severity: "mild" | "moderate" | "severe"
- recommendations: string (brief practical advice, 1-2 sentences)
- doctorVisitRecommendation: string (e.g. "Recommended within 48 hours" or "Not urgent - monitor symptoms")

Return ONLY valid JSON, no markdown, no explanation.`,
        },
        { role: "user", content: `Transcript:\n${transcriptText}` },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });

    const rawJson = completion.choices[0]?.message?.content ?? "{}";
    let parsed: any;
    try {
      parsed = JSON.parse(rawJson.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim());
    } catch {
      parsed = {
        symptoms: "Unable to parse",
        condition: "Undetermined",
        severity: "mild",
        recommendations: "Please consult a doctor.",
        doctorVisitRecommendation: "Recommended",
      };
    }

    const severity = ["mild", "moderate", "severe"].includes(parsed.severity) ? parsed.severity : "mild";

    const [inserted] = await db
      .insert(voiceCallAnalysesTable)
      .values({
        conversationId,
        patientId: userId,
        symptoms: parsed.symptoms ?? "",
        condition: parsed.condition ?? "Undetermined",
        severity,
        recommendations: parsed.recommendations ?? "",
        doctorVisitRecommendation: parsed.doctorVisitRecommendation ?? "",
        durationSeconds,
      })
      .returning();

    res.json(inserted);
  } catch (err) {
    logger.error({ err, conversationId }, "Failed to generate call analysis");
    res.status(500).json({ error: "Analysis generation failed" });
  }
});

export default router;
