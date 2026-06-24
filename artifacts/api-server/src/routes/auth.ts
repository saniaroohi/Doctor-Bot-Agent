import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, patientsTable, doctorsTable, otpTokensTable } from "@workspace/db";
import { eq, and, gt, or } from "drizzle-orm";
import { signToken, requireAuth } from "../middlewares/auth";
import { RegisterPatientBody, LoginPatientBody, RegisterDoctorBody, LoginDoctorBody } from "@workspace/api-zod";
import { generateOtp, sendOtp } from "../services/sms";
import { logger } from "../lib/logger";

const router = Router();

const OTP_EXPIRY_MINUTES = 10;

// ── In-memory pending registrations (phone → data, expires in 15min) ──────────
interface PendingReg {
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: "patient" | "doctor";
  dateOfBirth?: string | null;
  bloodGroup?: string | null;
  specialization?: string;
  licenseNumber?: string | null;
  hospital?: string | null;
  expiresAt: Date;
}
const pendingRegistrations = new Map<string, PendingReg>();

function cleanExpiredPending() {
  const now = new Date();
  for (const [phone, reg] of pendingRegistrations) {
    if (reg.expiresAt < now) pendingRegistrations.delete(phone);
  }
}

async function sendRegistrationOtp(phone: string): Promise<void> {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60_000);
  await db.delete(otpTokensTable).where(eq(otpTokensTable.phone, phone));
  await db.insert(otpTokensTable).values({ phone, otp, userId: null, expiresAt });
  await sendOtp(phone, otp);
}

async function sendUserOtp(phone: string, userId: number): Promise<void> {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60_000);
  await db.delete(otpTokensTable).where(eq(otpTokensTable.phone, phone));
  await db.insert(otpTokensTable).values({ phone, otp, userId, expiresAt });
  await sendOtp(phone, otp);
}

// ── Patient Register ──────────────────────────────────────────────────────────
router.post("/auth/patient/register", async (req, res) => {
  const parsed = RegisterPatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, email, password, dateOfBirth, bloodGroup, phone } = parsed.data;

  // Check email uniqueness
  const existingEmail = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existingEmail.length > 0) {
    res.status(400).json({ error: "Email already registered. Please log in instead." });
    return;
  }

  // Check phone uniqueness (only if phone provided)
  if (phone) {
    cleanExpiredPending();
    if (pendingRegistrations.has(phone)) {
      res.status(400).json({ error: "This phone number is already associated with a pending registration. Please check your SMS for the OTP." });
      return;
    }
    const existingPhone = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    if (existingPhone.length > 0) {
      res.status(400).json({ error: "This phone number is already associated with an account. Please log in instead." });
      return;
    }
  }

  const twilioReady = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);

  // if (twilioReady && phone) {
  //   // Deferred creation: store pending, send OTP, create account only after verification
  //   const passwordHash = await bcrypt.hash(password, 10);
  //   pendingRegistrations.set(phone, {
  //     name, email, passwordHash, phone, role: "patient",
  //     dateOfBirth: dateOfBirth ?? null,
  //     bloodGroup: bloodGroup ?? null,
  //     expiresAt: new Date(Date.now() + 15 * 60_000),
  //   });
  //   await sendRegistrationOtp(phone);
  //   logger.info({ email, phone }, "Patient registration OTP sent — account pending");
  //   res.status(201).json({ requiresVerification: true, phone });
  //   return;
  // }

  // No phone / Twilio not configured → create immediately
  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name, email, passwordHash, role: "patient", phone: phone ?? null, isVerified: true,
  }).returning();
  await db.insert(patientsTable).values({ userId: user.id, dateOfBirth: dateOfBirth ?? null, bloodGroup: bloodGroup ?? null, phone: phone ?? null });
  const token = signToken({ userId: user.id, role: "patient", email: user.email, name: user.name });
  res.status(201).json({ token, role: "patient", user: { id: user.id, email: user.email, name: user.name, role: "patient" } });
});

// ── Patient Login ─────────────────────────────────────────────────────────────
router.post("/auth/patient/login", async (req, res) => {
  const parsed = LoginPatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || user.role !== "patient") {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (!user.isVerified) {
    res.status(403).json({ error: "Phone not verified. Please complete OTP verification.", requiresVerification: true, phone: user.phone, userId: user.id });
    return;
  }
  const token = signToken({ userId: user.id, role: "patient", email: user.email, name: user.name });
  res.json({ token, role: "patient", user: { id: user.id, email: user.email, name: user.name, role: "patient" } });
});

// ── Doctor Register ───────────────────────────────────────────────────────────
router.post("/auth/doctor/register", async (req, res) => {
  const parsed = RegisterDoctorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, email, password, specialization, licenseNumber, hospital, phone } = parsed.data;

  const existingEmail = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existingEmail.length > 0) {
    res.status(400).json({ error: "Email already registered. Please log in instead." });
    return;
  }

  if (phone) {
    cleanExpiredPending();
    if (pendingRegistrations.has(phone)) {
      res.status(400).json({ error: "This phone number is already associated with a pending registration. Please check your SMS for the OTP." });
      return;
    }
    const existingPhone = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    if (existingPhone.length > 0) {
      res.status(400).json({ error: "This phone number is already associated with an account. Please log in instead." });
      return;
    }
  }

  const twilioReady = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);

  // if (twilioReady && phone) {
  //   const passwordHash = await bcrypt.hash(password, 10);
  //   pendingRegistrations.set(phone, {
  //     name, email, passwordHash, phone, role: "doctor",
  //     specialization,
  //     licenseNumber: licenseNumber ?? null,
  //     hospital: hospital ?? null,
  //     expiresAt: new Date(Date.now() + 15 * 60_000),
  //   });
  //   await sendRegistrationOtp(phone);
  //   logger.info({ email, phone }, "Doctor registration OTP sent — account pending");
  //   res.status(201).json({ requiresVerification: true, phone });
  //   return;
  // }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name, email, passwordHash, role: "doctor", phone: phone ?? null, isVerified: true,
  }).returning();
  await db.insert(doctorsTable).values({ userId: user.id, specialization, licenseNumber: licenseNumber ?? null, hospital: hospital ?? null, phone: phone ?? null });
  const token = signToken({ userId: user.id, role: "doctor", email: user.email, name: user.name });
  res.status(201).json({ token, role: "doctor", user: { id: user.id, email: user.email, name: user.name, role: "doctor" } });
});

// ── Doctor Login ──────────────────────────────────────────────────────────────
router.post("/auth/doctor/login", async (req, res) => {
  const parsed = LoginDoctorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || user.role !== "doctor") {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (!user.isVerified) {
    res.status(403).json({ error: "Phone not verified. Please complete OTP verification.", requiresVerification: true, phone: user.phone, userId: user.id });
    return;
  }
  const token = signToken({ userId: user.id, role: "doctor", email: user.email, name: user.name });
  res.json({ token, role: "doctor", user: { id: user.id, email: user.email, name: user.name, role: "doctor" } });
});

// ── Verify OTP ────────────────────────────────────────────────────────────────
router.post("/auth/verify-otp", async (req, res) => {
  const { phone, otp, userId } = req.body as { phone?: string; otp?: string; userId?: number };
  if (!phone || !otp) {
    res.status(400).json({ error: "phone and otp are required" });
    return;
  }

  if (userId) {
    // Existing user flow (e.g. unverified user after login)
    const [token] = await db.select().from(otpTokensTable).where(
      and(eq(otpTokensTable.phone, phone), eq(otpTokensTable.otp, otp), eq(otpTokensTable.userId, userId), gt(otpTokensTable.expiresAt, new Date()))
    ).limit(1);
    if (!token) {
      res.status(400).json({ error: "Invalid or expired OTP. Please try again or request a new code." });
      return;
    }
    await db.update(usersTable).set({ isVerified: true }).where(eq(usersTable.id, userId));
    await db.delete(otpTokensTable).where(eq(otpTokensTable.phone, phone));
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    const jwtToken = signToken({ userId: user.id, role: user.role, email: user.email, name: user.name });
    res.json({ token: jwtToken, role: user.role, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    return;
  }

  // New registration flow (deferred account creation)
  const [otpRow] = await db.select().from(otpTokensTable).where(
    and(eq(otpTokensTable.phone, phone), eq(otpTokensTable.otp, otp), gt(otpTokensTable.expiresAt, new Date()))
  ).limit(1);
  if (!otpRow) {
    res.status(400).json({ error: "Invalid or expired OTP. Please try again or request a new code." });
    return;
  }

  const pending = pendingRegistrations.get(phone);
  if (!pending || pending.expiresAt < new Date()) {
    pendingRegistrations.delete(phone);
    res.status(400).json({ error: "Registration session expired. Please register again." });
    return;
  }

  try {
    const [user] = await db.insert(usersTable).values({
      name: pending.name,
      email: pending.email,
      passwordHash: pending.passwordHash,
      role: pending.role,
      phone,
      isVerified: true,
    }).returning();

    if (pending.role === "patient") {
      await db.insert(patientsTable).values({
        userId: user.id, phone,
        dateOfBirth: pending.dateOfBirth ?? null,
        bloodGroup: pending.bloodGroup ?? null,
      });
    } else {
      await db.insert(doctorsTable).values({
        userId: user.id, phone,
        specialization: pending.specialization ?? "General",
        licenseNumber: pending.licenseNumber ?? null,
        hospital: pending.hospital ?? null,
      });
    }

    pendingRegistrations.delete(phone);
    await db.delete(otpTokensTable).where(eq(otpTokensTable.phone, phone));
    logger.info({ userId: user.id, role: user.role, phone }, "Account created after OTP verification");

    const jwtToken = signToken({ userId: user.id, role: user.role, email: user.email, name: user.name });
    res.json({ token: jwtToken, role: user.role, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err: any) {
    logger.error({ err, phone }, "Failed to create account after OTP verification");
    if (err?.code === "23505") {
      res.status(400).json({ error: "An account with this email or phone already exists. Please log in instead." });
    } else {
      res.status(500).json({ error: "Failed to create account. Please try again." });
    }
  }
});

// ── Resend OTP ────────────────────────────────────────────────────────────────
router.post("/auth/resend-otp", async (req, res) => {
  const { phone, userId } = req.body as { phone?: string; userId?: number };
  if (!phone) {
    res.status(400).json({ error: "phone is required" });
    return;
  }

  if (userId) {
    // Existing user resend
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user || user.phone !== phone) { res.status(404).json({ error: "User not found" }); return; }
    if (user.isVerified) { res.status(400).json({ error: "Already verified" }); return; }
    await sendUserOtp(phone, userId);
    res.json({ message: "OTP resent successfully" });
    return;
  }

  // Pending registration resend
  const pending = pendingRegistrations.get(phone);
  if (!pending || pending.expiresAt < new Date()) {
    pendingRegistrations.delete(phone);
    res.status(400).json({ error: "Registration session expired. Please register again." });
    return;
  }
  pending.expiresAt = new Date(Date.now() + 15 * 60_000); // extend session
  await sendRegistrationOtp(phone);
  res.json({ message: "OTP resent successfully" });
});

// ── Current User ──────────────────────────────────────────────────────────────
router.get("/auth/me", requireAuth, async (req, res) => {
  const user = req.user!;
  res.json({ id: user.userId, email: user.email, name: user.name, role: user.role });
});

export default router;
