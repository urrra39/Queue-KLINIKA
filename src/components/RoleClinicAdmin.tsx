import React, { useState } from "react";
import {
  Network,
  Archive,
  AlertTriangle,
  Play,
  LayoutList,
  Layers,
  CheckCircle,
  Terminal,
  ActivitySquare
} from "lucide-react";
import { HotTicket } from "../types";
import { DEPARTMENTS } from "../utils/navbatUtils";

interface RoleClinicAdminProps {
  tickets: HotTicket[];
  onTriggerColdStorage: () => void;
  isArchiving: boolean;
  archiveLogs: string[];
  archivedCount: number;
}

export const RoleClinicAdmin: React.FC<RoleClinicAdminProps> = ({
  tickets,
  onTriggerColdStorage,
  isArchiving,
  archiveLogs,
  archivedCount,
}) => {
  const departmentStats = DEPARTMENTS.map((dept) => {
    const deptTickets = tickets.filter(
      (t) => t.department === dept.name && t.status !== "Arxivlangan",
    );
    const waiting = deptTickets.filter((t) => t.status === "Kutmoqda").length;
    const active = deptTickets.filter((t) => t.status === "Qabulda").length;
    const completed = deptTickets.filter(
      (t) => t.status === "Tugatilgan",
    ).length;

    const slaViolations = deptTickets.filter((t) => {
      if (t.status === "Tugatilgan") return false;
      const elapsedMin = (Date.now() - new Date(t.createdAt).getTime()) / 60000;
      return elapsedMin > t.slaLimitMinutes;
    }).length;

    return { ...dept, waiting, active, completed, slaViolations };
  });

  const totalSlaViolations = departmentStats.reduce(
    (acc, d) => acc + d.slaViolations,
    0,
  );

  const violatedTicketsList = tickets.filter((t) => {
    if (t.status === "Tugatilgan" || t.status === "Arxivlangan") return false;
    const elapsedMin = (Date.now() - new Date(t.createdAt).getTime()) / 60000;
    return elapsedMin > t.slaLimitMinutes;
  });

  return (
    <div className="space-y-6" id="clinic-admin-container">
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        id="clinic-admin-summary"
      >
        {[
          {
            label: "Klinika Bo'limlari",
            val: `${DEPARTMENTS.length}`,
            sub: "Faol departamentlar",
            icon: Network,
            color: "slate",
            metric: "TIZIM_FAOL"
          },
          {
            label: "SLA Kechikishlari",
            val: `${totalSlaViolations}`,
            sub: "Buzilgan muddatlar",
            icon: AlertTriangle,
            color: totalSlaViolations > 0 ? "rose" : "emerald",
            metric: "SLA_LIMIT"
          },
          {
            label: "Arxiv Kapasiteti",
            val: `${archivedCount}`,
            sub: "Kriptolangan AES yozuvlar",
            icon: Archive,
            color: "indigo",
            metric: "SECURE_STORAGE"
          },
        ].map((s, i) => (
          <div
            key={i}
            className={`bg-white border rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-shadow ${s.color === "rose" ? "border-rose-200" : "border-slate-200"}`}
          >
             <div className={`px-5 py-4 ${s.color === "rose" ? "bg-rose-50/30" : "bg-white"} flex items-center justify-between`}>
               <div>
                 <span
                   className={`text-[10px] font-bold uppercase tracking-widest block mb-2 ${s.color === "rose" ? "text-rose-600" : "text-slate-500"}`}
                 >
                   {s.label}
                 </span>
                 <div className="flex items-baseline space-x-2">
                   <span
                     className={`text-3xl font-black font-sans tracking-tight block ${s.color === "rose" ? "text-rose-700" : "text-slate-900"}`}
                   >
                     {s.val}
                   </span>
                   <span className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-widest">{s.metric}</span>
                 </div>
               </div>
               <div
                 className={`p-3.5 rounded-2xl ${s.color === 'rose' ? 'bg-rose-100 text-rose-600' : s.color === 'emerald' ? 'bg-emerald-100 text-emerald-600' : s.color === 'indigo' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-600'} ${s.color === "rose" ? "animate-pulse" : ""}`}
               >
                 <s.icon className="w-6 h-6" />
               </div>
             </div>
             <div className={`px-5 py-2.5 text-[11px] font-medium border-t ${s.color === 'rose' ? 'bg-rose-100/50 border-rose-100 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                {s.sub}
             </div>
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
        id="clinic-admin-grid"
      >
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
             
            <div className="bg-slate-800 px-5 py-4 border-b border-slate-900 flex justify-between items-center">
              <h3 className="font-bold text-white text-sm flex items-center space-x-2">
                <ActivitySquare className="w-4 h-4 text-emerald-400" />
                <span>Departamentlar Yuklamasi (Triage)</span>
              </h3>
              <span className="bg-slate-700 text-slate-300 text-[9px] uppercase font-mono px-2 py-0.5 rounded border border-slate-600">Jonli rejim</span>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="clinic-dept-grid">
                {departmentStats.map((dept) => (
                  <div
                    key={dept.id}
                    className="p-4 border border-slate-200 rounded-xl bg-slate-50 hover:bg-white hover:border-slate-300 transition-all shadow-3xs group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                      <span className="font-bold text-slate-800 text-sm tracking-tight">
                        {dept.name}
                      </span>
                      <span className="text-[9px] font-mono bg-white border border-slate-200 text-slate-600 px-2 py-1 rounded font-bold uppercase tracking-widest shadow-3xs">
                        {dept.code} ({dept.activeDoctors})
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex flex-col items-center">
                        <span className="text-slate-400 text-[9px] font-bold uppercase tracking-widest mb-1.5">
                          Kutmoqda
                        </span>
                        <span className="text-slate-800 text-lg font-black font-mono">
                          {dept.waiting}
                        </span>
                      </div>
                      <div className="bg-white border-2 border-emerald-500/20 rounded-lg p-2.5 flex flex-col items-center shadow-[0_0_15px_rgba(16,185,129,0.05)]">
                        <span className="text-emerald-600 text-[9px] font-bold uppercase tracking-widest mb-1.5">
                          Qabulda
                        </span>
                        <span className="text-emerald-700 text-lg font-black font-mono">
                          {dept.active}
                        </span>
                      </div>
                      <div className="bg-slate-100 border border-slate-200 rounded-lg p-2.5 flex flex-col items-center">
                        <span className="text-slate-400 text-[9px] font-bold uppercase tracking-widest mb-1.5">
                          Tamom
                        </span>
                        <span className="text-slate-500 text-lg font-black font-mono">
                          {dept.completed}
                        </span>
                      </div>
                    </div>

                    {dept.slaViolations > 0 && (
                      <div className="mt-4 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-md flex items-center space-x-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>SLA buzilishi qayd etildi: <strong>{dept.slaViolations}</strong></span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="bg-rose-50 border-b border-rose-100 px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-rose-900 text-sm flex items-center space-x-2">
                <Layers className="w-4 h-4 text-rose-600" />
                <span>SLA Buzilish Monitori</span>
              </h3>
              <span className="bg-rose-200/50 text-rose-700 text-[9px] uppercase font-mono px-2 py-0.5 rounded font-bold border border-rose-200">{violatedTicketsList.length} ta yozuv</span>
            </div>

            <div className="p-5">
              {violatedTicketsList.length === 0 ? (
                <div className="py-10 border-2 border-dashed border-emerald-100 rounded-xl bg-emerald-50/30 text-center flex flex-col items-center">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-3">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
                    SLA holati barqaror
                  </span>
                  <p className="text-[11px] text-emerald-600/70 mt-1">Barcha mijozlar belgilangan vaqt reglamentida o'tmoqda.</p>
                </div>
              ) : (
                <div className="space-y-3" id="sla-violated-list">
                  {violatedTicketsList.map((ticket) => {
                    const elapsedMin = Math.round(
                      (Date.now() - new Date(ticket.createdAt).getTime()) / 60000,
                    );
                    return (
                      <div
                        key={ticket.id}
                        className="p-4 border border-rose-200 bg-white rounded-xl flex items-center justify-between shadow-3xs"
                      >
                        <div>
                          <div className="flex items-center space-x-3 mb-1.5">
                            <span className="font-mono bg-rose-100 text-rose-800 px-2 py-1 rounded text-[11px] font-bold border border-rose-200">
                              {ticket.ticketNumber}
                            </span>
                            <span className="font-bold text-slate-800 text-sm">
                              {ticket.fullName}
                            </span>
                          </div>
                          <div className="flex items-center font-mono text-[10px] text-slate-500 font-medium">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded mr-2 border border-slate-200">{ticket.department}</span>
                            <span>Limit: <strong className="text-slate-700">{ticket.slaLimitMinutes}m</strong></span>
                            <span className="mx-2 text-slate-300">/</span>
                            <span>Amalda: <strong className="text-rose-600 font-bold bg-rose-50 px-1 py-0 rounded">{elapsedMin}m</strong></span>
                          </div>
                        </div>
                        <span className="text-[9px] uppercase tracking-widest bg-rose-600 text-white font-bold px-3 py-1.5 rounded disabled animate-pulse shadow-md shadow-rose-600/20">
                          CRITICAL
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-6 sticky top-6">
          <div className="bg-[#0f1115] border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col font-mono relative">
            
            <div className="absolute top-0 right-0 p-4 opacity-10">
               <Archive className="w-24 h-24 text-indigo-500" />
            </div>

            <div className="p-5 border-b border-white/5 relative z-10 flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-sm flex items-center space-x-2">
                    <Terminal className="w-4 h-4 text-indigo-400" />
                    <span>Archival Daemon (CronTab)</span>
                  </h3>
                   <span className="text-[10px] text-indigo-400 font-semibold mt-1 block">Scheduled: 03:00 AM (UZT)</span>
                </div>
                <button
                  onClick={onTriggerColdStorage}
                  disabled={isArchiving}
                  className="bg-indigo-600/20 border border-indigo-500 hover:bg-indigo-600/40 disabled:bg-slate-800 disabled:border-slate-700 text-indigo-100 py-1.5 px-4 text-[10px] font-bold uppercase tracking-widest rounded transition-all flex items-center space-x-2 shadow-[0_0_15px_rgba(79,70,229,0.2)]"
                >
                  <Play
                    className={`w-3.5 h-3.5 ${isArchiving ? "animate-pulse" : "fill-current"}`}
                  />
                  <span>{isArchiving ? "EXECUTING..." : "FORCED START"}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans mt-2">
                Bu jarayon "Hot-Ticket" bazasidagi bajarilgan vazifalarni tozalash (DELETE) va <strong className="text-slate-300">AES-256-GCM</strong> protokoli yordamida "Cold Archive" tuzulmasiga o'tkazish vazifasini yuritadi.
              </p>
            </div>

            <div className="bg-black/50 p-4 text-[11px] h-80 overflow-y-auto flex flex-col space-y-1.5 custom-scrollbar relative z-10">
              {archiveLogs.length === 0 ? (
                <div className="text-slate-600 font-bold h-full flex flex-col items-center justify-center space-y-2 uppercase tracking-wide">
                  <span>ROOT_DAEMON_SLEEPING</span>
                </div>
              ) : (
                archiveLogs.map((log, idx) => (
                  <div
                    key={idx}
                    className={`leading-relaxed ${
                      log.includes("XATO") || log.includes("BUZILISH")
                        ? "text-rose-500"
                        : log.includes("MUVAFFAQIYAT") || log.includes("TASDIQLANDI")
                          ? "text-indigo-400 font-bold"
                          : log.includes("AAD")
                            ? "text-teal-400"
                            : "text-emerald-500/80"
                    }`}
                  >
                    <span className="text-slate-600 mr-2 select-none">$</span>
                    {log}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
