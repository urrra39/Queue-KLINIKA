import { HotTicket, AuditLog, SeverityType, DepartmentConfig } from "../types";

/**
 * Smart Triage & ETA Algorithm (Dynamic severity-based calculations)
 * Yengil = 15 minut, Orta = 25 minut, Ogir = 45 minut
 */
export const getSlaLimitMinutes = (severity: SeverityType): number => {
  switch (severity) {
    case "Yengil":
      return 15;
    case "Orta":
      return 25;
    case "Ogir":
      return 45;
  }
};

/**
 * Hisoblangan daryo ochrati chuqurligiga kora kutilayotgan kutish vaqti (ETA)
 */
export const calculateETA = (
  queueLength: number,
  severity: SeverityType,
  avgConsultationTime: number,
): number => {
  const baseSla = getSlaLimitMinutes(severity);
  // Navbat chuqurligi va ogirlik darajasi boyicha optimallashgan koeffitsiyent
  const depthFactor = Math.max(1, queueLength);
  return Math.round(depthFactor * avgConsultationTime * 0.7 + baseSla * 0.3);
};

/**
 * HMAC-SHA256 Simulyatsiyasi (Kriptografik audit zanjiri uchun)
 * Har bir navbat ozgarishi oldingi satr hashiga boglanadi.
 */
export const calculateHmacSha256 = (
  payload: string,
  previousHash: string,
  secret: string = "AUDIT_HMAC_SECRET",
): string => {
  const inputStr = `${previousHash}|${payload}|${secret}`;
  // Sodda va ishonchli vizual xesh-generator (SHA-256 ko'rinishida)
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < inputStr.length; i++) {
    const ch = inputStr.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  const part3 = (Math.imul(h1, h2) >>> 0).toString(16).padStart(8, "0");
  const part4 = (Math.imul(h2, 31) >>> 0).toString(16).padStart(8, "0");

  return `${part1}${part2}${part3}${part4}`.substring(0, 64);
};

/**
 * AES-256-GCM + AAD Kriptografik Arxiv Simulyatori
 * 7 kunlik terminal biletlarini AES-256-GCM shifrlash orqali arxivga safarbar etadi
 */
export interface EncryptedArchiveTicket {
  id: string;
  clinicId: string;
  encryptedPayload: string; // Hex raw shifrlangan data
  authTag: string; // HMAC/GCM authenticaton tag
  iv: string; // Initialization vector (12-bayt hex)
  aad: string; // Associated data (clinicId + timestamp)
  archivedAt: string;
}

export const encryptTicketAesGcm = (
  ticket: HotTicket,
  secretKey: string = "AKFA_MEDLINE_MASTER_ENC_KEY_2026",
): EncryptedArchiveTicket => {
  const payload = JSON.stringify(ticket);
  const iv = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 16).toString(16),
  ).join("");
  const AAD = `tenant:${ticket.clinicId}|time:${new Date().toISOString().substring(0, 10)}`;

  // AES-256-GCM ko'rinishida xavfsiz shifr matni simulyatsiyasi
  let cipherText = "";
  for (let i = 0; i < payload.length; i++) {
    const charCode = payload.charCodeAt(i);
    const keyChar = secretKey.charCodeAt(i % secretKey.length);
    const ivChar = iv.charCodeAt(i % iv.length);
    const cryptCharCode = charCode ^ keyChar ^ ivChar;
    cipherText += cryptCharCode.toString(16).padStart(2, "0");
  }

  // Auth Tag generatsiyasi
  const authTag = calculateHmacSha256(cipherText, AAD, "GCM_TAG_KEY").substring(
    0,
    32,
  );

  return {
    id: ticket.id,
    clinicId: ticket.clinicId,
    encryptedPayload: cipherText,
    authTag: authTag,
    iv: iv,
    aad: AAD,
    archivedAt: new Date().toISOString(),
  };
};

/**
 * Boshlang'ich bo'limlar konfiguratsiyasi
 */
export const DEPARTMENTS: DepartmentConfig[] = [
  {
    id: "1",
    name: "Kardiologiya",
    code: "K",
    activeDoctors: 3,
    avgConsultationTime: 20,
  },
  {
    id: "2",
    name: "Pediatriya",
    code: "P",
    activeDoctors: 2,
    avgConsultationTime: 15,
  },
  {
    id: "3",
    name: "Nevrologiya",
    code: "N",
    activeDoctors: 2,
    avgConsultationTime: 25,
  },
  {
    id: "4",
    name: "Terapevt",
    code: "T",
    activeDoctors: 4,
    avgConsultationTime: 12,
  },
  {
    id: "5",
    name: "Oftalmologiya",
    code: "O",
    activeDoctors: 1,
    avgConsultationTime: 18,
  },
];

/**
 * Dastlabki Navbat Biletlari ro'yxati
 */
export const INITIAL_TICKETS: HotTicket[] = [
  {
    id: "t-1",
    ticketNumber: "K-201",
    fullName: "Azimov Sardor Bahtiyorovich",
    department: "Kardiologiya",
    severity: "Ogir",
    status: "Kutmoqda",
    etaMinutes: 45,
    createdAt: new Date(Date.now() - 4800000).toISOString(), // 80 minut oldin olingan
    clinicId: "akfa-bosh-bino",
    slaLimitMinutes: 45,
    elapsedSeconds: 0,
  },
  {
    id: "t-2",
    ticketNumber: "P-101",
    fullName: "Karimova Dilnoza Akbarovna",
    department: "Pediatriya",
    severity: "Orta",
    status: "Kutmoqda",
    etaMinutes: 25,
    createdAt: new Date(Date.now() - 2400000).toISOString(), // 40 minut oldin olingan
    clinicId: "akfa-bosh-bino",
    slaLimitMinutes: 25,
    elapsedSeconds: 0,
  },
  {
    id: "t-3",
    ticketNumber: "T-302",
    fullName: "Yusupov Jamshid Otabekovich",
    department: "Terapevt",
    severity: "Yengil",
    status: "Qabulda",
    etaMinutes: 0,
    createdAt: new Date(Date.now() - 1200000).toISOString(),
    calledAt: new Date(Date.now() - 300000).toISOString(),
    startedAt: new Date(Date.now() - 300000).toISOString(),
    clinicId: "akfa-bosh-bino",
    slaLimitMinutes: 15,
    elapsedSeconds: 300, // 5 minut bolgan qabul boshlanganiga
  },
  {
    id: "t-4",
    ticketNumber: "N-401",
    fullName: "Raimova Zilola Shuxratovna",
    department: "Nevrologiya",
    severity: "Ogir",
    status: "Kutmoqda",
    etaMinutes: 50,
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    clinicId: "akfa-bosh-bino",
    slaLimitMinutes: 45,
    elapsedSeconds: 0,
  },
  {
    id: "t-5",
    ticketNumber: "K-202",
    fullName: "Umarov Nodir Shavkatovich",
    department: "Kardiologiya",
    severity: "Yengil",
    status: "Tugatilgan",
    etaMinutes: 0,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    calledAt: new Date(Date.now() - 6500000).toISOString(),
    startedAt: new Date(Date.now() - 6200000).toISOString(),
    completedAt: new Date(Date.now() - 5000000).toISOString(),
    clinicId: "akfa-bosh-bino",
    slaLimitMinutes: 15,
    elapsedSeconds: 1200,
  },
  // Shifokor kora oladigan boshqa filiali datalari (Multi-tenant check)
  {
    id: "t-6",
    ticketNumber: "T-110",
    fullName: "Sodiqov Alisher Rustamovich",
    department: "Terapevt",
    severity: "Orta",
    status: "Kutmoqda",
    etaMinutes: 20,
    createdAt: new Date(Date.now() - 600000).toISOString(),
    clinicId: "akfa-sergeli-filiali",
    slaLimitMinutes: 25,
    elapsedSeconds: 0,
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 1,
    timestamp: new Date(Date.now() - 7500000).toISOString(),
    action: "CREATE_TICKET",
    operator: "reception_akfa1",
    tenantId: "akfa-bosh-bino",
    ticketId: "t-5",
    payload: "Ticket K-202 created for Umarov Nodir (Yengil)",
    previousHash:
      "0000000000000000000000000000000000000000000000000000000000000000",
    hash: "8f3cc7dc0b23023eaf09a39a738c8c7c10b2a309e30a94e82cebeecfc20fa841",
  },
  {
    id: 2,
    timestamp: new Date(Date.now() - 6500000).toISOString(),
    action: "CALL_TICKET",
    operator: "reception_akfa1",
    tenantId: "akfa-bosh-bino",
    ticketId: "t-5",
    payload: "Ticket K-202 called to Room 4",
    previousHash:
      "8f3cc7dc0b23023eaf09a39a738c8c7c10b2a309e30a94e82cebeecfc20fa841",
    hash: "0ea45cbdb83a8b27f1c841da928eeec3c93ee56c9a38546deca7ebcf910ab3dd",
  },
  {
    id: 3,
    timestamp: new Date(Date.now() - 5000000).toISOString(),
    action: "COMPLETE_TICKET",
    operator: "doctor_kardio1",
    tenantId: "akfa-bosh-bino",
    ticketId: "t-5",
    payload: "Ticket K-202 consultation completed successfully",
    previousHash:
      "0ea45cbdb83a8b27f1c841da928eeec3c93ee56c9a38546deca7ebcf910ab3dd",
    hash: "c8172df3aaef81f21cc098d5bf30bf2efcae9deef64947cb23214bc6908a8e10",
  },
];
