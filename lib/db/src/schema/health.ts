import { pgTable, serial, integer, real, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const healthLogsTable = pgTable("health_logs", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  heartRate: integer("heart_rate"),
  bloodPressureSystolic: integer("blood_pressure_systolic"),
  bloodPressureDiastolic: integer("blood_pressure_diastolic"),
  sugarLevel: real("sugar_level"),
  waterIntake: real("water_intake"),
  sleepHours: real("sleep_hours"),
  wellnessScore: integer("wellness_score"),
  notes: text("notes"),
  loggedAt: timestamp("logged_at").notNull().defaultNow(),
});

export const insertHealthLogSchema = createInsertSchema(healthLogsTable).omit({ id: true, loggedAt: true });
export type InsertHealthLog = z.infer<typeof insertHealthLogSchema>;
export type HealthLog = typeof healthLogsTable.$inferSelect;

export const appointmentsTable = pgTable("appointments", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  doctorId: integer("doctor_id"),
  doctorName: text("doctor_name"),
  specialization: text("specialization"),
  scheduledAt: timestamp("scheduled_at").notNull(),
  status: text("status", { enum: ["pending", "confirmed", "cancelled", "completed"] }).notNull().default("pending"),
  notes: text("notes"),
  reminderSent: boolean("reminder_sent").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAppointmentSchema = createInsertSchema(appointmentsTable).omit({ id: true, createdAt: true });
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointmentsTable.$inferSelect;

export const conversationsTable = pgTable("ai_conversations", {
  id: serial("id").primaryKey(),
  conversationId: text("conversation_id").notNull().unique(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Conversation = typeof conversationsTable.$inferSelect;

export const chatHistoryTable = pgTable("ai_chat_history", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  conversationId: text("conversation_id"),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertChatHistorySchema = createInsertSchema(chatHistoryTable).omit({ id: true, createdAt: true });
export type InsertChatHistory = z.infer<typeof insertChatHistorySchema>;
export type ChatHistory = typeof chatHistoryTable.$inferSelect;

export const voiceTranscriptsTable = pgTable("voice_transcripts", {
  id: serial("id").primaryKey(),
  conversationId: text("conversation_id").notNull(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  speaker: text("speaker", { enum: ["patient", "assistant"] }).notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type VoiceTranscript = typeof voiceTranscriptsTable.$inferSelect;

export const voiceCallAnalysesTable = pgTable("voice_call_analyses", {
  id: serial("id").primaryKey(),
  conversationId: text("conversation_id").notNull().unique(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  symptoms: text("symptoms").notNull(),
  condition: text("condition").notNull(),
  severity: text("severity", { enum: ["mild", "moderate", "severe"] }).notNull().default("mild"),
  recommendations: text("recommendations").notNull(),
  doctorVisitRecommendation: text("doctor_visit_recommendation").notNull(),
  durationSeconds: integer("duration_seconds"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type VoiceCallAnalysis = typeof voiceCallAnalysesTable.$inferSelect;

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  doctorId: integer("doctor_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  senderRole: text("sender_role", { enum: ["doctor", "patient"] }).notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
