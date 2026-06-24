import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import patientsRouter from "./patients";
import healthLogsRouter from "./health-logs";
import appointmentsRouter from "./appointments";
import aiRouter from "./ai";
import doctorsRouter from "./doctors";
import dashboardRouter from "./dashboard";
import doctorToolsRouter from "./doctor-tools";
import voiceRouter from "./voice";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(patientsRouter);
router.use(healthLogsRouter);
router.use(appointmentsRouter);
router.use(aiRouter);
router.use(doctorsRouter);
router.use(dashboardRouter);
router.use(doctorToolsRouter);
router.use(voiceRouter);
router.use(analyticsRouter);

export default router;
