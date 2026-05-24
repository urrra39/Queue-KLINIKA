import React from "react";
import {
  Shield,
  Database,
  LayoutGrid,
  Activity,
  ActivitySquare,
  CheckCircle,
  Network,
  ShieldCheck,
} from "lucide-react";
import { AuditLog, HotTicket } from "../types";

interface RoleSuperAdminProps {
  tickets: HotTicket[];
  auditLogs: AuditLog[];
  selectedClinic: string;
  onVerifySignatures: () => void;
  isVerifyingSignatures: boolean;
  signatureVerificationResult: string | null;
}

export const RoleSuperAdmin: React.FC<RoleSuperAdminProps> = ({
  tickets,
  auditLogs,
  selectedClinic,
  onVerifySignatures,
  isVerifyingSignatures,
  signatureVerificationResult,
}) => {
  const totalClinicsCount = 2;
  const totalDoctorsCount = 18;
  const activeBoshCount = tickets.filter(
    (t) => t.clinicId === "akfa-bosh-bino" && t.status !== "Arxivlangan",
  ).length;
  const activeSergeliCount = tickets.filter(
    (t) => t.clinicId === "akfa-sergeli-filiali" && t.status !== "Arxivlangan",
  ).length;

  return (
    <div className="space-y-6" id="super-admin-root">
      {/* High-level Global Stats */}
      <div
        className="grid grid-cols-1 md:grid-cols-4 gap-6"
        id="super-admin-stats"
      >
        {[
          {
            label: "Tarmoq Klinikalar",
            val: `${totalClinicsCount}`,
            sub: "Faol izolyatsiyalangan tugunlar",
            icon: LayoutGrid,
            color: "emerald",
            dark: false,
            metric: "TUGUN_FAOL"
          },
          {
            label: "Muolaja Shifokorlari",
            val: `${totalDoctorsCount}`,
            sub: "Joriy ulanishlar sessiyasi",
            icon: Activity,
            color: "indigo",
            dark: false,
            metric: "LIVE_USERS"
          },
          {
            label: "Faol Navbat Qaydlari",
            val: `${tickets.filter((t) => t.status !== "Arxivlangan" && t.status !== "Tugatilgan").length}`,
            sub: `A: ${activeBoshCount} | B: ${activeSergeliCount}`,
            icon: Database,
            color: "amber",
            dark: false,
            metric: "HOT_TICKETS"
          },
          {
            label: "SLA Muvofiqlik indeksi",
            val: "97.4%",
            sub: "Yuqori reyting kafolatlangan",
            icon: ShieldCheck,
            color: "teal",
            dark: true,
            metric: "STABLE"
          },
        ].map((s, i) => (
          <div
            key={i}
            className={`rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-shadow ${s.dark ? "bg-[#0f1115] border border-slate-800 text-white" : "bg-white border border-slate-200"}`}
          >
            <div className={`px-5 py-4 flex items-center justify-between`}>
              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest block mb-2 ${s.dark ? "text-slate-400" : "text-slate-500"}`}
                >
                  {s.label}
                </span>
                <div className="flex items-baseline space-x-2">
                  <span className={`text-3xl font-black font-sans tracking-tight block ${s.dark ? "text-white" : "text-slate-900"}`}>
                    {s.val}
                  </span>
                  <span className={`text-[10px] uppercase font-bold font-mono tracking-widest ${s.dark ? "text-teal-400" : "text-slate-400"}`}>{s.metric}</span>
                </div>
              </div>
              <div
                className={`p-3.5 rounded-2xl ${s.dark ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 shadow-[0_0_15px_rgba(20,184,166,0.15)]" : `bg-${s.color}-100 text-${s.color}-600`}`}
              >
                <s.icon className="w-6 h-6" />
              </div>
            </div>
             <div className={`px-5 py-2.5 text-[11px] font-medium border-t ${s.dark ? 'bg-white/5 border-white/5 text-slate-400' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                {s.sub}
             </div>
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-1 xl:grid-cols-3 gap-6"
        id="super-admin-sections"
      >
        {/* Tenant Structure Monitor */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col h-full xl:col-span-1">
          <div className="bg-slate-800 px-5 py-4 border-b border-slate-900 flex justify-between items-center">
            <h3 className="font-bold text-white text-sm flex items-center space-x-2">
              <Network className="w-4 h-4 text-emerald-400" />
              <span>Multi-Tenant DB Izolat</span>
            </h3>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] uppercase font-mono px-2 py-0.5 rounded font-bold shadow-[0_0_10px_rgba(16,185,129,0.1)]">ACTIVE</span>
          </div>

          <div className="p-5 space-y-4 flex-1">
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 hover:bg-white hover:border-slate-300 transition-colors shadow-3xs flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className="font-bold text-sm text-slate-800">
                  A-Bosh (Asosiy Bino)
                </span>
                <span className="text-[9px] font-mono font-bold bg-white border border-slate-200 text-slate-500 px-2 py-1 rounded shadow-3xs">
                  akfa-bosh-bino
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px] font-mono">
                <div className="bg-white p-2 rounded border border-slate-100 shadow-3xs">
                  <span className="text-slate-400 block mb-1 font-sans font-bold uppercase text-[9px] tracking-wider">
                    PostgreSQL Obyekti
                  </span>
                  <strong className="text-slate-800">
                    schema=tenant_akfa_main
                  </strong>
                </div>
                <div className="bg-white p-2 rounded border border-emerald-100 shadow-3xs">
                   <span className="text-slate-400 block mb-1 font-sans font-bold uppercase text-[9px] tracking-wider">
                    Redis Kesh/PubSub
                  </span>
                  <strong className="text-emerald-600 block">Mutex (Active)</strong>
                </div>
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 hover:bg-white hover:border-slate-300 transition-colors shadow-3xs flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className="font-bold text-sm text-slate-800">
                  B-Filial (Sergeli Tarmog'i)
                </span>
                <span className="text-[9px] font-mono font-bold bg-white border border-slate-200 text-slate-500 px-2 py-1 rounded shadow-3xs">
                  akfa-sergeli-filiali
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px] font-mono">
                 <div className="bg-white p-2 rounded border border-slate-100 shadow-3xs">
                  <span className="text-slate-400 block mb-1 font-sans font-bold uppercase text-[9px] tracking-wider">
                    PostgreSQL Obyekti
                  </span>
                  <strong className="text-slate-800">
                    schema=tenant_sergeli
                  </strong>
                </div>
                <div className="bg-white p-2 rounded border border-emerald-100 shadow-3xs">
                   <span className="text-slate-400 block mb-1 font-sans font-bold uppercase text-[9px] tracking-wider">
                    Redis Kesh/PubSub
                  </span>
                  <strong className="text-emerald-600 block">Mutex (Active)</strong>
                </div>
              </div>
            </div>
            
            <div className="mt-2 text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3 font-medium flex items-start space-x-2">
                 <Shield className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                 <span>Har bir bino alohida ma'lumotlar bazasi sxemasida ishlaydi (Tenant Data Isolation qoidalariga asosan).</span>
            </div>
          </div>
        </div>

        {/* Audit Trail Cryptographic Validation panel */}
        <div className="bg-[#0f1115] border border-slate-800 rounded-xl shadow-2xl overflow-hidden xl:col-span-2 flex flex-col text-slate-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 bg-white/5 px-6 py-5 gap-4">
            <div>
              <h3 className="font-bold text-white text-base flex items-center space-x-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                <span>Kriptografik Audit Trail Monitori</span>
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-bold flex items-center space-x-1.5 font-mono">
                <span>Algo=HMAC-SHA256</span>
                <span className="text-slate-600">|</span>
                <span>Mode=AES_Immutable</span>
              </p>
            </div>

            <button
              onClick={onVerifySignatures}
              disabled={isVerifyingSignatures}
              className="text-[11px] uppercase tracking-widest bg-emerald-600/20 border border-emerald-500/50 hover:bg-emerald-600/40 text-emerald-300 font-bold py-2.5 px-5 rounded-lg shadow-[0_0_20px_rgba(52,211,153,0.15)] transition-all flex items-center space-x-2"
            >
              <ShieldCheck
                className={`w-4 h-4 ${isVerifyingSignatures ? "animate-pulse" : ""}`}
              />
              <span>
                {isVerifyingSignatures
                  ? "SIGNATURE VERIFICATION..."
                  : "RUN CHAIN VERIFICATION"}
              </span>
            </button>
          </div>

          <div className="p-6 flex-1 flex flex-col">
             {signatureVerificationResult && (
               <div
                 className={`mb-5 p-4 rounded-xl text-[11px] font-mono font-bold border flex items-center space-x-2 shadow-xs ${
                   signatureVerificationResult.includes("XAVFSIZ") ||
                   signatureVerificationResult.includes("TASDIQ")
                     ? "bg-emerald-950 text-emerald-400 border-emerald-900/80 shadow-[0_0_15px_rgba(52,211,153,0.05)]"
                     : "bg-rose-950 text-rose-400 border-rose-900/80 shadow-[0_0_15px_rgba(244,63,94,0.1)]"
                 }`}
               >
                 {signatureVerificationResult}
               </div>
             )}
   
             <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar relative">
               <div className="absolute left-[13px] top-0 bottom-0 w-px bg-slate-800 z-0" />
   
               {auditLogs
                 .slice()
                 .reverse()
                 .map((log) => (
                   <div key={log.id} className="relative z-10 pl-8 group">
                     <div className="absolute left-[9px] top-5 w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(52,211,153,0.5)] group-hover:scale-125 transition-transform" />
   
                     <div className="bg-white/5 border border-white/5 hover:bg-white/10 p-4 rounded-xl text-xs hover:border-slate-700 transition-all font-mono">
                       <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-3">
                         <span className="bg-slate-950 px-2.5 py-1 rounded border border-slate-800 text-emerald-400 font-bold uppercase tracking-widest text-[10px]">
                           SYS_LOG [{String(log.id).padStart(4, "0")}]
                         </span>
                         <span className="text-slate-500 text-[10px] bg-slate-900/50 px-2 py-1 rounded">
                           {new Date(log.timestamp).toLocaleTimeString("uz-UZ")}
                         </span>
                       </div>
   
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3 text-[11px]">
                         <div className="flex flex-col space-y-1 bg-black/20 p-2.5 rounded-lg border border-white/5">
                           <span className="text-slate-500 uppercase text-[9px] font-bold tracking-widest font-sans">
                             Operator_ID
                           </span>
                           <span className="text-indigo-400 font-bold">
                             {log.operator}
                           </span>
                         </div>
                         <div className="flex flex-col space-y-1 bg-black/20 p-2.5 rounded-lg border border-white/5">
                           <span className="text-slate-500 uppercase text-[9px] font-bold tracking-widest font-sans">
                             Payload_Data
                           </span>
                           <span
                             className="text-slate-300 font-semibold"
                             title={log.payload}
                           >
                             {log.payload.length > 50 ? log.payload.substring(0, 50) + "..." : log.payload}
                           </span>
                         </div>
                       </div>
   
                       <div className="bg-black/40 rounded-lg p-3 border border-indigo-500/20 text-[10px]">
                         <div className="flex flex-col gap-2">
                           <div className="flex items-center gap-3 text-slate-500">
                             <span className="shrink-0 w-20 uppercase font-bold text-slate-600 tracking-wider">
                               Prev Hash:
                             </span>
                             <code className="select-all opacity-60 bg-slate-900/80 px-2 py-1 rounded block w-full truncate border border-slate-800">
                               {log.previousHash}
                             </code>
                           </div>
                           <div className="flex items-center gap-3">
                             <span className="shrink-0 w-20 uppercase font-bold text-emerald-600/80 tracking-wider">
                               Curr Hash:
                             </span>
                             <code className="select-all text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded block w-full truncate border border-emerald-900/50 shadow-[0_0_10px_rgba(52,211,153,0.05)]">
                               {log.hash}
                             </code>
                           </div>
                         </div>
                       </div>
                     </div>
                   </div>
                 ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
