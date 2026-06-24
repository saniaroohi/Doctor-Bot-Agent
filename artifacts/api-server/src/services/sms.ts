import { logger } from "../lib/logger";

let twilioClient: any = null;

function getClient() {
  if (twilioClient) return twilioClient;
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  try {
    const Twilio = require("twilio");
    twilioClient = Twilio(sid, token);
    return twilioClient;
  } catch {
    return null;
  }
}

function isTwilioConfigured(): boolean {
  return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
}

function isWhatsAppConfigured(): boolean {
  return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
}

export async function sendSms(to: string, body: string): Promise<void> {
  if (!isTwilioConfigured()) {
    logger.info({ to, body }, "[SMS] Twilio not configured — skipping");
    return;
  }
  const client = getClient();
  if (!client) return;
  try {
    await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });
    logger.info({ to }, "[SMS] Sent successfully");
  } catch (err) {
    logger.error({ err, to }, "[SMS] Failed to send");
  }
}

export async function sendWhatsApp(to: string, body: string): Promise<void> {
  if (!isWhatsAppConfigured()) {
    logger.info({ to, body }, "[WhatsApp] Not configured — skipping");
    return;
  }
  const client = getClient();
  if (!client) return;
  const from = process.env.TWILIO_WHATSAPP_FROM!;
  const toWa = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`;
  const fromWa = from.startsWith("whatsapp:") ? from : `whatsapp:${from}`;
  try {
    await client.messages.create({ body, from: fromWa, to: toWa });
    logger.info({ to }, "[WhatsApp] Sent successfully");
  } catch (err) {
    logger.error({ err, to }, "[WhatsApp] Failed to send");
  }
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOtp(phone: string, otp: string): Promise<void> {
  await sendSms(phone, `Your DoctorBot verification code is: ${otp}. Valid for 10 minutes. Do not share this code.`);
}

export async function sendAppointmentSms(
  phone: string,
  patientName: string,
  doctorName: string,
  scheduledAt: string,
  status: "booked" | "confirmed" | "cancelled" | "completed" | "rescheduled"
): Promise<void> {
  const time = new Date(scheduledAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
  const messages: Record<typeof status, string> = {
    booked: `DoctorBot: Your appointment with ${doctorName} has been booked for ${time}. We will notify you once confirmed.`,
    confirmed: `DoctorBot: Your appointment with ${doctorName} on ${time} has been CONFIRMED. Please be on time.`,
    cancelled: `DoctorBot: Your appointment with ${doctorName} on ${time} has been CANCELLED. Please rebook if needed.`,
    completed: `DoctorBot: Your appointment with ${doctorName} on ${time} is marked COMPLETED. Thank you for visiting.`,
    rescheduled: `DoctorBot: Your appointment with ${doctorName} has been rescheduled to ${time}.`,
  };
  await sendSms(phone, messages[status]);
}

export async function sendMessageNotificationSms(phone: string, senderName: string): Promise<void> {
  await sendSms(phone, `DoctorBot: You have a new message from ${senderName}. Open the app to read and reply.`);
}

export async function sendHealthAlertSms(
  phone: string,
  patientName: string,
  alert: string,
  doctorName?: string
): Promise<void> {
  const doctorNote = doctorName ? ` Your assigned doctor ${doctorName} has been notified.` : "";
  await sendSms(phone, `DoctorBot HEALTH ALERT for ${patientName}: ${alert}.${doctorNote} Please seek medical attention immediately.`);
}

export async function sendDoctorAppointmentReminderWhatsApp(
  doctorPhone: string,
  doctorName: string,
  patientName: string,
  scheduledAt: string
): Promise<void> {
  const time = new Date(scheduledAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
  const body = `DoctorBot Reminder 🏥\n\nDr. ${doctorName}, you have an appointment in ~1 hour:\n\nPatient: ${patientName}\nTime: ${time}\n\nPlease be ready for the consultation.`;
  await sendWhatsApp(doctorPhone, body);
}

export async function sendDoctorEmergencyWhatsApp(
  doctorPhone: string,
  doctorName: string,
  patientName: string,
  alertDescription: string
): Promise<void> {
  const body = `🚨 DoctorBot EMERGENCY ALERT\n\nDr. ${doctorName}, your patient needs immediate attention!\n\nPatient: ${patientName}\nAlert: ${alertDescription}\n\nPlease contact the patient immediately.`;
  await sendWhatsApp(doctorPhone, body);
}
