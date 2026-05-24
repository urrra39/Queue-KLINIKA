import React, { useState } from "react";
import {
  UserPlus,
  UserCheck,
  Play,
  CheckCircle,
  Flame,
  Plus,
  ShieldAlert,
  BookOpen,
  Clock,
  Activity,
  User
} from "lucide-react";
import { HotTicket, SeverityType } from "../types";
import { DEPARTMENTS, calculateETA } from "../utils/navbatUtils";

interface RoleReceptionistProps {
  tickets: HotTicket[];
  onAddTicket: (
    fullName: string,
    department: string,
    severity: SeverityType,
  ) => void;
  onCallTicket: (ticketId: string) => void;
  onStartConsult: (ticketId: string) => void;
  onCompleteTicket: (ticketId: string) => void;
  selectedClinic: string;
}

export const RoleReceptionist: React.FC<RoleReceptionistProps> = ({
  tickets,
  onAddTicket,
  onCallTicket,
  onStartConsult,
  onCompleteTicket,
  selectedClinic,
}) => {
  const [activeDeptTab, setActiveDeptTab] = useState<string>("Kardiologiya");
  const [newPatientName, setNewPatientName] = useState<string>("");
  const [newPatientSeverity, setNewPatientSeverity] =
    useState<SeverityType>("Yengil");

  // Filter biletlar bo'lim boyicha va faqat arxivlanmaganlar
  const currentDeptTickets = tickets.filter(
    (t) =>
      t.department === activeDeptTab &&
      t.clinicId === selectedClinic &&
      t.status !== "Arxivlangan",
  );

  const waitingTickets = currentDeptTickets.filter(
    (t) => t.status === "Kutmoqda",
  );
  const activeTickets = currentDeptTickets.filter(
    (t) => t.status === "Qabulda",
  );
  const finishedTickets = currentDeptTickets.filter(
    (t) => t.status === "Tugatilgan",
  );

  const handleSubmit = (e: React.FormEvent, isEmergency: boolean = false) => {
    e.preventDefault();
    if (!newPatientName.trim()) return;

    // Favqulodda bemor doim 'Ogir' yoki tanlangan ogirlikda kiritiladi
    const severity = isEmergency ? "Ogir" : newPatientSeverity;
    onAddTicket(newPatientName, activeDeptTab, severity);
    setNewPatientName("");
    setNewPatientSeverity("Yengil");
  };

  return (
    <div
      className="grid grid-cols-1 xl:grid-cols-12 gap-6"
      id="receptionist-root"
    >
      {/* Dynamic Department Tabs & Operations Queue */}
      <div className="xl:col-span-8 space-y-5" id="reception-queue-manager">
        {/* Department tabs row */}
        <div
          className="bg-white border flex flex-wrap border-slate-200 shadow-xs rounded-xl p-1 gap-1"
          id="reception-tabs"
        >
          {DEPARTMENTS.map((dept) => {
            const count = tickets.filter(
              (t) =>
                t.department === dept.name &&
                t.clinicId === selectedClinic &&
                t.status === "Kutmoqda",
            ).length;

            return (
              <button
                key={dept.id}
                onClick={() => setActiveDeptTab(dept.name)}
                className={`flex-1 min-w-[120px] py-2 px-3 text-xs font-semibold rounded-lg transition-all flex items-center justify-center space-x-1.5 border group ${
                  activeDeptTab === dept.name
                    ? "bg-slate-800 text-white border-slate-800 shadow-sm"
                    : "bg-transparent text-slate-600 border-transparent hover:bg-slate-50"
                }`}
              >
                <span>{dept.name}</span>
                {count > 0 ? (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                      activeDeptTab === dept.name
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-700 group-hover:bg-slate-300"
                    }`}
                  >
                    {count}
                  </span>
                ) : (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                     activeDeptTab === dept.name ? "text-slate-400" : "text-slate-300"
                  }`}>0</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live Queue Tables for selected Department Tab */}
        <div className="space-y-5">
           
           {/* Section 1: ACTIVE PATIENT (QABULDA) */}
           <div className="bg-white border-x border-t-4 border-b border-t-emerald-500 border-x-slate-200 border-b-slate-200 rounded-xl shadow-xs overflow-hidden">
             <div className="bg-slate-50 px-4 py-3 pb-3 flex items-center justify-between border-b border-slate-200">
               <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-widest flex items-center space-x-2">
                 <span className="w-2 h-2 rounded-full bg-emerald-500 block animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                 <span>Hozirgi Qabul ({activeTickets.length})</span>
               </h4>
               <span className="text-[10px] text-slate-500 font-mono font-semibold bg-slate-200/50 px-2 py-0.5 rounded border border-slate-200/50">
                  {activeDeptTab}
               </span>
             </div>
             
             {activeTickets.length === 0 ? (
               <div className="p-8 text-center text-xs text-slate-400 font-medium">
                  Hozirda bo'limda bemor ko'rikda emas.
               </div>
             ) : (
               <div className="overflow-x-auto">
                 <table className="w-full text-left text-xs whitespace-nowrap">
                   <thead className="text-[10px] uppercase text-slate-500 bg-slate-50/50 border-b border-slate-100">
                     <tr>
                       <th className="px-4 py-3 font-bold w-12">Chipta</th>
                       <th className="px-4 py-3 font-bold">F.I.Sh.</th>
                       <th className="px-4 py-3 font-bold">Holat</th>
                       <th className="px-4 py-3 font-bold">Boshlandi</th>
                       <th className="px-4 py-3 text-right">Amal</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                     {activeTickets.map(t => (
                        <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-mono bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-2 py-1 rounded text-[11px]">
                              {t.ticketNumber}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-800 flex items-center space-x-2">
                             <User className="w-3.5 h-3.5 text-slate-400" />
                             <span>{t.fullName}</span>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-600">
                             {t.severity === "Ogir" ? <span className="text-rose-600 font-bold">Og'ir holat</span> : t.severity}
                          </td>
                          <td className="px-4 py-3 font-mono text-[10px] text-slate-500 font-medium">
                             {t.startedAt ? new Date(t.startedAt).toLocaleTimeString("uz-UZ") : '--:--:--'}
                          </td>
                          <td className="px-4 py-3 text-right">
                             <button
                              onClick={() => onCompleteTicket(t.id)}
                              className="bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 hover:border-emerald-600 font-bold py-1.5 px-3 rounded-md text-[11px] inline-flex items-center space-x-1.5 transition-colors"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Yakunlash</span>
                            </button>
                          </td>
                        </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             )}
           </div>

           {/* Section 2: WAITING QUEUE (KUTMOQDA) */}
           <div className="bg-white border-x border-t-4 border-b border-t-amber-400 border-x-slate-200 border-b-slate-200 rounded-xl shadow-xs overflow-hidden">
             <div className="bg-slate-50 px-4 py-3 flex items-center justify-between border-b border-slate-200">
               <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-widest flex items-center space-x-2">
                 <span className="w-2 h-2 rounded-full bg-amber-400 block" />
                 <span>Kutish Zali ({waitingTickets.length})</span>
               </h4>
             </div>

             {waitingTickets.length === 0 ? (
               <div className="p-10 text-center text-xs text-slate-400 font-medium">
                 Bo'lim navbatida mijozlar yo'q.
               </div>
             ) : (
                <div className="overflow-x-auto">
                 <table className="w-full text-left text-xs whitespace-nowrap">
                   <thead className="text-[10px] uppercase text-slate-500 bg-slate-50/80 border-b border-slate-100">
                     <tr>
                       <th className="px-4 py-3 font-bold w-12">T/r</th>
                       <th className="px-4 py-3 font-bold">Bemor F.I.Sh.</th>
                       <th className="px-4 py-3 font-bold">Prioritet</th>
                       <th className="px-4 py-3 font-bold">Kutish</th>
                       <th className="px-4 py-3 font-bold">Taxf. Vaqt (ETA)</th>
                       <th className="px-4 py-3 text-right">Amallar</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                      {waitingTickets.map((t, idx) => {
                         const elapsedMin = Math.round(
                           (Date.now() - new Date(t.createdAt).getTime()) / 60000,
                         );
                         const isUrgent = t.severity === 'Ogir';
                         return (
                            <tr key={t.id} className={`hover:bg-slate-50/80 transition-colors ${isUrgent ? 'bg-rose-50/30' : ''}`}>
                               <td className="px-4 py-3">
                                 <span className={`font-mono font-bold px-2 py-1 rounded text-[11px] border ${isUrgent ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                   {t.ticketNumber}
                                 </span>
                               </td>
                               <td className="px-4 py-3 flex items-center space-x-2">
                                  <span className="font-bold text-slate-800">{t.fullName}</span>
                                  {isUrgent && <span className="text-[9px] uppercase font-bold text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-200 animate-pulse">Og'ir</span>}
                               </td>
                               <td className="px-4 py-3 font-medium">
                                 {t.severity === "Orta" ? <span className="text-amber-600 font-bold">O'rta</span> : t.severity === "Yengil" ? <span className="text-slate-600">Yengil</span> : <span className="text-rose-600 font-bold">Og'ir</span>}
                               </td>
                               <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                                 <Clock className="w-3 h-3 inline mr-1 text-slate-400" />
                                 {elapsedMin} min
                               </td>
                               <td className="px-4 py-3 font-mono font-bold text-[11px] text-emerald-700">
                                 {t.etaMinutes > 0 ? `~${t.etaMinutes} min` : "Oldin"}
                               </td>
                               <td className="px-4 py-3 text-right space-x-2">
                                  <button
                                    onClick={() => onCallTicket(t.id)}
                                    className="bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300 font-bold py-1.5 px-3 rounded-md text-[11px] inline-flex items-center space-x-1 transition-colors"
                                  >
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>Chaqiruv</span>
                                  </button>
                                  <button
                                    onClick={() => onStartConsult(t.id)}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3 rounded-md text-[11px] inline-flex items-center space-x-1 transition-colors shadow-xs"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>Kirish</span>
                                  </button>
                               </td>
                            </tr>
                         )
                      })}
                   </tbody>
                 </table>
                </div>
             )}
           </div>

           {/* Section 3: COMPLETED LOGS */}
           {finishedTickets.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-3xs">
                 <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center space-x-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Yaqin orada tugallangan qabullar ({finishedTickets.length})</span>
                 </h4>
                 <div className="flex flex-wrap gap-2">
                    {finishedTickets.map(t => (
                       <div key={t.id} className="bg-white border border-slate-200 py-1.5 px-2.5 rounded-lg text-[11px] flex items-center space-x-2 shadow-3xs">
                          <span className="font-mono text-slate-400 font-bold">{t.ticketNumber}</span>
                          <span className="text-slate-800 font-medium truncate max-w-[120px]">{t.fullName}</span>
                       </div>
                    ))}
                 </div>
              </div>
           )}

        </div>
      </div>

      {/* Patient Intake Forms / Panel Operations */}
      <div className="xl:col-span-4 space-y-5" id="receptionist-forms">
        {/* Dynamic Severity-based Smart Intake form */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="bg-slate-800 px-5 py-4 flex items-center justify-between border-b border-slate-900">
             <div className="flex items-center space-x-2">
               <UserPlus className="w-4 h-4 text-emerald-400" />
               <h3 className="font-bold text-white text-sm tracking-wide">
                 Yangi Mijoz Qaydnomasi
               </h3>
             </div>
             <span className="bg-slate-700 text-slate-300 text-[9px] uppercase tracking-widest px-2 py-0.5 rounded font-bold">Ro'yxatga olish</span>
          </div>

          <div className="p-5">
            <form
              onSubmit={(e) => handleSubmit(e, false)}
              className="space-y-5"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                  F.I.Sh. (To'liq ism familiyasi)
                </label>
                <input
                  type="text"
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  placeholder="Mac: Ergov Ulug'bek To'lqinovich"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-lg bg-slate-50 font-medium text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-hidden transition-all placeholder-slate-400"
                />
              </div>

              <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex items-center justify-between">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                    Yo'naltirilgan Bo'lim
                  </label>
                  <div className="text-xs text-slate-900 font-bold flex items-center space-x-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{activeDeptTab}</span>
                  </div>
                </div>
                <div className="text-right">
                   <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Hudud</label>
                   <span className="text-xs text-slate-900 font-bold">{selectedClinic === 'akfa-bosh-bino' ? 'Bosh Bino' : 'Sergeli'}</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                  Triage: Og'irlik darajasi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Yengil", "Orta", "Ogir"] as SeverityType[]).map(
                    (severity) => (
                      <button
                        key={severity}
                        type="button"
                        onClick={() => setNewPatientSeverity(severity)}
                        className={`py-2 rounded-lg text-center text-[11px] font-bold border transition-all ${
                          newPatientSeverity === severity
                            ? severity === "Ogir"
                              ? "bg-rose-50 text-rose-700 border-rose-300 ring-2 ring-rose-500/20"
                              : severity === "Orta"
                                ? "bg-amber-50 text-amber-700 border-amber-300 ring-2 ring-amber-500/20"
                                : "bg-emerald-50 text-emerald-700 border-emerald-300 ring-2 ring-emerald-500/20"
                            : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        {severity === "Yengil" && "Yengil"}
                        {severity === "Orta" && "O'rtacha"}
                        {severity === "Ogir" && "Og'ir holat"}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-lg text-sm shadow-md shadow-slate-900/20 transition-all flex items-center justify-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Kutish Zali Ro'yxatiga Joylash</span>
              </button>
            </form>
          </div>
        </div>

        {/* Emergency Interceptor (Favqulodda bemor qo'shish) */}
        <div className="bg-rose-50 border border-rose-200 p-5 rounded-xl shadow-xs">
          <div className="flex items-start space-x-3 mb-4">
            <div className="bg-rose-100 p-2 rounded-lg">
               <Flame className="w-5 h-5 text-rose-600 animate-bounce" />
            </div>
            <div>
              <h4 className="font-bold text-rose-900 text-sm uppercase tracking-wide">
                Favqulodda Intersept
              </h4>
              <p className="text-[10px] text-rose-600 font-semibold uppercase tracking-widest mt-0.5">
                (Emergency Protocol Override)
              </p>
            </div>
          </div>

          <p className="text-xs text-rose-800/80 mb-4 leading-relaxed font-medium">
            Tizimli navbatlarni aylanib o'tish (override) funksiyasi. Faqatgina qattiq og'riq yoki shoshilinch kardio jarayonlarida qo'llaniladi.
          </p>

          <button
            onClick={() => {
              const emergencyNames = [
                "Nazarov G'ayrat Q. (SHOSHILINCH)",
                "Ahmedova Umida S. (SHOSHILINCH)",
                "Shakirov Elbek P. (QIZIL HUDUD)",
              ];
              const randomName =
                emergencyNames[
                  Math.floor(Math.random() * emergencyNames.length)
                ];
              onAddTicket(randomName, activeDeptTab, "Ogir");
            }}
            className="w-full bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold py-3 px-3 rounded-lg text-xs shadow-[0_4px_14px_0_rgba(225,29,72,0.39)] transition-all flex items-center justify-center space-x-2"
          >
            <ShieldAlert className="w-4 h-4 animate-pulse" />
            <span>Qizil Hudud Triage-ni Ishga Tushirish</span>
          </button>
        </div>
      </div>
    </div>
  );
};

