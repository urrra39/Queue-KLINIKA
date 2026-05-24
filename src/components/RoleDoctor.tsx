import React, { useState, useEffect } from "react";
import {
  UserCheck,
  CheckSquare,
  Clock,
  Users,
  ShieldAlert,
  Award,
  Activity,
  User,
  HeartPulse
} from "lucide-react";
import { HotTicket } from "../types";

interface RoleDoctorProps {
  tickets: HotTicket[];
  onCompleteTicket: (ticketId: string) => void;
  onStartConsult: (ticketId: string) => void;
  onCallTicket: (ticketId: string) => void;
  selectedClinic: string;
}

export const RoleDoctor: React.FC<RoleDoctorProps> = ({
  tickets,
  onCompleteTicket,
  onStartConsult,
  onCallTicket,
  selectedClinic,
}) => {
  const [selectedDoctorDept, setSelectedDoctorDept] =
    useState<string>("Kardiologiya");

  // Shifokor bo'lim biletlari
  const deptTickets = tickets.filter(
    (t) =>
      t.department === selectedDoctorDept &&
      t.clinicId === selectedClinic &&
      t.status !== "Arxivlangan",
  );

  const waitingQueue = deptTickets.filter((t) => t.status === "Kutmoqda");

  // Qabuldagi (Active) bemor
  const activePatient = deptTickets.find((t) => t.status === "Qabulda");

  // Hydration safe timer state for the current active patient elapsed seconds
  const [elapsed, setElapsed] = useState<number | null>(null);

  useEffect(() => {
    if (activePatient) {
      // Montaj vaqtida boshlang'ich elapsedSeconds dan seed qilib boshlash (Next.js Hydration xatoligining qat'iy oldini oladi)
      setElapsed(activePatient.elapsedSeconds);

      const interval = setInterval(() => {
        setElapsed((prev) =>
          prev !== null ? prev + 1 : activePatient.elapsedSeconds + 1,
        );
      }, 1000);

      return () => clearInterval(interval);
    } else {
      setElapsed(null);
    }
  }, [activePatient]);

  return (
    <div
      className="grid grid-cols-1 xl:grid-cols-12 gap-6"
      id="doctor-workstation-root"
    >
      {/* Central Consultation Terminal with dynamic safe SLA countdown */}
      <div className="xl:col-span-8 space-y-6" id="consultation-terminal">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-slate-800 px-5 py-4 border-b border-slate-900 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center space-x-2">
                  <HeartPulse className="w-4 h-4 text-emerald-400" />
                  <span>Workstation: Konsultatsiya Terminali</span>
                </h3>
                <p className="text-[10px] text-slate-400 mt-1 uppercase font-mono tracking-widest">
                  Doctor: ID_8492 | Xona: #204
                </p>
              </div>

              {/* Department filtering tool simulating multiple doctors choosing their desk */}
              <div
                className="flex bg-slate-900 border border-slate-700 p-1 rounded-lg text-[10px] font-bold uppercase tracking-widest"
                id="doctor-dept-picker"
              >
                {["Kardiologiya", "Pediatriya", "Terapevt"].map((dept) => (
                  <button
                    key={dept}
                    onClick={() => setSelectedDoctorDept(dept)}
                    className={`px-3 py-1.5 rounded transition-all ${
                      selectedDoctorDept === dept
                        ? "bg-slate-700 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    }`}
                  >
                    {dept.substring(0, 4)}.
                  </button>
                ))}
              </div>
            </div>

            {/* CONSULT STATUS CONTAINER */}
            <div className="p-6">
              {activePatient ? (
                <div
                  className="bg-white border-2 border-emerald-500 rounded-xl shadow-lg shadow-emerald-500/10 overflow-hidden"
                  id="active-consult-panel"
                >
                  <div className="bg-emerald-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-100">
                    <div>
                      <span className="text-[10px] font-mono bg-emerald-600 text-white font-bold px-2.5 py-1.5 rounded-lg mr-3 shadow-md shadow-emerald-600/30">
                        {activePatient.ticketNumber}
                      </span>
                      <span className="font-black text-slate-900 text-lg tracking-tight">
                        {activePatient.fullName}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-[10px] uppercase font-bold tracking-widest">
                      <span className="text-slate-400">Holat:</span>
                      <span
                        className={`px-2 py-1 rounded shadow-3xs ${
                          activePatient.severity === "Ogir"
                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                            : activePatient.severity === "Orta"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {activePatient.severity}
                      </span>
                    </div>
                  </div>

                  {/* Hydration Safe SLA Live Timers (Clinical Countdown) */}
                  <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Elapsed Timer */}
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center space-x-4">
                      <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
                        <Clock className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-widest mb-1">
                          Davomiylik (Joriy)
                        </span>
                        <span className="font-mono text-3xl font-black text-slate-800 block leading-none">
                          {elapsed !== null ? (
                            `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`
                          ) : (
                            <span className="text-slate-400 text-lg">
                              SYNC...
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* SLA Countdown Timer */}
                    {(() => {
                      if (elapsed === null) return null;
                      const limitSec = activePatient.slaLimitMinutes * 60;
                      const diffSec = limitSec - elapsed;
                      const isViolated = diffSec < 0;
                      const absDiff = Math.abs(diffSec);

                      return (
                        <div
                          className={`p-4 rounded-xl border flex items-center space-x-4 transition-colors ${
                            isViolated
                              ? "bg-rose-50 border-rose-300 shadow-[0_0_15px_rgba(225,29,72,0.1)]"
                              : "bg-white border-slate-200"
                          }`}
                        >
                          <div
                            className={`p-3 rounded-lg ${isViolated ? "bg-rose-600 text-white animate-pulse" : "bg-emerald-100 text-emerald-600"}`}
                          >
                            <ShieldAlert
                              className={`w-6 h-6`}
                            />
                          </div>
                          <div>
                            <span
                              className={`text-[9px] block font-bold uppercase tracking-widest mb-1 ${isViolated ? "text-rose-600" : "text-slate-400"}`}
                            >
                              {isViolated
                                ? "SLA BUZILISHI (LIMIT)"
                                : "SLA COUNTDOWN"}
                            </span>
                            <span
                              className={`font-mono text-3xl font-black block leading-none ${isViolated ? "text-rose-700" : "text-emerald-700"}`}
                            >
                              {isViolated ? "+" : "-"}{" "}
                              {String(Math.floor(absDiff / 60)).padStart(2, "0")}:
                              {String(absDiff % 60).padStart(2, "0")}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      onClick={() => onCompleteTicket(activePatient.id)}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-lg text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-md hover:shadow-lg focus:ring-4 focus:ring-slate-900/20"
                      id="btn-complete-consult"
                    >
                      <CheckSquare className="w-5 h-5 fill-current text-emerald-500" />
                      <span>Sessiyani Yakunlash va Arxivlash</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className="py-16 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center justify-center space-y-4"
                  id="doctor-idle-card"
                >
                  <div className="w-16 h-16 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm">
                     <UserCheck className="w-8 h-8 text-slate-300" />
                  </div>
                  <div className="text-slate-800 font-bold text-base tracking-wide">
                    Terminal Kutish Rejimida (Idle)
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm text-center">
                    Tibbiy axborot tizimi keyingi mijozni qabul qilishga tayyor. O'ng tarafdagi daladan tanlang.
                  </p>
                  {waitingQueue.length > 0 && (
                    <button
                      onClick={() => onStartConsult(waitingQueue[0].id)}
                      className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-lg text-xs uppercase tracking-widest transition-all shadow-md flex items-center space-x-2"
                    >
                      <span className="bg-emerald-700 font-mono px-2 py-0.5 rounded shadow-inner mr-1.5">{waitingQueue[0].ticketNumber}</span>
                      <span>Keyingi Bemorga O'tish</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SLA Performance metrics footer */}
          <div
            className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-widest"
            id="doctor-performance-subbar"
          >
            <span className="flex items-center space-x-2">
              <Award className="w-4 h-4 text-emerald-500" />
              <span>
                Personal SLA Score: <strong className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded font-mono">97.2%</strong>
              </span>
            </span>
            <span className="flex items-center space-x-2">
               <Activity className="w-4 h-4 text-slate-400" />
              <span>
                Kutayotganlar: <strong className="text-slate-800 font-mono bg-slate-200 px-1.5 py-0.5 rounded">{waitingQueue.length} bemor</strong>
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Side segment: Queue depth overview */}
      <div className="xl:col-span-4 space-y-6" id="doctor-queue-sidebar">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <h3 className="font-bold text-slate-800 text-sm p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="flex items-center space-x-2"><Users className="w-4 h-4 text-indigo-500"/> <span>{selectedDoctorDept} Navbati</span></span>
            <span className="bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold px-2 py-0.5 rounded-md font-mono shadow-3xs">
              {waitingQueue.length} ta
            </span>
          </h3>

          {waitingQueue.length === 0 ? (
            <div className="p-10 text-center text-[11px] text-slate-400 font-bold uppercase tracking-widest">
              Dalda Mijoz Yo'q
            </div>
          ) : (
            <div
              className="divide-y divide-slate-100 max-h-[400px] overflow-auto"
              id="doctor-dept-stream"
            >
              {waitingQueue.map((t, index) => (
                <div
                  key={t.id}
                  className="p-4 bg-white hover:bg-slate-50 flex items-center justify-between transition-colors group"
                >
                  <div className="flex flex-col space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono bg-slate-100 border border-slate-200 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px]">
                        {t.ticketNumber}
                      </span>
                      <span className="font-bold text-slate-800 text-xs">
                        {t.fullName}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      Pos: <strong className="text-slate-700">#{index + 1}</strong> | ETA:{" "}
                      <strong className="text-emerald-700 font-mono">
                        {t.etaMinutes}m
                      </strong>{" "}
                      | {t.severity}
                    </div>
                  </div>

                  <button
                    onClick={() => onStartConsult(t.id)}
                    className="bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 font-bold py-1.5 px-3 rounded-lg text-[10px] uppercase tracking-widest transition-all"
                  >
                    Boshlash
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clinically lightweight triage weights panel */}
        <div className="bg-[#0f1115] border border-slate-800 rounded-xl p-5 text-xs text-slate-400">
          <p className="font-bold font-mono text-[10px] uppercase tracking-widest text-indigo-400 flex items-center space-x-2 mb-3">
             <ShieldAlert className="w-3.5 h-3.5" />
            <span>Triage SLA Cheklovlari</span>
          </p>
          <div className="space-y-2 font-mono text-[10px]">
            <div className="flex justify-between border-b border-white/5 pb-2">
               <span className="text-slate-300">YENGIL_HOLAT (G1)</span>
               <span className="text-emerald-400 font-bold">15 MIN</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-2">
               <span className="text-slate-300">O'RTA_HOLAT (G2)</span>
               <span className="text-amber-400 font-bold">25 MIN</span>
            </div>
            <div className="flex justify-between border-white/5">
               <span className="text-rose-400 font-bold">OG'IR_HOLAT (G3)</span>
               <span className="text-rose-500 font-bold">45 MIN</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
