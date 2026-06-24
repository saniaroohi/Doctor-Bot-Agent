import { Router } from "express";
import Groq from "groq-sdk";
import { db } from "@workspace/db";
import { chatHistoryTable, conversationsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { AnalyzeSymptomsBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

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
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LANGUAGE_SCRIPT: Record<string, string> = {
  Hindi:
    "Hindi language using Devanagari script (हिंदी) — NOT Roman/transliterated Hindi",
  Urdu: "Urdu language using Arabic/Nastaliq script (اردو) — NOT Roman/transliterated Urdu",
  Telugu:
    "Telugu language using Telugu script (తెలుగు) — NOT Roman/transliterated Telugu",
  English: "English",
};

function buildSystemPrompt(language: string): string {
  const scriptDesc = LANGUAGE_SCRIPT[language] ?? language;
  return `You are DoctorBot AI, a concise medical assistant. You MUST respond ONLY in ${scriptDesc}.

STRICT RULES — follow exactly:
- Write ONLY in ${scriptDesc}. Every word must be in the native script of ${language}.
- NEVER use Roman letters or transliteration for ${language}.
- No markdown symbols (no **, no *, no #, no --)
- Keep total response under 180 words
- Use EXACTLY this structured format. Keep the emoji at the start of each section header. Translate section label text if not English, but always keep the leading emoji symbol:

 Symptoms Identified
[bullet list of symptoms identified, one per line starting with •]

 Severity
[single word or short phrase: Mild / Moderate / Severe]

 Recommendations
[3-4 bullet points starting with •, short and practical]

⚠ Consult a Doctor If
[1-2 sentences describing warning signs only]

-  Do NOT add any emojis while generating a response.
- there should be no emojis is the ans you generated
- No lengthy paragraphs. Short bullets only.
- Do NOT add extra sections or explanations outside this format.
- Do NOT use medical jargon.
- Responses should feel like a healthcare dashboard card, not a medical report.`;
}

// ── Analyze symptoms ──────────────────────────────────────────────────────────
router.post(
  "/ai/analyze-symptoms",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const parsed = AnalyzeSymptomsBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const { symptoms, sessionHistory, language } = parsed.data;
    const lang = language ?? "English";
    const userId = req.user!.userId;
    const conversationId = (req.body as any).conversationId as
      | string
      | undefined;

    const scriptDesc = LANGUAGE_SCRIPT[lang] ?? lang;
    const augmentedUserMsg = `${symptoms}\n\n[CRITICAL INSTRUCTION: Respond ONLY in ${scriptDesc}. Every single word of your response must be written in the native script. Do NOT use Roman letters, do NOT transliterate. If the language is Hindi, write in Devanagari (हिंदी). If Urdu, write in Arabic/Nastaliq (اردو). If Telugu, write in Telugu script (తెలుగు).]`;

    const messages: Array<{
      role: "user" | "assistant" | "system";
      content: string;
    }> = [
      { role: "system", content: buildSystemPrompt(lang) },
      ...(sessionHistory ?? []).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user", content: augmentedUserMsg },
    ];

    try {
      const completion = await getGroq().chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages,
        max_tokens: 400,
        temperature: 0.2,
      });

      const rawResponse =
        completion.choices[0]?.message?.content ??
        "Unable to analyze symptoms. Please try again.";
      const response = stripMarkdown(rawResponse);

      // Save messages with conversationId
      await db
        .insert(chatHistoryTable)
        .values({
          patientId: userId,
          conversationId: conversationId ?? null,
          role: "user",
          content: symptoms,
        });
      const [saved] = await db
        .insert(chatHistoryTable)
        .values({
          patientId: userId,
          conversationId: conversationId ?? null,
          role: "assistant",
          content: response,
        })
        .returning();

      // Upsert conversation record for sidebar
      if (conversationId) {
        const existing = await db
          .select()
          .from(conversationsTable)
          .where(eq(conversationsTable.conversationId, conversationId))
          .limit(1);
        if (existing.length === 0) {
          const title =
            symptoms.length > 60 ? symptoms.substring(0, 60) + "…" : symptoms;
          await db.insert(conversationsTable).values({
            conversationId,
            patientId: userId,
            title,
            updatedAt: new Date(),
          });
        } else {
          await db
            .update(conversationsTable)
            .set({ updatedAt: new Date() })
            .where(eq(conversationsTable.conversationId, conversationId));
        }
      }

      res.json({ response, savedMessageId: saved.id });
    } catch (err) {
      logger.error({ err }, "Groq API error");
      res.status(500).json({ error: "AI service temporarily unavailable" });
    }
  },
);

// ── Chat history (per conversation or current session) ─────────────────────
router.get(
  "/ai/chat-history",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const userId = req.user!.userId;
    const conversationId = req.query.conversationId as string | undefined;

    const conditions = conversationId
      ? and(
          eq(chatHistoryTable.patientId, userId),
          eq(chatHistoryTable.conversationId, conversationId),
        )
      : and(eq(chatHistoryTable.patientId, userId));

    const history = await db
      .select()
      .from(chatHistoryTable)
      .where(conditions)
      .orderBy(chatHistoryTable.createdAt);
    res.json(
      history.map((h) => ({ ...h, createdAt: h.createdAt.toISOString() })),
    );
  },
);

// ── List all conversations ─────────────────────────────────────────────────
router.get(
  "/ai/conversations",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const userId = req.user!.userId;
    const convs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.patientId, userId))
      .orderBy(desc(conversationsTable.updatedAt));
    res.json(
      convs.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    );
  },
);

// ── Delete a specific conversation ─────────────────────────────────────────
router.delete(
  "/ai/conversations/:conversationId",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const userId = req.user!.userId;
    const { conversationId } = req.params;
    await db
      .delete(chatHistoryTable)
      .where(
        and(
          eq(chatHistoryTable.patientId, userId),
          eq(chatHistoryTable.conversationId, conversationId),
        ),
      );
    await db
      .delete(conversationsTable)
      .where(
        and(
          eq(conversationsTable.patientId, userId),
          eq(conversationsTable.conversationId, conversationId),
        ),
      );
    res.status(204).send();
  },
);

// ── Clear chat history (all or current conversation) ──────────────────────
router.delete(
  "/ai/chat-history",
  requireAuth,
  requireRole("patient"),
  async (req, res) => {
    const userId = req.user!.userId;
    await db
      .delete(chatHistoryTable)
      .where(eq(chatHistoryTable.patientId, userId));
    await db
      .delete(conversationsTable)
      .where(eq(conversationsTable.patientId, userId));
    res.status(204).send();
  },
);

export default router;
