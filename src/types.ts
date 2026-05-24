/**
 * NavbatCore Platform turlar va ma'lumotlar modellari (uz-UZ)
 */

export type SeverityType = "Yengil" | "Orta" | "Ogir";
export type TicketStatusType =
  | "Kutmoqda"
  | "Qabulda"
  | "Tugatilgan"
  | "Arxivlangan";

export interface HotTicket {
  id: string;
  ticketNumber: string; // Masalan: K-204, P-102
  fullName: string;
  department: string;
  severity: SeverityType;
  status: TicketStatusType;
  etaMinutes: number; // Hisoblangan kutilayotgan kelish vaqti
  createdAt: string; // ISO string
  calledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  clinicId: string; // Tenant identifikatori
  slaLimitMinutes: number; // SLA boyicha berilgan vaqt (yengil=15, orta=25, ogir=45)
  elapsedSeconds: number; // Qabul boshlangandan buyon otgan vaqt (sekund)
}

export interface AuditLog {
  id: number;
  timestamp: string;
  action: string;
  operator: string;
  tenantId: string;
  ticketId: string;
  payload: string;
  previousHash: string;
  hash: string;
}

export interface DepartmentConfig {
  id: string;
  name: string;
  code: string; // Masalan: K, N, P, O, T
  activeDoctors: number;
  avgConsultationTime: number; // minutlarda
}

export type UserRole = "SuperAdmin" | "ClinicAdmin" | "Receptionist" | "Doctor";
