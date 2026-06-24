import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, doctorsTable, appointmentsTable, chatHistoryTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { UpdateDoctorProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/doctors/profile", requireAuth, requireRole("doctor"), async (req, res) => {
  const userId = req.user!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, userId)).limit(1);
  if (!user || !doctor) {
    res.status(404).json({ error: "Doctor not found" });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    specialization: doctor.specialization,
    licenseNumber: doctor.licenseNumber ?? null,
    hospital: doctor.hospital ?? null,
    phone: doctor.phone ?? null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/doctors/profile", requireAuth, requireRole("doctor"), async (req, res) => {
  const parsed = UpdateDoctorProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user!.userId;
  const { name, specialization, licenseNumber, hospital, phone } = parsed.data;
  if (name) await db.update(usersTable).set({ name }).where(eq(usersTable.id, userId));
  await db.update(doctorsTable).set({
    ...(specialization !== undefined ? { specialization } : {}),
    ...(licenseNumber !== undefined ? { licenseNumber } : {}),
    ...(hospital !== undefined ? { hospital } : {}),
    ...(phone !== undefined ? { phone } : {}),
  }).where(eq(doctorsTable.userId, userId));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, userId)).limit(1);
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    specialization: doctor.specialization,
    licenseNumber: doctor.licenseNumber ?? null,
    hospital: doctor.hospital ?? null,
    phone: doctor.phone ?? null,
    createdAt: user.createdAt.toISOString(),
  });
});

// Public list of doctors — accessible to any authenticated user (patients need this for booking)
router.get("/doctors/list", requireAuth, async (req, res) => {
  const doctors = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      specialization: doctorsTable.specialization,
      hospital: doctorsTable.hospital,
      phone: doctorsTable.phone,
    })
    .from(usersTable)
    .innerJoin(doctorsTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(usersTable.role, "doctor"))
    .orderBy(usersTable.name);
  res.json(doctors);
});

router.get("/doctors/patients", requireAuth, requireRole("doctor"), async (req, res) => {
  const patients = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "patient"))
    .orderBy(desc(usersTable.createdAt));
  res.json(patients.map(p => ({
    id: p.id,
    name: p.name,
    email: p.email,
    lastVisit: null,
    healthStatus: null,
  })));
});

export default router;
