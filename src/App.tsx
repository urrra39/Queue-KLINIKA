import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Clock, 
  ShieldCheck, 
  FileCode2,
  LayoutDashboard,
  Building,
  Users,
  Activity,
  HeartPulse,
  ActivitySquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { HotTicket, AuditLog, SeverityType, UserRole } from './types';
import { 
  DEPARTMENTS, 
  INITIAL_TICKETS, 
  INITIAL_AUDIT_LOGS, 
  getSlaLimitMinutes, 
  calculateETA, 
  calculateHmacSha256, 
  encryptTicketAesGcm 
} from './utils/navbatUtils';

import { RoleSuperAdmin } from './components/RoleSuperAdmin';
import { RoleClinicAdmin } from './components/RoleClinicAdmin';
import { RoleReceptionist } from './components/RoleReceptionist';
import { RoleDoctor } from './components/RoleDoctor';
import { CodeViewer } from './components/CodeViewer';

export default function App() {
  const [tickets, setTickets] = useState<HotTicket[]>(INITIAL_TICKETS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  
  const [selectedClinic, setSelectedClinic] = useState<string>('akfa-bosh-bino');
  const [selectedRole, setSelectedRole] = useState<UserRole>('Receptionist');
  
  const [showCodeExplorer, setShowCodeExplorer] = useState<boolean>(false);

  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [archiveLogs, setArchiveLogs] = useState<string[]>([]);
  const [archivedCount, setArchivedCount] = useState<number>(142);

  const [isVerifyingSignatures, setIsVerifyingSignatures] = useState<boolean>(false);
  const [signatureVerificationResult, setSignatureVerificationResult] = useState<string | null>(null);

  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Tashkent',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      };
      setTimeStr(new Intl.DateTimeFormat('uz-UZ', options).format(new Date()));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTickets((prevTickets) =>
        prevTickets.map((t) => {
          if (t.status === 'Qabulda') {
            return { ...t, elapsedSeconds: t.elapsedSeconds + 1 };
          }
          return t;
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAddTicket = (fullName: string, department: string, severity: SeverityType) => {
    const deptConfig = DEPARTMENTS.find(d => d.name === department) || DEPARTMENTS[0];
    const deptTickets = tickets.filter(t => t.department === department);
    let maxNum = 100;
    deptTickets.forEach(t => {
      const num = parseInt(t.ticketNumber.split('-')[1]);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    });
    const nextTicketNumber = `${deptConfig.code}-${maxNum + 1}`;

    const currentQueueLength = tickets.filter(
      t => t.department === department && t.status === 'Kutmoqda' && t.clinicId === selectedClinic
    ).length;

    const eta = calculateETA(currentQueueLength, severity, deptConfig.avgConsultationTime);
    const slaLimit = getSlaLimitMinutes(severity);

    const newTicket: HotTicket = {
      id: `t-${Date.now()}`,
      ticketNumber: nextTicketNumber,
      fullName,
      department,
      severity,
      status: 'Kutmoqda',
      etaMinutes: eta,
      createdAt: new Date().toISOString(),
      clinicId: selectedClinic,
      slaLimitMinutes: slaLimit,
      elapsedSeconds: 0
    };

    const payloadStr = `Bilan yaratildi ${nextTicketNumber} (Mijoz: ${fullName}, Triage: ${severity})`;
    const lastLog = auditLogs[auditLogs.length - 1];
    const previousHash = lastLog ? lastLog.hash : '0000000000000000000000000000000000000000000000000000000000000000';
    const currentHash = calculateHmacSha256(payloadStr, previousHash);

    const newAuditLog: AuditLog = {
      id: auditLogs.length + 1,
      timestamp: new Date().toISOString(),
      action: 'YANGI_BEMOR',
      operator: `qabulchi_${selectedClinic === 'akfa-bosh-bino' ? 'main' : 'sergeli'}`,
      tenantId: selectedClinic,
      ticketId: newTicket.id,
      payload: payloadStr,
      previousHash,
      hash: currentHash
    };

    setTickets(prev => [...prev, newTicket]);
    setAuditLogs(prev => [...prev, newAuditLog]);
  };

  const handleCallTicket = (ticketId: string) => {
    const updatedTickets = tickets.map((t) => 
      t.id === ticketId ? { ...t, calledAt: new Date().toISOString() } : t
    );

    const targetTicket = tickets.find(t => t.id === ticketId);
    if (!targetTicket) return;

    const payloadStr = `Bemor chaqirildi: ${targetTicket.ticketNumber}`;
    const lastLog = auditLogs[auditLogs.length - 1];
    const previousHash = lastLog ? lastLog.hash : '0000000000000000000000000000000000000000000000000000000000000000';
    const currentHash = calculateHmacSha256(payloadStr, previousHash);

    const newAuditLog: AuditLog = {
      id: auditLogs.length + 1,
      timestamp: new Date().toISOString(),
      action: 'BEMORNI_CHAQIRISH',
      operator: 'qabul_markazi',
      tenantId: selectedClinic,
      ticketId,
      payload: payloadStr,
      previousHash,
      hash: currentHash
    };

    setTickets(updatedTickets);
    setAuditLogs(prev => [...prev, newAuditLog]);
  };

  const handleStartConsult = (ticketId: string) => {
    const targetTicket = tickets.find(t => t.id === ticketId);
    if (!targetTicket) return;

    const updatedTickets = tickets.map((t) => {
      if (t.department === targetTicket.department && t.status === 'Qabulda') {
        return { ...t, status: 'Tugatilgan' as const, completedAt: new Date().toISOString() };
      }
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'Qabulda' as const,
          startedAt: new Date().toISOString(),
          calledAt: t.calledAt || new Date().toISOString(),
          elapsedSeconds: 0
        };
      }
      return t;
    });

    const payloadStr = `Konsultatsiya boshlandi: ${targetTicket.ticketNumber}`;
    const lastLog = auditLogs[auditLogs.length - 1];
    const previousHash = lastLog ? lastLog.hash : '0000000000000000000000000000000000000000000000000000000000000000';
    const currentHash = calculateHmacSha256(payloadStr, previousHash);

    const newAuditLog: AuditLog = {
      id: auditLogs.length + 1,
      timestamp: new Date().toISOString(),
      action: 'QABUL_BOSHLANDI',
      operator: `shifokor_${targetTicket.department.toLowerCase()}`,
      tenantId: selectedClinic,
      ticketId,
      payload: payloadStr,
      previousHash,
      hash: currentHash
    };

    setTickets(updatedTickets);
    setAuditLogs(prev => [...prev, newAuditLog]);
  };

  const handleCompleteTicket = (ticketId: string) => {
    const targetTicket = tickets.find(t => t.id === ticketId);
    if (!targetTicket) return;

    const updatedTickets = tickets.map((t) => 
      t.id === ticketId ? { ...t, status: 'Tugatilgan' as const, completedAt: new Date().toISOString() } : t
    );

    const payloadStr = `Konsultatsiya yakunlandi: ${targetTicket.ticketNumber}`;
    const lastLog = auditLogs[auditLogs.length - 1];
    const previousHash = lastLog ? lastLog.hash : '0000000000000000000000000000000000000000000000000000000000000000';
    const currentHash = calculateHmacSha256(payloadStr, previousHash);

    const newAuditLog: AuditLog = {
      id: auditLogs.length + 1,
      timestamp: new Date().toISOString(),
      action: 'QABUL_YAKUNLANDI',
      operator: `shifokor_${targetTicket.department.toLowerCase()}`,
      tenantId: selectedClinic,
      ticketId,
      payload: payloadStr,
      previousHash,
      hash: currentHash
    };

    setTickets(updatedTickets);
    setAuditLogs(prev => [...prev, newAuditLog]);
  };

  const handleTriggerColdStorage = () => {
    if (isArchiving) return;
    setIsArchiving(true);
    setArchiveLogs([]);
    const terminalTickets = tickets.filter(t => t.status === 'Tugatilgan');
    
    let step = 0;
    const appendLog = (msg: string) => setArchiveLogs(prev => [...prev, `[${new Date().toLocaleTimeString('uz-UZ')}] ${msg}`]);

    const runSim = () => {
      if (step === 0) {
        appendLog("NavbatCore Cold-Storage Cron [3:00 AM UZT] ishga tushirildi...");
      } else if (step === 1) {
        appendLog(`Skanerlash... ${terminalTickets.length} ta tugatilgan yozuv topildi.`);
        if (terminalTickets.length === 0) {
          appendLog("MUVAFFAQIYAT: Arxivlash jarayoni tugatildi.");
          setIsArchiving(false);
          return;
        }
      } else if (step === 2) {
        appendLog(`AES-256-GCM shifrlash boshlandi. Prisma $transaction ochildi.`);
      } else if (step === 3) {
        terminalTickets.forEach(t => {
          const enc = encryptTicketAesGcm(t);
          appendLog(`✓ SECURE: ${t.ticketNumber} -> AAD[${enc.aad}]`);
        });
      } else if (step === 4) {
        appendLog("DBSync: Yozuvlar ColdTicketArchive jadvaliga ko'chirildi.");
      } else if (step === 5) {
        appendLog("DBSync: HotTicket jadvalini tozalash (DELETE form hot node).");
      } else if (step === 6) {
        setTickets(prev => prev.map(t => t.status === 'Tugatilgan' ? { ...t, status: 'Arxivlangan' as const } : t));
        setArchivedCount(prev => prev + terminalTickets.length);
        appendLog(`MUVAFFAQIYAT: ${terminalTickets.length} ta obyekt kripto-arxivga olindi. Tizim toza.`);
        setIsArchiving(false);
        return;
      }
      step++;
      setTimeout(runSim, 600);
    };
    runSim();
  };

  const handleVerifySignatures = () => {
    setIsVerifyingSignatures(true);
    setSignatureVerificationResult(null);

    setTimeout(() => {
      let isValid = true;
      let errorIndex = -1;
      for (let i = 0; i < auditLogs.length; i++) {
        const cur = auditLogs[i];
        if (i > 0 && cur.previousHash !== auditLogs[i - 1].hash) { isValid = false; errorIndex = i; break; }
        if (i === 0 && cur.previousHash !== '0000000000000000000000000000000000000000000000000000000000000000') { isValid = false; errorIndex = i; break; }
        if (calculateHmacSha256(cur.payload, cur.previousHash) !== cur.hash) { isValid = false; errorIndex = i; break; }
      }
      setIsVerifyingSignatures(false);
      if (isValid) {
        setSignatureVerificationResult(`✅ TASDIQLANDI: ${auditLogs.length}/${auditLogs.length} imzo haqiqiy. Zanjir buzilmagan.`);
      } else {
        setSignatureVerificationResult(`❌ XAVF: Audit zanjirida buzilish! Bo'g'in: LOG #${auditLogs[errorIndex]?.id}`);
      }
    }, 1000);
  };

  const handleTamperLogs = () => {
    if (auditLogs.length === 0) return;
    const mod = [...auditLogs];
    const rIdx = Math.floor(Math.random() * mod.length);
    mod[rIdx] = { ...mod[rIdx], payload: mod[rIdx].payload + " [INJECTED_TAMPER_STRING]" };
    setAuditLogs(mod);
    setSignatureVerificationResult(`⚠️ DIAGNOSTIKA: Log #'${mod[rIdx].id}' dagi ma'lumot ataylab o'zgartirildi. Imzoni tekshiring.`);
  };

  const roles = [
    { id: 'SuperAdmin', label: 'Boshqaruv, Zanjir tekshiruvi', icon: LayoutDashboard },
    { id: 'ClinicAdmin', label: 'Stats, SLA, Cron-Job', icon: Building },
    { id: 'Receptionist', label: "Ro'yxat, Triage, Chaqiruv", icon: Users },
    { id: 'Doctor', label: 'Taymer, Muolaja', icon: HeartPulse }
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans overflow-hidden">
      
      {/* SIDEBAR SYSTEM */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 h-full border-r border-slate-800 z-20 hidden md:flex">
        <div>
          <div className="h-16 flex items-center px-6 bg-slate-950 border-b border-slate-800/80">
            <div className="flex items-center space-x-2">
              <ActivitySquare className="w-6 h-6 text-emerald-500" />
              <span className="text-lg font-bold text-white tracking-wide">NavbatCore<span className="text-emerald-500">™</span></span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-2">Modullar (Iyerarxiya)</div>
            <nav className="space-y-1.5">
              {roles.map((r) => {
                const Icon = r.icon;
                const isActive = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRole(r.id as UserRole)}
                    className={`w-full flex flex-col text-left px-3 py-2.5 rounded-lg transition-all ${
                      isActive ? 'bg-emerald-600/10 border border-emerald-500/30 text-emerald-400' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                      <span className="font-semibold text-sm">{r.id === 'SuperAdmin' ? 'Bosh Administrator' : r.id === 'ClinicAdmin' ? "Klinika Ma'muri" : r.id === 'Receptionist' ? 'Qabulxona (Resepshen)' : 'Shifokor (Terminal)'}</span>
                    </div>
                    <span className="text-[10px] mt-1 pr-1 truncate opacity-70 ml-6">{r.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800/60 text-xs">
           <div className="bg-slate-950 rounded p-3 border border-slate-800">
             <div className="flex items-center space-x-2 mb-2">
               <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
               <span className="font-bold text-slate-200">Tizim Faol</span>
             </div>
             <p className="text-[10px] text-slate-500 mt-1">Multi-Tenant arxitektura: AES arxivlash & xesh audit lentalari integratsiyalangan.</p>
           </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full min-w-0">
        
        {/* TOP HEADER */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-10 shrink-0">
          
          <div className="flex items-center space-x-4">
            <span className="md:hidden font-bold text-slate-900 border-r pr-4">NavbatCore™</span>
            
            {/* Tenant Switcher strictly for robust Clinical feel */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2.5 hidden sm:inline-block">Hudud:</span>
              <select
                value={selectedClinic}
                onChange={(e) => {
                  setSelectedClinic(e.target.value);
                  setSignatureVerificationResult(null);
                }}
                className="bg-white border-none py-1.5 px-3 text-sm font-bold text-slate-800 rounded-md focus:ring-0 focus:outline-hidden appearance-none pr-8 relative cursor-pointer shadow-xs"
                style={{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1em' }}
              >
                <option value="akfa-bosh-bino">Akfa Medline - Bosh Bino</option>
                <option value="akfa-sergeli-filiali">Akfa Medline - Sergeli Filiali</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden lg:flex items-center space-x-2 text-[10px] uppercase font-bold text-slate-500 bg-slate-50 py-1.5 px-3 rounded-md border border-slate-200">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>Postgres & Redis (Mutex) Faol</span>
            </div>

            <div className="flex items-center space-x-1.5 text-slate-700 bg-slate-100 px-3 py-1.5 rounded-md border border-slate-200">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span className="font-mono text-sm leading-none font-bold tracking-tight">{timeStr || '--:--:--'}</span>
            </div>

            <button
              onClick={() => setShowCodeExplorer(!showCodeExplorer)}
              className={`p-2 rounded border transition-colors ${showCodeExplorer ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'}`}
              title="Kripto-Kod va Arxitekturani Ko'rish (Explorer)"
            >
              <FileCode2 className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MAIN CONTAINER */}
        <main className="flex-1 overflow-auto bg-slate-50 p-4 sm:p-6 lg:p-8 flex items-start justify-center">
          <div className={`w-full transition-all duration-300 ease-in-out ${showCodeExplorer ? 'max-w-none grid grid-cols-1 xl:grid-cols-12 gap-8' : 'max-w-6xl mx-auto'}`}>
            
            <div className={`flex flex-col space-y-6 ${showCodeExplorer ? 'xl:col-span-8' : 'w-full'}`}>
              
              {/* Dev Simulation Notice */}
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Ishonchli va Mutlaq O'zgartirilmas Yozuvlar (Immutability)</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                    NavbatCore platformasi har bir kasal holati o'zgarishini oldingi yozuvga HMAC-SHA256 zanjiri orqali bog'lab qayd etadi. Ushbu test hududida loglarni ataylab buzish imkoniyati majvud (Auditorlik testlari uchun).
                  </p>
                </div>
                <button
                  onClick={handleTamperLogs}
                  className="bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold py-2 px-4 rounded-lg text-xs shadow-xs transition-colors shrink-0 whitespace-nowrap"
                >
                  Maxfiy: Log Zanjirini Buzish
                </button>
              </motion.div>

              {/* Role Context Views */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRole}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="w-full"
                >
                  {selectedRole === 'SuperAdmin' && (
                    <RoleSuperAdmin 
                      tickets={tickets} 
                      auditLogs={auditLogs}
                      selectedClinic={selectedClinic}
                      onVerifySignatures={handleVerifySignatures}
                      isVerifyingSignatures={isVerifyingSignatures}
                      signatureVerificationResult={signatureVerificationResult}
                    />
                  )}
                  {selectedRole === 'ClinicAdmin' && (
                    <RoleClinicAdmin 
                      tickets={tickets}
                      onTriggerColdStorage={handleTriggerColdStorage}
                      isArchiving={isArchiving}
                      archiveLogs={archiveLogs}
                      archivedCount={archivedCount}
                    />
                  )}
                  {selectedRole === 'Receptionist' && (
                    <RoleReceptionist 
                      tickets={tickets}
                      onAddTicket={handleAddTicket}
                      onCallTicket={handleCallTicket}
                      onStartConsult={handleStartConsult}
                      onCompleteTicket={handleCompleteTicket}
                      selectedClinic={selectedClinic}
                    />
                  )}
                  {selectedRole === 'Doctor' && (
                    <RoleDoctor 
                      tickets={tickets}
                      onCompleteTicket={handleCompleteTicket}
                      onStartConsult={handleStartConsult}
                      onCallTicket={handleCallTicket}
                      selectedClinic={selectedClinic}
                    />
                  )}
                </motion.div>
              </AnimatePresence>

            </div>

             {/* CODE VIEWER SIDE PANE */}
             {showCodeExplorer && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }} 
                animate={{ opacity: 1, x: 0 }} 
                className="xl:col-span-4 hidden xl:block"
              >
                <div className="sticky top-0 bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden h-[calc(100vh-8rem)]">
                  <div className="h-full">
                     <CodeViewer 
                        onVerifySignatures={handleVerifySignatures}
                        isVerifyingSignatures={isVerifyingSignatures}
                        signatureVerificationResult={signatureVerificationResult}
                      />
                  </div>
                </div>
              </motion.div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}

