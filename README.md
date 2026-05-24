---

## 📂 Comprehensive System Directory & File Map

To navigate the enterprise infrastructure of **NavbatCore**, refer to the architectural layout mapped below:
 ├── prisma/
│   └── schema.prisma                # Multi-tenant PostgreSQL configurations (Hot & Cold schemas)
├── src/
│   ├── app/                         # Next.js 14 App Router (Strict uz-UZ Localization)
│   │   ├── layout.tsx               # Global server shell, viewport metadata, and Tashkent TZ anchor
│   │   ├── page.tsx                 # Public Clinic Search Portal (SSR, optimized for Google SEO)
│   │   ├── c/[slug]/page.tsx        # Department Booking Portal with interactive severity selection
│   │   ├── t/[code]/page.tsx        # Anonymous Live Ticket Tracker (Zero-drift Client Ticker takeover)
│   │   └── dashboard/               # 4-Tier RBAC Dashboard (RoleSwitcher + Scoped persona views)
│   ├── components/
│   │   └── dashboard/
│   │       ├── DashboardShell.tsx   # Client-side tab state and view filter orchestrator
│   │       ├── DepartmentTable.tsx  # The 6-column enterprise data grid in pure Uzbek
│   │       ├── StatsStrip.tsx       # 4 live KPI telemetry tiles (Active queues, SLA breach alerts)
│   │       ├── ElapsedTime.tsx      # Hydration-safe live timer computing active consult deltas
│   │       ├── SlaCountdown.tsx     # Dr.-specific visual SLA depletion meter
│   │       ├── SeverityBadge.tsx    # Dynamic color pills for triage sorting (Yengil/O'rta/Og'ir)
│   │       └── StatusBadge.tsx      # Strict unified queue phase tags (KUTMOQDA → KELMADI)
│   ├── lib/
│   │   ├── triage.ts                # Severity metrics calculation matrix (15m / 25m / 45m rules)
│   │   ├── format.ts                # Deterministic Intl formatters locked to Asia/Tashkent
│   │   ├── audit.ts                 # Cryptographic HMAC-SHA256 signature chain verification engine
│   │   └── crypto.ts                # AES-256-GCM envelope encryption helpers for Cold Storage
│   ├── schemas/
│   │   └── ticket.ts                # Unified Zod validation contracts and cross-layer state machines
│   └── workers/
│       └── retention.worker.ts      # Distributed Redis-locked Cron worker running daily at 3 AM
├── .env.example                     # Reference environmental configuration schema containing AUDIT_HMAC_SECRET
├── docker-compose.yml               # Container specs orchestration for local PostgreSQL and Redis nodes
└── package.json                     # System dependencies registry


---

## 🔒 Security, Integrity, and Hydration Mechanics

### Dynamic SLA Countdown Verification
Every active transaction assigned to a `DoctorView` or monitored by a `ClinicAdminView` initiates a dynamic SLA countdown. If a doctor exceeds the designated `slaThresholdSec` assigned to that specific severity matrix tier, the system automatically registers an `SLA_BREACH_DETECTED` mutation event, triggers a live alert in the administrator's dashboard terminal, and appends a flag to the cryptographic audit record.

### Prevention of Concurrent Queue Collisions
To eliminate potential double-booking or slot race-conditions across multi-terminal registration counters, all receptionist state alterations (such as `Chaqirish` or `Favqulodda bemor qo'shish`) utilize atomic database actions encapsulated within a single transactional execution block:
```typescript
// Enforced backend runtime pattern
await prisma.$transaction(async (tx) => {
  const nextInLine = await tx.hotTicket.findFirst({
    where: { departmentId, status: "KUTMOQDA" },
    orderBy: { createdAt: "asc" },
  });
  // Execute isolated state mutations immediately to lock row indexes safely
});
