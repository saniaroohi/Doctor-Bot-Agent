
export interface HealthStatus {
  status: string;
}

export interface ErrorResponse {
  error: string;
}

export type AuthResponseRole = typeof AuthResponseRole[keyof typeof AuthResponseRole];


export const AuthResponseRole = {
  patient: 'patient',
  doctor: 'doctor',
} as const;

export type CurrentUserRole = typeof CurrentUserRole[keyof typeof CurrentUserRole];


export const CurrentUserRole = {
  patient: 'patient',
  doctor: 'doctor',
} as const;

export interface CurrentUser {
  id: number;
  email: string;
  name: string;
  role: CurrentUserRole;
}

export interface AuthResponse {
  token: string;
  role: AuthResponseRole;
  user: CurrentUser;
}

export interface PatientRegisterInput {
  /** @minLength 2 */
  name: string;
  email: string;
  /** @minLength 6 */
  password: string;
  /** @nullable */
  dateOfBirth?: string | null;
  /** @nullable */
  bloodGroup?: string | null;
  /** @nullable */
  phone?: string | null;
}

export interface DoctorRegisterInput {
  /** @minLength 2 */
  name: string;
  email: string;
  /** @minLength 6 */
  password: string;
  specialization: string;
  /** @nullable */
  licenseNumber?: string | null;
  /** @nullable */
  hospital?: string | null;
  /** @nullable */
  phone?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PatientProfile {
  id: number;
  name: string;
  email: string;
  /** @nullable */
  dateOfBirth?: string | null;
  /** @nullable */
  bloodGroup?: string | null;
  /** @nullable */
  phone?: string | null;
  /** @nullable */
  allergies?: string | null;
  /** @nullable */
  medicalHistory?: string | null;
  createdAt: string;
}

export interface PatientProfileUpdate {
  name?: string;
  /** @nullable */
  dateOfBirth?: string | null;
  /** @nullable */
  bloodGroup?: string | null;
  /** @nullable */
  phone?: string | null;
  /** @nullable */
  allergies?: string | null;
  /** @nullable */
  medicalHistory?: string | null;
}

export interface DoctorProfile {
  id: number;
  name: string;
  email: string;
  specialization: string;
  /** @nullable */
  licenseNumber?: string | null;
  /** @nullable */
  hospital?: string | null;
  /** @nullable */
  phone?: string | null;
  createdAt: string;
}

export interface PrescriptionRequest {
  symptoms: string;
  diagnosis: string;
  /** @nullable */
  patientName?: string | null;
  /** @nullable */
  patientAge?: number | null;
}

export interface PrescriptionResponse {
  prescription: string;
}

export interface VoiceNotesRequest {
  transcript: string;
  /** @nullable */
  patientName?: string | null;
}

export interface VoiceNotesResponse {
  notes: string;
}

export interface EmergencyAlert {
  patientId: number;
  patientName: string;
  alertType: string;
  value?: number;
  threshold?: string;
  severity: string;
  loggedAt: string;
}

export interface DoctorChatMessage {
  id: number;
  doctorId: number;
  patientId: number;
  senderRole: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface UnreadCountResponse {
  count: number;
}

export interface SendMessageBody {
  patientId: number;
  content: string;
}

export interface DoctorPublic {
  id: number;
  name: string;
  specialization: string;
  /** @nullable */
  hospital?: string | null;
  /** @nullable */
  phone?: string | null;
}

export interface DoctorProfileUpdate {
  name?: string;
  specialization?: string;
  /** @nullable */
  licenseNumber?: string | null;
  /** @nullable */
  hospital?: string | null;
  /** @nullable */
  phone?: string | null;
}

export interface HealthLog {
  id: number;
  patientId: number;
  /** @nullable */
  heartRate?: number | null;
  /** @nullable */
  bloodPressureSystolic?: number | null;
  /** @nullable */
  bloodPressureDiastolic?: number | null;
  /** @nullable */
  sugarLevel?: number | null;
  /** @nullable */
  waterIntake?: number | null;
  /** @nullable */
  sleepHours?: number | null;
  /** @nullable */
  wellnessScore?: number | null;
  /** @nullable */
  notes?: string | null;
  loggedAt: string;
}

export interface HealthLogInput {
  /** @nullable */
  heartRate?: number | null;
  /** @nullable */
  bloodPressureSystolic?: number | null;
  /** @nullable */
  bloodPressureDiastolic?: number | null;
  /** @nullable */
  sugarLevel?: number | null;
  /** @nullable */
  waterIntake?: number | null;
  /** @nullable */
  sleepHours?: number | null;
  /** @nullable */
  notes?: string | null;
}

export type AppointmentStatus = typeof AppointmentStatus[keyof typeof AppointmentStatus];


export const AppointmentStatus = {
  pending: 'pending',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
  completed: 'completed',
} as const;

export interface Appointment {
  id: number;
  patientId: number;
  /** @nullable */
  doctorId?: number | null;
  /** @nullable */
  doctorName?: string | null;
  /** @nullable */
  specialization?: string | null;
  scheduledAt: string;
  status: AppointmentStatus;
  /** @nullable */
  notes?: string | null;
  createdAt: string;
}

export interface AppointmentInput {
  doctorName: string;
  specialization: string;
  scheduledAt: string;
  /** @nullable */
  notes?: string | null;
}

export type AppointmentUpdateStatus = typeof AppointmentUpdateStatus[keyof typeof AppointmentUpdateStatus];


export const AppointmentUpdateStatus = {
  pending: 'pending',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
  completed: 'completed',
} as const;

export interface AppointmentUpdate {
  status?: AppointmentUpdateStatus;
  /** @nullable */
  notes?: string | null;
}

export type SymptomInputLanguage = typeof SymptomInputLanguage[keyof typeof SymptomInputLanguage];


export const SymptomInputLanguage = {
  English: 'English',
  Hindi: 'Hindi',
  Urdu: 'Urdu',
  Telugu: 'Telugu',
} as const;

export type SymptomInputSessionHistoryItem = {
  role: string;
  content: string;
};

export interface SymptomInput {
  /** @minLength 3 */
  symptoms: string;
  /** @nullable */
  patientAge?: number | null;
  language?: SymptomInputLanguage;
  sessionHistory?: SymptomInputSessionHistoryItem[];
}

export interface SymptomAnalysis {
  response: string;
  /** @nullable */
  savedMessageId?: number | null;
}

export type ChatMessageRole = typeof ChatMessageRole[keyof typeof ChatMessageRole];


export const ChatMessageRole = {
  user: 'user',
  assistant: 'assistant',
} as const;

export interface ChatMessage {
  id: number;
  patientId: number;
  role: ChatMessageRole;
  content: string;
  createdAt: string;
}

export type PatientDashboardSummaryHealthStatus = typeof PatientDashboardSummaryHealthStatus[keyof typeof PatientDashboardSummaryHealthStatus];


export const PatientDashboardSummaryHealthStatus = {
  excellent: 'excellent',
  good: 'good',
  fair: 'fair',
  poor: 'poor',
} as const;

export interface PatientDashboardSummary {
  /** @nullable */
  latestHeartRate?: number | null;
  /** @nullable */
  latestBloodPressure?: string | null;
  /** @nullable */
  latestSleepHours?: number | null;
  /** @nullable */
  wellnessScore?: number | null;
  upcomingAppointments: number;
  totalChatSessions: number;
  healthStatus: PatientDashboardSummaryHealthStatus;
}

export interface DoctorDashboardSummary {
  totalPatients: number;
  todayAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
}

export interface PatientSummary {
  id: number;
  name: string;
  email: string;
  /** @nullable */
  lastVisit?: string | null;
  /** @nullable */
  healthStatus?: string | null;
}

export interface HealthReport {
  patient?: PatientProfile;
  healthLogs?: HealthLog[];
  appointments?: Appointment[];
  chatHistory?: ChatMessage[];
  generatedAt: string;
}

