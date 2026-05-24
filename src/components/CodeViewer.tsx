import React, { useState } from "react";
import {
  Terminal,
  Shield,
  Cpu,
  RefreshCw,
  Key,
  FileText,
  Database,
} from "lucide-react";

interface CodeViewerProps {
  onVerifySignatures?: () => void;
  isVerifyingSignatures?: boolean;
  signatureVerificationResult?: string | null;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({
  onVerifySignatures,
  isVerifyingSignatures,
  signatureVerificationResult,
}) => {
  const [activeTab, setActiveTab] = useState<
    "hmac" | "triage" | "cron" | "prisma" | "timer"
  >("hmac");

  const codeSnippets = {
    hmac: {
      title: "Cryptographic HMAC Audit Log Chain",
      description:
        "Tizimdagi har bir o'zgarish o'zidan oldingi log satrining xeshi bilan bog'lanib boradi. Bu zanjir audit jurnalining o'zgartirilmasligini (immutability) ta'minlaydi.",
      lang: "TypeScript (Backend)",
      code: `// src/lib/auditLogger.ts
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();
const HMAC_SECRET = process.env.AUDIT_HMAC_SECRET || 'AUDIT_HMAC_SECRET';

export async function logQueueEvent(
  action: string, 
  operator: string, 
  ticketId: string, 
  clinicId: string,
  payload: any
) {
  return await prisma.$transaction(async (tx) => {
    // 1. Oxirgi log satrini Mutex orqali olish (izolyatsiya sharti)
    const lastLog = await tx.auditLog.findFirst({
      where: { tenantId: clinicId },
      orderBy: { id: 'desc' }
    });

    const previousHash = lastLog 
      ? lastLog.hash 
      : '0000000000000000000000000000000000000000000000000000000000000000';

    const payloadString = JSON.stringify(payload);
    
    // 2. Yangi log satri uchun HMAC-SHA256 hisoblash
    const hmac = crypto.createHmac('sha256', HMAC_SECRET);
    hmac.update(\`\${previousHash}|\${payloadString}|\${action}|\${operator}\`);
    const currentHash = hmac.digest('hex');

    // 3. Imzolangan audit logni Prisma orqali DBga yozish
    return await tx.auditLog.create({
      data: {
        timestamp: new Date(),
        action,
        operator,
        tenantId: clinicId,
        ticketId,
        payload: payloadString,
        previousHash,
        hash: currentHash
      }
    });
  });
}`,
    },
    triage: {
      title: "Smart Triage & ETA Algorithm",
      description:
        "Kasallik darajasi (Yengil: 15m, O'rta: 25m, Og'ir: 45m) hamda joriy navbat chuqurligi boyicha dinamik hisoblash algoritmi.",
      lang: "TypeScript (Service)",
      code: `// src/services/triage.ts
import { SeverityType } from '../types';

export interface TriageConfig {
  severity: SeverityType;
  departmentCode: string;
  queueDepth: number;
}

export function calculateDynamicETA(config: TriageConfig): number {
  const baseSlaMinutes = {
    'Yengil': 15,
    'Orta': 25,
    'Ogir': 45
  }[config.severity];

  const averageConsultationTime = 15; // Shifokor qabuli ortacha vaqti
  
  // Kutish vaqtining dinamik prognozi
  const queueDepthWeight = 0.70; // Navbat sonining ta'siri qariyb 70%
  const priorityWeight = 0.30;   // Sla vaznining ta'siri 30%
  
  const estimatedQueueWait = config.queueDepth * averageConsultationTime * queueDepthWeight;
  const severityBonus = baseSlaMinutes * priorityWeight;

  return Math.round(estimatedQueueWait + severityBonus);
}`,
    },
    cron: {
      title: "3 AM Uzbek Automated Cold Storage Retention Worker",
      description:
        "Toshkent vaqti bilan har kuni soat tungi 3:00 da 7 kundan oshgan barcha tugallangan biletlarni AES-256-GCM + AAD shifrlab arxivga ko'chiradigan fondagi ishchi.",
      lang: "Node.js (Cron Job)",
      code: `// src/workers/coldStorageWorker.ts
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import cron from 'node-cron';

const prisma = new PrismaClient();
const ALGORITHM = 'aes-256-gcm';
const KEY = crypto.scryptSync(process.env.COLD_STORAGE_SECRET || 'MASTER', 'salt', 32);

// Cron ifodasi: Toshkent vaqti bilan har kuni tungi soat 3:00 da (UTC+5)
// Server UTCda bosa soat 22:00 UTC ga to'g'ri keladi
cron.schedule('0 22 * * *', async () => {
  console.log('[Cold Storage Worker] Arxivlash jarayoni boshlandi...');
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 7); // 7 kun oldingi biletlar

  const ticketsToArchive = await prisma.hotTicket.findMany({
    where: {
      status: 'Tugatilgan',
      completedAt: { lte: cutoffDate }
    }
  });

  for (const ticket of ticketsToArchive) {
    try {
      await prisma.$transaction(async (tx) => {
        // 1. Ma'lumotlarni AES-256-GCM orqali shifrlash
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
        
        // Associated Data (AAD) ni soat va tenant boyicha unikal qilish
        const aad = \`tenant:\${ticket.clinicId}|ticket:\${ticket.ticketNumber}\`;
        cipher.setAAD(Buffer.from(aad));

        const dataString = JSON.stringify(ticket);
        let encrypted = cipher.update(dataString, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        const authTag = cipher.getAuthTag().toString('hex');

        // 2. Arxiv jadvaliga shifrlangan blockni yozish
        await tx.coldTicketArchive.create({
          data: {
            ticketId: ticket.id,
            clinicId: ticket.clinicId,
            encryptedPayload: encrypted,
            authTag: authTag,
            iv: iv.toString('hex'),
            aad: aad,
            archivedAt: new Date()
          }
        });

        // 3. Hot databasedan o'chirish (Prisma Transaction)
        await tx.hotTicket.delete({
          where: { id: ticket.id }
        });
      });
    } catch (err) {
      console.error(\`Biletni arxivlashda xato, ID: \${ticket.id}\`, err);
    }
  }
  console.log('[Cold Storage Worker] Arxivlash muvaffaqiyatli yakunlandi.');
});`,
    },
    prisma: {
      title: "Prisma Multi-Tenant Schema Design",
      description:
        "PostgreSQL da multi-tenant sharti korinishi. 'clinicId' orqali biletlar alohida tenantlarga izolyatsiyalangan.",
      lang: "Prisma Schema",
      code: `// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model HotTicket {
  id               String    @id @default(uuid())
  ticketNumber     String    // Masalan: K-201
  fullName         String
  department       String
  severity         String    // Yengil, Orta, Ogir
  status           String    // Kutmoqda, Qabulda, Tugatilgan
  etaMinutes       Int
  createdAt        DateTime  @default(now())
  calledAt         DateTime?
  startedAt        DateTime?
  completedAt      DateTime?
  clinicId         String    // Tenant identifikatori (Masalan: akfa-bosh-bino)
  slaLimitMinutes  Int
  elapsedSeconds   Int       @default(0)

  @@index([clinicId, status])
}

model ColdTicketArchive {
  id               String    @id @default(uuid())
  ticketId         String    @unique
  clinicId         String
  encryptedPayload String    @db.Text
  authTag          String
  iv               String
  aad              String
  archivedAt       DateTime  @default(now())

  @@index([clinicId])
}

model AuditLog {
  id           Int      @id @default(autoincrement())
  timestamp    DateTime @default(now())
  action       String   // Masalan: CREATE_TICKET
  operator     String   // Masalan: receptionist_1
  tenantId     String
  ticketId     String
  payload      String   @db.Text
  previousHash String
  hash         String

  @@index([tenantId])
}`,
    },
    timer: {
      title: "Client-Side Safe Hydration Timer",
      description:
        "Hydration xatolarining oldini olish uchun (Next.js da farqlar bomasligi uchun) boshlang'ich elapsed soniya faqat useEffect ishga tushgandan kora intervalga beriladi.",
      lang: "React / Next.js Component",
      code: `// src/components/SlaTimer.tsx
import { useEffect, useState } from 'react';

export function SlaTimer({ initialSeconds, limitMinutes }: { 
  initialSeconds: number; 
  limitMinutes: number; 
}) {
  // SSR vaqtida xatolik chiqmasligi uchun faqat montajdan keyin ishlash sharti
  const [elapsed, setElapsed] = useState<number | null>(null);

  useEffect(() => {
    // Montaj vaqtida boshlang'ich seedni o'rnatish
    setElapsed(initialSeconds);

    const interval = setInterval(() => {
      setElapsed((prev) => (prev !== null ? prev + 1 : initialSeconds + 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [initialSeconds]);

  if (elapsed === null) {
    // Hydration vaqtida statik ko'rinadigan bo'sh joy yoki minimal holat
    return <span className="font-mono text-slate-400">Loading...</span>;
  }

  const minutesPassed = Math.floor(elapsed / 60);
  const secondsPassed = elapsed % 60;
  const totalLimitSeconds = limitMinutes * 60;
  const limitRemaining = totalLimitSeconds - elapsed;
  const isSlaViolated = limitRemaining < 0;

  return (
    <div className="flex items-center space-x-2">
      <span className={\`font-mono font-semibold \${isSlaViolated ? 'text-red-500 animate-pulse' : 'text-slate-700'}\`}>
        {String(minutesPassed).padStart(2, '0')}:{String(secondsPassed).padStart(2, '0')}
      </span>
      <span className="text-xs text-slate-400">
        / {limitMinutes}m ({isSlaViolated ? 'SLA Buzildi!' : 'SLA Normada'})
      </span>
    </div>
  );
}`,
    },
  };

  const curr = codeSnippets[activeTab];

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col h-full"
      id="code-viewer-container"
    >
      {/* Tab select bar */}
      <div
        className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex flex-wrap gap-2 items-center justify-between"
        id="code-viewer-header"
      >
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5 text-emerald-600" />
          <span className="font-semibold text-slate-800 text-sm">
            NavbatCore Arxiv-Kripto Arxitekturasi Explorer
          </span>
        </div>
        <div className="flex space-x-1 bg-slate-200/60 p-1 rounded-md text-xs">
          {(Object.keys(codeSnippets) as Array<keyof typeof codeSnippets>).map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-2.5 py-1 rounded transition-all font-medium ${
                  activeTab === tab
                    ? "bg-white text-slate-900 shadow-xs border border-slate-300/40"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {tab === "hmac" && "HMAC Audit"}
                {tab === "triage" && "Smart Triage"}
                {tab === "cron" && "Daily Cron 3AM"}
                {tab === "prisma" && "Prisma Model"}
                {tab === "timer" && "Safe Timer"}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Description wrapper */}
      <div className="p-4 bg-slate-50/50 border-b border-slate-200 text-xs text-slate-600 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1">
          <p className="font-semibold text-slate-800 mb-0.5">{curr.title}</p>
          <p>{curr.description}</p>
        </div>
        {activeTab === "hmac" && onVerifySignatures && (
          <div
            className="flex flex-col items-end gap-1.5 min-w-[200px]"
            id="hmac-verify-panel"
          >
            <button
              onClick={onVerifySignatures}
              disabled={isVerifyingSignatures}
              className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-1.5 px-3 rounded flex items-center justify-center space-x-1.5 transition-colors disabled:bg-slate-300"
            >
              <Shield
                className={`w-3.5 h-3.5 ${isVerifyingSignatures ? "animate-spin" : ""}`}
              />
              <span>
                {isVerifyingSignatures
                  ? "Zanjir tekshirilyapti..."
                  : "Kripto Zanjirni Tekshirish"}
              </span>
            </button>
            {signatureVerificationResult && (
              <span
                className={`text-[10px] font-semibold font-mono ${
                  signatureVerificationResult.includes("XAVFSIZ")
                    ? "text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200"
                    : "text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200"
                }`}
              >
                {signatureVerificationResult}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Editor representation */}
      <div className="flex-1 p-3 bg-slate-950 overflow-auto font-mono text-[11px] leading-relaxed text-slate-300 relative min-h-[280px]">
        <div className="absolute right-3 top-2 text-[10px] bg-slate-800 px-2 py-0.5 rounded text-emerald-400 font-semibold border border-slate-700/50">
          {curr.lang}
        </div>
        <pre className="whitespace-pre">{curr.code}</pre>
      </div>
    </div>
  );
};
