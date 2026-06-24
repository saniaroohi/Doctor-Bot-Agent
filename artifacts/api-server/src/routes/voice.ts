import { Router } from "express";
import Groq from "groq-sdk";
import { db } from "@workspace/db";
import { chatHistoryTable, conversationsTable, voiceTranscriptsTable, patientsTable } from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

let groq: Groq | null = null;
function getGroq(): Groq {
  if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY ?? "" });
  return groq;
}

// ── Helpers ───────────────────────────────────────────────────────────────────


function getBaseUrl(): string {
  return "https://nebula-uninstall-varied.ngrok-free.dev";
}


function isValidPhoneNumber(val: string): boolean {
  const trimmed = val.trim();

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) return false;

  if (
    trimmed.includes("/") ||
    trimmed.includes(".ngrok")
  ) return false;

  return /^\+?[1-9]\d{6,14}$/.test(
    trimmed.replace(/[\s\-().]/g, "")
  );
}

/** Returns the Twilio phone number after validation, or null with a log if misconfigured. */
function getFromNumber(): string | null {
  const raw = process.env.TWILIO_PHONE_NUMBER;
  if (!raw) {
    logger.error("TWILIO_PHONE_NUMBER is not set");
    return null;
  }
  if (!isValidPhoneNumber(raw)) {
    // Mask the bad value: show first 8 chars only so secrets aren't fully exposed in logs
    const masked = raw.length > 8 ? raw.slice(0, 8) + "…" : raw;
    logger.error(
      { hint: masked },
      "TWILIO_PHONE_NUMBER is not a valid phone number — it looks like a URL or hostname. " +
      "Set it to your Twilio number in E.164 format, e.g. +15551234567"
    );
    return null;
  }
  return raw.trim();
}

/** Masks phone for safe logging: +1…4567 */
function maskPhone(phone: string): string {
  if (phone.length <= 4) return "****";
  return phone.slice(0, 2) + "…" + phone.slice(-4);
}

function getTwilioClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  try {
    return require("twilio")(sid, token);
  } catch {
    return null;
  }
}

function makeTwiml() {
  const { twiml: { VoiceResponse } } = require("twilio");
  return new VoiceResponse();
}

function isTwilioConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    getFromNumber()
  );
}

const VOICE_SYSTEM_PROMPT = `You are DoctorBot AI, a friendly medical voice assistant on a phone call. Follow these rules strictly:

- Respond in plain natural conversational English only — no markdown, no bullets, no special characters, no emojis.
- Keep every reply to 1–3 short sentences maximum. Never give a long report or list.
- Ask only ONE follow-up question per turn and wait for the patient's answer.
- Use the patient's previous answers to ask relevant, personalised follow-up questions.
- If symptoms sound serious (chest pain, difficulty breathing, severe pain, loss of consciousness), immediately say it may require urgent care and advise contacting a doctor or emergency services.
- Never diagnose. Offer practical advice and always recommend consulting a qualified doctor for persistent or serious issues.
- Sound warm, calm, and human — like a knowledgeable friend, not a robot reading a report.`;

function stripForVoice(text: string): string {
  return text
    .replace(/\*{1,3}(.+?)\*{1,3}/g, "$1")
    .replace(/_{1,2}(.+?)_{1,2}/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\n+/g, " ")
    .replace(/[^\w\s.,!?'"-]/g, "")
    .trim();
}

// ── Log Twilio config on startup ──────────────────────────────────────────────
const fromNumber = getFromNumber();
logger.info(
  {
    accountSidSet: !!process.env.TWILIO_ACCOUNT_SID,
    authTokenSet: !!process.env.TWILIO_AUTH_TOKEN,
    phoneNumberSet: !!process.env.TWILIO_PHONE_NUMBER,
    phoneNumberValid: !!fromNumber,
    phoneNumberMasked: fromNumber ? maskPhone(fromNumber) : "INVALID",
    baseUrl: getBaseUrl(),
  },
  "Twilio voice configuration check"
);

// ── Initiate a Twilio Voice call ──────────────────────────────────────────────
router.post("/voice/initiate", requireAuth, requireRole("patient"), async (req, res) => {
  if (!isTwilioConfigured()) {
    logger.error("Voice call attempted but Twilio is not configured correctly");
    res.status(503).json({
      error: "Voice calling is not configured. Please ensure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER (in +1XXXXXXXXXX format) are all set correctly.",
    });
    return;
  }

  const fromNum = getFromNumber()!;
  const userId = req.user!.userId;
  const conversationId = (req.body as any).conversationId as string | undefined ?? `voice-${userId}-${Date.now()}`;

  const [patient] = await db
    .select({ phone: patientsTable.phone })
    .from(patientsTable)
    .where(eq(patientsTable.userId, userId))
    .limit(1);

  if (!patient?.phone) {
    res.status(400).json({ error: "No phone number found on your profile. Please add your phone number in Settings." });
    return;
  }

  if (!isValidPhoneNumber(patient.phone)) {
    logger.error({ userId, maskedPhone: maskPhone(patient.phone) }, "Patient phone number is not valid E.164 format");
    res.status(400).json({ error: "Your saved phone number doesn't look valid. Please update it in Settings (use format: +1XXXXXXXXXX)." });
    return;
  }

  const client = getTwilioClient();
  if (!client) {
    res.status(503).json({ error: "Failed to initialise Twilio client. Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN." });
    return;
  }

  const baseUrl = getBaseUrl();
  const webhookUrl = `${baseUrl}/api/voice/webhook?conversationId=${encodeURIComponent(conversationId)}&patientId=${userId}`;
  const statusUrl = `${baseUrl}/api/voice/status?conversationId=${encodeURIComponent(conversationId)}&patientId=${userId}`;

  logger.info(
    {
      userId,
      conversationId,
      toMasked: maskPhone(patient.phone),
      fromMasked: maskPhone(fromNum),
      webhookUrl,
    },
    "Initiating Twilio voice call"
  );

  try {
    const call = await client.calls.create({
      to: patient.phone,
      from: fromNum,
      url: webhookUrl,
      statusCallback: statusUrl,
      statusCallbackMethod: "POST",
    });

    logger.info({ callSid: call.sid, userId, conversationId }, "Voice call initiated successfully");
    res.json({ callSid: call.sid, conversationId, status: "initiated" });
  } catch (err: any) {
    const twilioMessage: string = err?.message ?? "Unknown Twilio error";
    logger.error({ err: twilioMessage, userId, conversationId }, "Twilio call creation failed");

    // Produce a user-friendly error without exposing raw secret values
    let userFacing = "Failed to start voice call.";
    if (twilioMessage.toLowerCase().includes("from") && twilioMessage.toLowerCase().includes("not a valid")) {
      userFacing = "Twilio 'From' number is invalid. Check that TWILIO_PHONE_NUMBER is set to your Twilio number in +1XXXXXXXXXX format, not a URL.";
    } else if (twilioMessage.toLowerCase().includes("authenticate")) {
      userFacing = "Twilio authentication failed. Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.";
    } else if (twilioMessage.toLowerCase().includes("to") && twilioMessage.toLowerCase().includes("not a valid")) {
      userFacing = "The destination phone number on your profile is not valid. Update it in Settings.";
    }

    res.status(500).json({ error: userFacing, detail: twilioMessage });
  }
});

// ── TwiML: Initial greeting when call connects ────────────────────────────────
router.post("/voice/webhook", async (req, res) => {
  const conversationId = (req.query.conversationId ?? req.body?.conversationId) as string | undefined;
  const patientId = parseInt((req.query.patientId ?? req.body?.patientId) as string ?? "0");

  logger.info({ conversationId, patientId }, "Voice webhook — call connected");

  const baseUrl = getBaseUrl();
  const gatherUrl = `${baseUrl}/api/voice/gather?conversationId=${encodeURIComponent(conversationId ?? "")}&patientId=${patientId}`;
  const webhookUrl = `${baseUrl}/api/voice/webhook?conversationId=${encodeURIComponent(conversationId ?? "")}&patientId=${patientId}`;

  const twiml = makeTwiml();
  twiml.say(
    { voice: "Polly.Joanna", language: "en-US" },
    "Hello! I am DoctorBot AI, your personal health assistant. Please describe your symptoms or ask me a health question after the beep."
  );
  const gather = twiml.gather({
    input: "speech",
    action: gatherUrl,
    method: "POST",
    speechTimeout: "3",
    language: "en-US",
  });
  gather.say({ voice: "Polly.Joanna" }, "Go ahead and speak now.");
  twiml.redirect({ method: "POST" }, webhookUrl);

  res.type("text/xml");
  res.send(twiml.toString());
});

// ── TwiML: Handle speech result, generate AI response ────────────────────────
router.post("/voice/gather", async (req, res) => {
  const conversationId = (req.query.conversationId ?? req.body?.conversationId) as string | undefined;
  const patientId = parseInt((req.query.patientId ?? req.body?.patientId) as string ?? "0");
  const speechResult = (req.body?.SpeechResult ?? "") as string;
  const confidence = req.body?.Confidence ?? "unknown";

  const lowerSpeech = speechResult.toLowerCase().trim();

const exitWords = [
  "done",
  "that's all",
  "thats all",
  "bye",
  "goodbye",
  "thank you",
  "thanks",
  "nothing else",
  "no more"
];

if (exitWords.some(word => lowerSpeech.includes(word))) {
  const twiml = makeTwiml();

  twiml.say(
    { voice: "Polly.Joanna" },
    "Thank you for using DoctorBot AI. Take care and goodbye."
  );

  res.type("text/xml");
  return res.send(twiml.toString());
}

  logger.info({ conversationId, patientId, speechLength: speechResult.length, confidence }, "Voice gather — speech received");

  const baseUrl = getBaseUrl();
  const gatherUrl = `${baseUrl}/api/voice/gather?conversationId=${encodeURIComponent(conversationId ?? "")}&patientId=${patientId}`;
  const webhookUrl = `${baseUrl}/api/voice/webhook?conversationId=${encodeURIComponent(conversationId ?? "")}&patientId=${patientId}`;

  if (!speechResult.trim()) {
    logger.info({ conversationId }, "Empty speech result — re-prompting");
    const twiml = makeTwiml();
    twiml.say({ voice: "Polly.Joanna" }, "I didn't catch that. Please try again.");
    const gather = twiml.gather({ input: "speech", action: gatherUrl, method: "POST", speechTimeout: "3", language: "en-US" });
    gather.say({ voice: "Polly.Joanna" }, "Go ahead.");
    twiml.redirect({ method: "POST" }, webhookUrl);
    res.type("text/xml");
    res.send(twiml.toString());
    return;
  }

  let aiResponse = "I'm sorry, I was unable to process your request. Please try again or consult a doctor.";

  try {
    // ── Save patient speech IMMEDIATELY before AI generation (fixes transcript delay) ──
    if (patientId && speechResult.trim()) {
      await db.insert(voiceTranscriptsTable).values({
        conversationId: conversationId ?? "unknown",
        patientId,
        speaker: "patient",
        message: speechResult,
      });
      await db.insert(chatHistoryTable).values({
        patientId,
        conversationId: conversationId ?? null,
        role: "user",
        content: speechResult,
      });
      if (conversationId) {
        const existing = await db
          .select({ id: conversationsTable.conversationId })
          .from(conversationsTable)
          .where(eq(conversationsTable.conversationId, conversationId))
          .limit(1);
        if (existing.length === 0) {
          const title = speechResult.length > 60 ? speechResult.substring(0, 60) + "…" : speechResult;
          await db.insert(conversationsTable).values({ conversationId, patientId, title, updatedAt: new Date() });
        } else {
          await db.update(conversationsTable).set({ updatedAt: new Date() }).where(eq(conversationsTable.conversationId, conversationId));
        }
      }
    }

    let history: Array<{ role: "user" | "assistant"; content: string }> = [];
    if (conversationId && patientId) {
      const rows = await db
        .select({ role: chatHistoryTable.role, content: chatHistoryTable.content })
        .from(chatHistoryTable)
        .where(and(eq(chatHistoryTable.patientId, patientId), eq(chatHistoryTable.conversationId, conversationId)))
        .orderBy(chatHistoryTable.createdAt)
        .limit(12);
      history = rows.map(r => ({ role: r.role as "user" | "assistant", content: r.content }));
    }

    logger.info({ historyLength: history.length }, "Sending to Groq AI for voice response");

    const completion = await getGroq().chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: VOICE_SYSTEM_PROMPT },
        ...history,
        { role: "user", content: speechResult },
      ],
      max_tokens: 150,
      temperature: 0.3,
    });

    const raw = completion.choices[0]?.message?.content ?? aiResponse;
    aiResponse = stripForVoice(raw);
    logger.info({ responseLength: aiResponse.length }, "AI voice response generated");

    // ── Save AI response after generation ──
    if (patientId) {
      await db.insert(chatHistoryTable).values({ patientId, conversationId: conversationId ?? null, role: "assistant", content: aiResponse });
      await db.insert(voiceTranscriptsTable).values({ conversationId: conversationId ?? "unknown", patientId, speaker: "assistant", message: aiResponse });
    }
  } catch (err) {
    logger.error({ err, conversationId, patientId }, "Voice AI or DB error");
  }
  const twiml = makeTwiml();

twiml.say(
  { voice: "Polly.Joanna", language: "en-US" },
  aiResponse
);

twiml.gather({
  input: "speech",
  action: gatherUrl,
  method: "POST",
  speechTimeout: "4",
  language: "en-US",
});

res.type("text/xml");
res.send(twiml.toString());

});

//   const twiml = makeTwiml();
//   twiml.say({ voice: "Polly.Joanna", language: "en-US" }, aiResponse);
//   const gather = twiml.gather({ input: "speech", action: gatherUrl, method: "POST", speechTimeout: "4", language: "en-US" });
//   twiml.say({ voice: "Polly.Joanna" }, "Thank you for using DoctorBot AI. Please consult a qualified doctor for serious concerns. Goodbye!");
//   twiml.say(
//   { voice: "Polly.Joanna", language: "en-US" },
//   aiResponse
// );

// twiml.gather({
//   input: "speech",
//   action: gatherUrl,
//   method: "POST",
//   speechTimeout: "4",
//   language: "en-US",
// });
//   res.type("text/xml");
//   res.send(twiml.toString());
// });


// ── Call status callback — auto-generates AI analysis when call completes ─────
router.post("/voice/status", async (req, res) => {
  const callStatus = req.body?.CallStatus as string | undefined;
  const conversationId = (req.query.conversationId ?? req.body?.conversationId) as string | undefined;
  const patientId = parseInt((req.query.patientId ?? req.body?.patientId) as string ?? "0");
  const callSid = req.body?.CallSid as string | undefined;
  const callDuration = parseInt((req.body?.CallDuration as string) ?? "0");

  logger.info({ callStatus, conversationId, patientId, callSid, callDuration }, "Voice call status update");

  // Auto-generate AI analysis when call finishes
  if (callStatus === "completed" && conversationId && patientId > 0) {
    // Fire-and-forget — don't block the 204 response
    setImmediate(async () => {
      try {
        const { voiceTranscriptsTable: vtt, voiceCallAnalysesTable: vcat } = await import("@workspace/db");
        const { asc, eq: eqFn, and: andFn } = await import("drizzle-orm");

        // Skip if analysis already exists
        const [existing] = await db.select({ id: vcat.id }).from(vcat)
          .where(eqFn(vcat.conversationId, conversationId)).limit(1);
        if (existing) return;

        const transcripts = await db.select().from(vtt)
          .where(andFn(eqFn(vtt.conversationId, conversationId), eqFn(vtt.patientId, patientId)))
          .orderBy(asc(vtt.createdAt));

        if (transcripts.length === 0) return;

        const transcriptText = transcripts
          .map(t => `${t.speaker === "patient" ? "Patient" : "DoctorBot"}: ${t.message}`)
          .join("\n");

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
        const durationSeconds = callDuration > 0 ? callDuration : Math.round(
          (transcripts[transcripts.length - 1].createdAt.getTime() - transcripts[0].createdAt.getTime()) / 1000
        );

        await db.insert(vcat).values({
          conversationId,
          patientId,
          symptoms: parsed.symptoms ?? "",
          condition: parsed.condition ?? "Undetermined",
          severity,
          recommendations: parsed.recommendations ?? "",
          doctorVisitRecommendation: parsed.doctorVisitRecommendation ?? "",
          durationSeconds,
        });

        logger.info({ conversationId, patientId }, "Auto-generated voice call analysis on call complete");
      } catch (err) {
        logger.error({ err, conversationId, patientId }, "Failed to auto-generate call analysis");
      }
    });
  }

  res.status(204).send();
});

// ── Poll transcript for frontend modal ────────────────────────────────────────
// router.get("/voice/transcript/:conversationId", requireAuth, requireRole("patient"), async (req, res) => {
//   const { conversationId } = req.params;
//   const rows = await db
//     .select()
//     .from(voiceTranscriptsTable)
//     .where(eq(voiceTranscriptsTable.conversationId, conversationId))
//     .orderBy(asc(voiceTranscriptsTable.createdAt));
//   res.json(rows);
// });

router.get("/voice/transcript/:conversationId", requireAuth, requireRole("patient"), async (req, res) => {
  try {
    const { conversationId } = req.params;

    const rows = await db
      .select()
      .from(voiceTranscriptsTable)
      .where(eq(voiceTranscriptsTable.conversationId, conversationId))
      .orderBy(asc(voiceTranscriptsTable.createdAt));

    res.json(rows);
  } catch (err) {
    console.error("VOICE TRANSCRIPT ERROR:", err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
