/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Doctor, Patient, Medication, StaffMember, StaffActivity, Feedback } from "../types";
import { COMPLETED_HISTORY_SAMPLE, DR_PROFILE_ICON } from "../data";

interface DoctorAppProps {
  doctors: Doctor[];
  patients: Patient[];
  onUpdatePatientStatus: (patientId: string, status: Patient["status"]) => void;
  onModifyPatientMedications: (patientId: string, medications: Medication[]) => void;
  onAnnounceDelay: (minutes: number) => void;
  completedHistoryList: typeof COMPLETED_HISTORY_SAMPLE;
  staffMembers: StaffMember[];
  setStaffMembers: React.Dispatch<React.SetStateAction<StaffMember[]>>;
  staffActivities: StaffActivity[];
  setStaffActivities: React.Dispatch<React.SetStateAction<StaffActivity[]>>;
  revenue: number;
  feedbacks: Feedback[];
}

export default function DoctorApp({
  doctors,
  patients,
  onUpdatePatientStatus,
  onModifyPatientMedications,
  onAnnounceDelay,
  completedHistoryList,
  staffMembers,
  setStaffMembers,
  staffActivities,
  setStaffActivities,
  revenue,
  feedbacks
}: DoctorAppProps) {
  
  // Navigation Screens: 'overview' | 'consultation' | 'history' | 'clinical-staff' | 'staff-activities' | 'business-analytics'
  const [activeScreen, setActiveScreen] = useState<"overview" | "consultation" | "history" | "clinical-staff" | "staff-activities" | "business-analytics">("overview");

  // Local Form state for adding staff
  const [newStaffForm, setNewStaffForm] = useState({
    name: "",
    role: "Receptionist",
    username: "",
    password: "",
  });
  const [staffFormError, setStaffFormError] = useState("");
  const [staffFormSuccess, setStaffFormSuccess] = useState("");

  // Get active consulting patient (e.g. Rajesh Kumar)
  const activePatientVal = patients.find(p => p.status === "in-chamber") || patients[0];
  const nextPatients = patients.filter(p => p.status === "waiting");
  const nowServingNum = patients.find(p => p.status === "in-chamber")?.tokenNumber || 14;

  // Local drawing/writing state for Digital Prescription Pad Canvas
  const [isDrawingMode, setIsDrawingStyle] = useState<"pen" | "eraser">("pen");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [typedNotes, setTypedNotes] = useState("");
  const [activeDiagnosis, setActiveDiagnosis] = useState<string>("Viral Fever");

  // Medications editable list state (pre-filled with Rajesh Kumar's medicine list)
  const [medsList, setMedsList] = useState<Medication[]>([
    {
      id: "med-1",
      name: "Tab. Paracetamol 500mg",
      dosage: "1-0-1",
      duration: "3 Days",
      instruction: "After Food",
      category: "Generic"
    },
    {
      id: "med-2",
      name: "Syp. Ambroxol",
      dosage: "5ml (TDS)",
      duration: "5 Days",
      instruction: "Anytime",
      category: "Cough Suppressant"
    }
  ]);

  // Setup Canvas listeners
  useEffect(() => {
    if (activeScreen === "consultation" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = isDrawingMode === "pen" ? 2 : 12;
        ctx.strokeStyle = isDrawingMode === "pen" ? "#006c46" : "#ffffff";
      }
    }
  }, [activeScreen, isDrawingMode]);

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    draw(e);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Get coordinates
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (e.type === "mousedown" || e.type === "touchstart") {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDraw = () => {
    isDrawingRef.current = false;
  };

  const clearDrawingCanvas = () => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  // Prescribe Actions
  const handleAddNewMedication = () => {
    const freshMed: Medication = {
      id: "med-" + Date.now(),
      name: "Medication Details",
      dosage: "1-0-1",
      duration: "5 Days",
      instruction: "After Food",
      category: "Prescribed Group"
    };
    setMedsList([...medsList, freshMed]);
  };

  const handleDeleteMedication = (id: string) => {
    setMedsList(medsList.filter(m => m.id !== id));
  };

  const handlePrescribeSaveComplete = () => {
    onModifyPatientMedications(activePatientVal.id, medsList);
    // Auto update status to completed so receptionist checkout processes
    onUpdatePatientStatus(activePatientVal.id, "completed");
    setActiveScreen("overview");
  };

  return (
    <div className="bg-[#f7faf8] flex-1 flex flex-col h-full overflow-hidden text-[#191c1b] font-sans selection:bg-[#24a872]/20">
      
      {/* Top App Bar inside Doctor app */}
      <header className="bg-white border-b border-[#e6e9e7] px-4 md:px-6 h-16 shrink-0 flex justify-between items-center relative z-10 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-[#bccabf]">
            <img alt="Doctor Avatar" className="w-full h-full object-cover" src={DR_PROFILE_ICON} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-[#006c46] leading-tight text-sm">City Care Clinic</h1>
              <span className="text-emerald-700 text-[9px] bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-500/15 font-extrabold select-none flex items-center gap-0.5" title="MediKue Verified Node">
                <span>Verified</span>
                <span>✓</span>
              </span>
            </div>
            <p className="text-[10px] text-[#5d5f5f] font-semibold tracking-wide uppercase">Dr. Arpit Sharma's Suite</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeScreen !== "overview" && (
            <button
              onClick={() => setActiveScreen("overview")}
              className="bg-[#f2f4f2] text-xs font-semibold text-[#006c46] hover:bg-slate-100 border border-[#bccabf]/40 px-3.5 py-1.5 rounded-lg mr-2 leading-none cursor-pointer"
            >
              Exit to Panel
            </button>
          )}
          <button
            onClick={() => onAnnounceDelay(30)}
            title="Broadcast emergency delay to all apps"
            className="flex items-center gap-1 bg-[#ffdad6] text-[#ba1a1a] hover:bg-rose-100 hover:text-[#93000a] text-xs font-bold px-3 py-1.5 rounded-lg border border-red-200"
          >
            <span className="material-symbols-outlined text-[16px]">campaign</span>
            <span>Broadcast +30m Delay</span>
          </button>
        </div>
      </header>

      {/* Synchronized Practice Control Navigation Tabs */}
      <div className="bg-[#f0f4f1] border-b border-[#d8e0da] px-4 md:px-6 shrink-0">
        <div className="flex gap-2 overflow-x-auto py-2.5">
          <button
            onClick={() => setActiveScreen("overview")}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeScreen === "overview" || activeScreen === "consultation"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-sm"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">meeting_room</span>
            <span>Consultation Cabin</span>
          </button>

          <button
            onClick={() => setActiveScreen("clinical-staff")}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeScreen === "clinical-staff"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-sm"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">badge</span>
            <span>Clinical Staff ({staffMembers.length})</span>
          </button>

          <button
            onClick={() => setActiveScreen("staff-activities")}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all flex items-center justify-between gap-2 cursor-pointer ${
              activeScreen === "staff-activities"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-sm"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[15px]">clinical_notes</span>
              <span>Staff Actions Audit</span>
            </div>
            {staffActivities.filter(a => !a.approved).length > 0 && (
              <span className="bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full">
                {staffActivities.filter(a => !a.approved).length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveScreen("business-analytics")}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeScreen === "business-analytics"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-sm"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">insights</span>
            <span>Practice Ledger & Money (₹)</span>
          </button>

          <button
            onClick={() => setActiveScreen("history")}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeScreen === "history"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-sm"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">history</span>
            <span>All Historic Records</span>
          </button>
        </div>
      </div>

      {/* Main Container screen routing switcher */}
      <div className="flex-grow overflow-hidden flex flex-col">
        
        {/* OVERVIEW SCREEN */}
        {activeScreen === "overview" && (
          <div className="p-4 md:p-6 flex-grow overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 pb-24 md:pb-6">
            
            {/* Left block overview cards */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Daily Session Numbers grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Patients Checked</span>
                  <span className="block text-2xl font-bold mt-1">12</span>
                </div>
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Estimated Finished</span>
                  <span className="block text-2xl font-bold mt-1 text-[#006c46]">2:30 PM</span>
                </div>
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Avg Check Time</span>
                  <span className="block text-2xl font-bold mt-1">8 mins</span>
                </div>
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Live waiting count</span>
                  <span className="block text-2xl font-bold mt-1 text-amber-600">{nextPatients.length}</span>
                </div>
              </div>

              {/* Active Consulting Patient card (Center stage Hero) */}
              {activePatientVal ? (
                <section className="bg-white rounded-2xl border border-[#24a872]/20 p-5 md:p-6 shadow-sm space-y-4 relative overflow-hidden flex flex-col justify-between flex-grow">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-[#24a872]/5 rounded-bl-full pointer-events-none"></div>
                  
                  <div className="flex justify-between items-start">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#f0fdfa] text-[#006c46] font-semibold text-xs border border-[#24a872]/20 shadow-xs">
                      <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>meeting_room</span>
                      In Consultation Cabinet
                    </span>
                    <span className="font-extrabold text-[#006c46]/20 text-5xl leading-none font-mono">
                      #{activePatientVal.tokenNumber}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-3xl font-extrabold tracking-tight flex items-baseline gap-3">
                      {activePatientVal.name}
                      <span className="font-hindi text-sm text-[#5d5f5f] font-normal">{activePatientVal.hindiName}</span>
                    </h2>
                    <p className="text-xs text-[#5d5f5f] font-semibold mt-1">ID: PT-8821 • {activePatientVal.age} Yrs • {activePatientVal.gender}</p>
                  </div>

                  {/* Reason summary card */}
                  <div className="bg-[#f2f4f2]/70 p-4 border border-[#bccabf]/30 rounded-xl flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-white text-[#006c46] border border-[#24a872]/20 flex items-center justify-center shrink-0 shadow-xs">
                      <span className="material-symbols-outlined">description</span>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Visit Reason Context</p>
                      <p className="text-sm font-bold">{activePatientVal.reason || "Scheduled General Consultations check"}</p>
                    </div>
                  </div>

                  {/* Actions bar inside dashboard */}
                  <div className="flex flex-wrap gap-2 pt-4">
                    <button
                      onClick={() => setActiveScreen("history")}
                      className="flex-1 min-w-[120px] bg-[#f2f4f2] hover:bg-[#eceeec] text-[#3d4a41] border border-[#bccabf]/40 py-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[16px]">history</span>
                      <span>Review History</span>
                    </button>
                    <button
                      onClick={() => setActiveScreen("consultation")}
                      className="flex-1 min-w-[120px] bg-[#006c46] hover:bg-[#0f766e] text-white py-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[16px]">prescriptions</span>
                      <span>Write Prescription</span>
                    </button>
                    <button
                      onClick={() => onUpdatePatientStatus(activePatientVal.id, "completed")}
                      className="w-full sm:w-auto bg-[#24a872] hover:bg-[#006c46] text-white py-3 px-6 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-95 sm:ml-auto"
                    >
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <span>Complete Session</span>
                    </button>
                  </div>

                </section>
              ) : (
                <div className="text-center py-12 bg-white rounded-2xl border border-[#bccabf]/30 shadow-xs">
                  <span className="material-symbols-outlined text-4xl text-slate-400 mb-2">supervisor_account</span>
                  <h4 className="font-bold text-sm">No Patients checked in currently</h4>
                  <p className="text-xs text-[#5d5f5f] mt-1">Receptionist desk will call next waiting patients token shortly.</p>
                </div>
              )}

            </div>

            {/* Right sidebar queue lists */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              <div className="pb-2 border-b border-[#bccabf]/30 flex justify-between items-center bg-slate-50/50 p-2 rounded-lg">
                <h3 className="font-bold text-sm text-[#191c1b]">Up Next Queue</h3>
                <span className="text-xs font-bold text-[#006c46] bg-[#f0fdfa] border border-[#24a872]/20 px-2 py-0.5 rounded">Live count: {nextPatients.length}</span>
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {nextPatients.length === 0 ? (
                  <p className="text-xs text-[#5d5f5f] text-center pt-8">Next queue slots are empty currently.</p>
                ) : (
                  nextPatients.map(pat => (
                    <div
                      key={pat.id}
                      onClick={() => onUpdatePatientStatus(pat.id, "in-chamber")}
                      className="bg-white border hover:border-[#24a872] border-[#bccabf]/30 p-3 rounded-lg flex items-center gap-3 transition-colors cursor-pointer select-none"
                    >
                      <div className="w-10 h-10 bg-[#f2f4f2] text-[#191c1b] border border-[#bccabf]/20 rounded-md font-bold text-sm flex items-center justify-center">
                        {pat.tokenNumber}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#191c1b] truncate">{pat.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{pat.gender} • {pat.reason}</p>
                      </div>
                      <span className="text-[10px] font-bold text-[#006c46]">Est. {(pat.tokenNumber - nowServingNum) * 5}m</span>
                    </div>
                  ))
                )}
              </div>
            </aside>

          </div>
        )}

        {/* PRESCRIPTION CONSULTATION SCREEN WITH DRAWING CANVAS */}
        {activeScreen === "consultation" && activePatientVal && (
          <div className="flex-grow flex flex-col md:flex-row overflow-hidden relative">
            
            {/* Left Drawing Canvas notepad area (70%) */}
            <div className="flex-1 bg-white border-r border-[#bccabf]/30 flex flex-col overflow-hidden relative h-[50dvh] md:h-full shrink-0">
              
              {/* Pad menu header bar */}
              <div className="p-3 border-b border-[#bccabf]/20 flex justify-between items-center bg-slate-50 shrink-0">
                <span className="text-xs font-semibold text-[#5d5f5f] flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                  Digital Prescription Pad
                </span>

                {/* Draw Tool toggler */}
                <div className="flex bg-[#eceeec] border border-[#bccabf] rounded-full p-1 gap-1 items-center">
                  <button
                    type="button"
                    onClick={() => setIsDrawingStyle("pen")}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isDrawingMode === "pen"
                        ? "bg-[#006c46] text-white shadow-xs"
                        : "text-[#3d4a41] hover:bg-slate-200"
                    }`}
                    title="Select clinical pen"
                  >
                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: `'FILL' ${isDrawingMode === "pen" ? 1 : 0}` }}>edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDrawingStyle("eraser")}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isDrawingMode === "eraser"
                        ? "bg-[#ba1a1a] text-white shadow-xs"
                        : "text-[#3d4a41] hover:bg-slate-200"
                    }`}
                    title="Select pad eraser"
                  >
                    <span className="material-symbols-outlined text-[16px]">ink_eraser</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearDrawingCanvas}
                    className="w-8 h-8 rounded-full text-[#3d4a41] hover:bg-slate-200 flex items-center justify-center transition-all"
                    title="Clear entire pad notepad lines"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </div>

              {/* Pad canvas area */}
              <div className="flex-1 notepad-lines notepad-grid relative cursor-crosshair overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={680}
                  height={500}
                  onMouseDown={startDraw}
                  onMouseMove={draw}
                  onMouseUp={stopDraw}
                  onMouseLeave={stopDraw}
                  onTouchStart={startDraw}
                  onTouchMove={draw}
                  onTouchEnd={stopDraw}
                  className="w-full h-full block relative z-10 touch-none"
                />

                {/* Watermark grid placeholder lines */}
                <div className="absolute inset-0 p-6 opacity-35 select-none pointer-events-none z-0">
                  <div className="border-l-2 border-red-200 h-full absolute left-12 top-0"></div>
                  <div className="ml-16 mt-4 space-y-2">
                    <p className="font-hindi text-xl text-[#006c46]/40 italic leading-none">डॉ. अर्पित शर्मा - डिजिटल प्रिस्क्रिप्शन पैड</p>
                    <p className="text-xs text-[#5d5f5f] leading-none">Start writing prescription details on pad lines...</p>
                  </div>
                </div>
              </div>

            </div>

            {/* Right side AI Extractor panel bento container (30%) */}
            <div className="w-full md:w-[360px] bg-[#f7faf8] border-t md:border-t-0 md:border-l border-[#bccabf]/30 flex flex-col h-[50dvh] md:h-full shrink-0 shadow-md">
              
              <div className="p-3 bg-[#eceeec] border-b border-[#bccabf]/30 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#006c46] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#006c46]"></span>
                  </span>
                  <span className="text-xs font-extrabold text-[#006c46] uppercase tracking-wide">AI Extracting Board</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* Diagnosis input search chips */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-[#5d5f5f] uppercase tracking-wider">Diagnosis</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Type e.g., Viral Fever"
                      value={activeDiagnosis}
                      onChange={(e) => setActiveDiagnosis(e.target.value)}
                      className="w-full bg-white border border-[#bccabf] rounded-lg h-10 px-3 text-xs outline-none focus:border-[#006c46]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {activeDiagnosis ? (
                      <span className="bg-[#f0fdfa] border border-[#24a872]/20 text-[#006c46] leading-none text-xs font-semibold px-2.5 py-1.5 rounded-full flex items-center gap-1 shadow-xs">
                        <span>{activeDiagnosis}</span>
                        <button type="button" onClick={() => setActiveDiagnosis("")} className="text-slate-400 hover:text-slate-600 block">
                          <span className="material-symbols-outlined text-[12px] align-middle font-bold">close</span>
                        </button>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">No diagnosis assigned. Type above.</span>
                    )}
                  </div>
                </div>

                {/* Prescribed Medications */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between items-center pb-1">
                    <label className="text-[10px] font-extrabold text-[#5d5f5f] uppercase tracking-wider">Medications &amp; Advice</label>
                    <button
                      type="button"
                      onClick={handleAddNewMedication}
                      className="text-xs text-[#006c46] font-bold flex items-center gap-0.5 hover:underline"
                    >
                      <span className="material-symbols-outlined text-[14px]">add</span>
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {medsList.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-[#bccabf]/30 rounded-xl p-3 shadow-xs space-y-2 relative"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <input
                              type="text"
                              value={m.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, name: val } : item));
                              }}
                              className="text-sm font-bold text-[#191c1b] border-none bg-transparent outline-none p-0 focus:ring-0 focus:border-[#006c46] w-full"
                            />
                            <p className="text-[10px] text-slate-400 font-semibold leading-none mt-0.5">{m.category}</p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => handleDeleteMedication(m.id)}
                            className="bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-[#ba1a1a] p-1.5 rounded-full transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </div>

                        {/* Editable dosage durations row */}
                        <div className="grid grid-cols-3 gap-1.5 pt-1.5">
                          <div>
                            <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400 mb-0.5">Dosage</span>
                            <input
                              type="text"
                              value={m.dosage}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, dosage: val } : item));
                              }}
                              className="w-full bg-[#f2f4f2] text-center rounded border border-[#bccabf]/20 text-[10px] py-1 font-semibold outline-none focus:border-[#006c46]"
                            />
                          </div>
                          <div>
                            <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400 mb-0.5">Duration</span>
                            <input
                              type="text"
                              value={m.duration}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, duration: val } : item));
                              }}
                              className="w-full bg-[#f2f4f2] text-center rounded border border-[#bccabf]/20 text-[10px] py-1 font-semibold outline-none focus:border-[#006c46]"
                            />
                          </div>
                          <div>
                            <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400 mb-0.5">Instruction</span>
                            <input
                              type="text"
                              value={m.instruction}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, instruction: val } : item));
                              }}
                              className="w-full bg-[#f2f4f2] text-center rounded border border-[#bccabf]/20 text-[10px] py-1 font-semibold outline-none focus:border-[#006c46]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes Input block */}
                <div className="space-y-1.5 pt-2">
                  <label className="text-[10px] font-extrabold text-[#5d5f5f] uppercase tracking-wider block" htmlFor="p-notes">Clinical Notes</label>
                  <textarea
                    id="p-notes"
                    rows={2}
                    value={typedNotes}
                    onChange={(e) => setTypedNotes(e.target.value)}
                    placeholder="Enter detailed observation advice..."
                    className="w-full bg-white rounded-lg border border-[#bccabf] focus:border-[#006c46] p-2 text-xs outline-none resize-none shadow-xs"
                  />
                </div>

              </div>

              {/* Bottom complete button actions block */}
              <div className="p-3 bg-white border-t border-[#bccabf]/30 flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setTypedNotes("Prescribed standard Viral Flu plan course advice.");
                    setActiveDiagnosis("Influenza Fever");
                  }}
                  className="flex-1 bg-[#f2f4f2] hover:bg-[#eceeec] border border-[#bccabf]/50 py-2.5 rounded-lg text-xs font-semibold active:scale-95"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handlePrescribeSaveComplete}
                  className="flex-[2] bg-[#006c46] hover:bg-[#0f766e] text-white py-2.5 rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-1 active:scale-95"
                >
                  <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>gpp_good</span>
                  <span>Save &amp; Complete</span>
                </button>
              </div>

            </div>

          </div>
        )}

        {/* PATIENT HISTORY SCREEN VISIT TIMELINE */}
        {activeScreen === "history" && (
          <div className="p-4 md:p-6 max-w-2xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            
            {/* Context Patient details banner header */}
            <div className="bg-[#f2f4f2] border border-[#bccabf]/30 rounded-xl p-4 md:p-5 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#006c46] text-white font-extrabold text-base flex items-center justify-center shadow-xs select-none">
                  RK
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[#191c1b] flex items-baseline gap-2 leading-none">
                    Rajesh Kumar
                    <span className="font-hindi text-xs text-[#5d5f5f] font-normal">राजेश कुमार</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 font-semibold">45 Years • Male • PT-4982</p>
                </div>
              </div>
              <button
                onClick={() => setActiveScreen("consultation")}
                className="bg-[#006c46] text-white px-5 py-2 rounded-lg text-xs font-semibold leading-none shadow-xs active:scale-95 transition-all w-full sm:w-auto"
              >
                Go to consultation pad
              </button>
            </div>

            {/* Visit Timeline chronologically */}
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 pb-2 border-b border-[#bccabf]/30 select-none">
                <span className="material-symbols-outlined text-[#006c46]" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
                <h4 className="font-bold text-sm tracking-tight">Clinical Records Timeline</h4>
              </div>

              {completedHistoryList.map((visit, i) => (
                <div
                  key={i}
                  className="bg-white border border-[#bccabf]/40 hover:border-[#006c46]/30 p-4 rounded-xl shadow-xs space-y-3 relative overflow-hidden transition-all duration-200"
                >
                  {/* Left priority accent for most recent */}
                  {i === 0 && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#006c46]"></div>}

                  <div className="flex justify-between items-start">
                    <span className="text-[#006c46] font-bold text-xs flex items-center gap-1 font-mono">
                      <span className="material-symbols-outlined text-[14px]">calendar_month</span>
                      {visit.date}
                    </span>
                    {i === 0 && (
                      <span className="bg-[#d7e6de]/70 text-[#00341f] text-[10px] font-bold px-2 py-0.5 rounded-full select-none">
                        Most Recent
                      </span>
                    )}
                  </div>

                  <div>
                    <h5 className="font-bold text-base text-[#191c1b] leading-tight mb-1">{visit.diagnosis}</h5>
                    <p className="text-xs text-slate-400 leading-none">Seen by: <strong>{visit.doctorName}</strong></p>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed italic bg-slate-50 p-2.5 rounded-lg border border-[#bccabf]/20">
                    "{visit.notes}"
                  </p>

                  <div className="bg-[#f2f4f2]/40 rounded-lg p-3 border border-[#bccabf]/15 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Medications Prescribed</span>
                    <p className="text-xs font-semibold text-[#191c1b]">{visit.medications}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* CLINICAL STAFF MANAGEMENT SCREEN */}
        {activeScreen === "clinical-staff" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#bccabf]/30 pb-4 select-none">
              <div>
                <h3 className="font-bold text-xl text-[#006c46] flex items-center gap-2">
                  <span className="material-symbols-outlined">badge</span>
                  Clinic Command: Staff Access Controls
                </h3>
                <p className="text-xs text-slate-500 mt-1">Onboard staff, edit roles, and approve or block secure front-desk login credentials.</p>
              </div>
              <span className="text-xs bg-[#e6efea] text-[#006c46] px-3 py-1 rounded-full font-mono font-bold border border-[#bccabf]/30">
                Clinic ID: clinic-apollo
              </span>
            </div>

            {/* Quick alert about locking */}
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-xs leading-relaxed flex items-start gap-2.5">
              <span className="material-symbols-outlined text-amber-600 shrink-0 text-[18px]">gpp_maybe</span>
              <div>
                <strong>Compliance Pre-requisite Directive</strong>: Desk clerks, nurse triages, and receptionists can only boot up their live queues and log into the Front-Desk console after you explicitly set their status to <strong>Authorized Live</strong> below.
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form to onboard new staff */}
              <div className="lg:col-span-5 bg-white border border-[#bccabf]/40 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-sm text-[#191c1b] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#006c46] text-[18px]">person_add</span>
                    Onboard New Staff Member
                  </h4>
                </div>

                {staffFormError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-lg">
                    {staffFormError}
                  </div>
                )}
                {staffFormSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-2 rounded-lg">
                    {staffFormSuccess}
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Legal Name</label>
                    <input
                      type="text"
                      value={newStaffForm.name}
                      onChange={e => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
                      placeholder="e.g. Rahul Verma"
                      className="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Clinic Assignment Role</label>
                    <select
                      value={newStaffForm.role}
                      onChange={e => setNewStaffForm({ ...newStaffForm, role: e.target.value })}
                      className="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                    >
                      <option value="Receptionist">Receptionist (Slip Printing & QR Check-ins)</option>
                      <option value="Triage Nurse">Triage Nurse (Vitals & Chief Complaints)</option>
                      <option value="Billing Coordinator">Billing Coordinator (UPI Audit & Cash Deposits)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Choose Username</label>
                      <input
                        type="text"
                        value={newStaffForm.username}
                        onChange={e => setNewStaffForm({ ...newStaffForm, username: e.target.value.toLowerCase().replace(/\s/g, "") })}
                        placeholder="rahul"
                        className="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Choose Password</label>
                      <input
                        type="password"
                        value={newStaffForm.password}
                        onChange={e => setNewStaffForm({ ...newStaffForm, password: e.target.value })}
                        placeholder="••••••"
                        className="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (!newStaffForm.name || !newStaffForm.username || !newStaffForm.password) {
                        setStaffFormError("All fields including secure password are required.");
                        setStaffFormSuccess("");
                        return;
                      }
                      if (staffMembers.some(s => s.username === newStaffForm.username)) {
                        setStaffFormError("This username is already taken in our cloud directory.");
                        setStaffFormSuccess("");
                        return;
                      }

                      const freshStaff: StaffMember = {
                        id: "staff-" + Date.now(),
                        name: newStaffForm.name,
                        username: newStaffForm.username,
                        password: newStaffForm.password,
                        role: newStaffForm.role,
                        clinicId: "clinic-apollo",
                        clinicName: "Apollo Clinic",
                        permissions: newStaffForm.role === "Receptionist" ? ["Queue Mgmt", "Billing"] : ["Queue Mgmt", "Medical Record Entry"],
                        activeStatus: false, // Must be approved by doctor!
                        joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                      };

                      setStaffMembers(prev => [...prev, freshStaff]);
                      setNewStaffForm({ name: "", role: "Receptionist", username: "", password: "" });
                      setStaffFormError("");
                      setStaffFormSuccess(`Successfully added Rahul Verma! Profile queued awaiting login authorization approval.`);
                      
                      // Auto append details to doctor's audit activities too
                      const freshAct = {
                        id: "act-" + Date.now(),
                        timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                        operatorName: "Dr. Arpit Sharma",
                        action: "Draft Onboard Profile",
                        details: `Created login index credentials for Rahul Verma (${newStaffForm.role})`,
                        approved: true
                      };
                      setStaffActivities(prev => [...prev, freshAct]);
                    }}
                    className="w-full h-10 bg-[#006c46] text-white hover:bg-[#005234] font-bold rounded-xl shadow-xs transition-colors cursor-pointer mt-2"
                  >
                    Onboard & Await Approval
                  </button>
                </div>
              </div>

              {/* Staff details list */}
              <div className="lg:col-span-7 bg-white border border-[#bccabf]/40 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-sm text-[#191c1b] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#006c46] text-[18px]">group</span>
                    Approved Clinic Operators Registry
                  </h4>
                </div>

                <div className="divide-y divide-slate-100 space-y-3">
                  {staffMembers.map(staff => (
                    <div key={staff.id} className="pt-3 first:pt-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-sm text-[#191c1b]">{staff.name}</strong>
                          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] uppercase font-mono">{staff.role}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Login ID: <strong className="font-mono text-[#006c46]">{staff.username || "unset"}</strong> | Password: <span className="font-mono bg-slate-100 px-1 rounded">{staff.password || "****"}</span>
                        </p>
                        <p className="text-[10px] text-slate-400">Linked: {staff.clinicName} • Registered {staff.joinedDate}</p>
                      </div>

                      <div className="shrink-0">
                        {staff.activeStatus ? (
                          <div className="flex items-center gap-2">
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-bold text-[10px] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Authorized Live
                            </span>
                            <button
                              onClick={() => {
                                setStaffMembers(prev => prev.map(s => s.id === staff.id ? { ...s, activeStatus: false } : s));
                                // Add to log
                                const freshAct = {
                                  id: "act-" + Date.now(),
                                  timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                                  operatorName: "Dr. Arpit Sharma",
                                  action: "Revoked Accounts",
                                  details: `Suspended login privileges for ${staff.name}`,
                                  approved: true
                                };
                                setStaffActivities(prev => [...prev, freshAct]);
                              }}
                              className="text-red-600 hover:bg-red-50 border border-red-200 px-2 py-1 rounded-lg text-[10px] font-bold"
                            >
                              Block Account
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full font-bold text-[10px] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              Blocked Access
                            </span>
                            <button
                              onClick={() => {
                                setStaffMembers(prev => prev.map(s => s.id === staff.id ? { ...s, activeStatus: true } : s));
                                // Add to log
                                const freshAct = {
                                  id: "act-" + Date.now(),
                                  timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                                  operatorName: "Dr. Arpit Sharma",
                                  action: "Access Approved",
                                  details: `Activated & approved secure login credentials for ${staff.name}`,
                                  approved: true
                                };
                                setStaffActivities(prev => [...prev, freshAct]);
                              }}
                              className="bg-[#006c46] hover:bg-[#005234] text-white px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              Approve Login
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAFF ACTIVITIES COMPLIANCE AUDIT SCREEN */}
        {activeScreen === "staff-activities" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#bccabf]/30 pb-4 select-none">
              <div>
                <h3 className="font-bold text-xl text-[#006c46] flex items-center gap-2">
                  <span className="material-symbols-outlined">gavel</span>
                  Clinic Audits: Lobby Desk Action Review
                </h3>
                <p className="text-xs text-slate-500 mt-1">Review desk staff activities, walk-in additions, and register financial approvals.</p>
              </div>
              <span className="text-xs bg-amber-50 text-amber-700 px-3 py-1 rounded-full font-mono font-bold border border-amber-200">
                {staffActivities.filter(a => !a.approved).length} Action Items Pending Approval
              </span>
            </div>

            <div className="bg-white border border-[#bccabf]/40 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 bg-slate-50 border-b border-slate-100 select-none">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Operation Log Tracker</span>
              </div>

              <div className="divide-y divide-slate-100">
                {staffActivities.map(activity => (
                  <div key={activity.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-150 px-1.5 py-0.5 rounded">{activity.timestamp}</span>
                        <strong className="text-slate-800 text-xs">{activity.operatorName}</strong>
                        <span className="text-xs text-[#006c46] bg-[#e6efea] px-2 py-0.5 rounded-full font-semibold">{activity.action}</span>
                      </div>
                      <p className="text-xs text-slate-600 font-sans">{activity.details}</p>
                    </div>

                    <div className="shrink-0">
                      {activity.approved ? (
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">check_circle</span>
                          Approved By Doctor
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setStaffActivities(prev => prev.map(a => a.id === activity.id ? { ...a, approved: true } : a));
                          }}
                          className="bg-[#006c46] hover:bg-[#005234] text-white text-[10px] font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span className="material-symbols-outlined text-[14px]">done</span>
                          Approve Action
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BUSINESS ANALYTICS & REVENUE SPLIT LEDGER */}
        {activeScreen === "business-analytics" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#bccabf]/30 pb-4 select-none">
              <div>
                <h3 className="font-bold text-xl text-[#006c46] flex items-center gap-2">
                  <span className="material-symbols-outlined">payments</span>
                  Practice Money & SaaS Licensing Ledger
                </h3>
                <p className="text-xs text-slate-500 mt-1">Monitor clinical cash counter, UPI deposits, and verify payout shares.</p>
              </div>
              <span className="text-xs bg-[#e6efea] text-[#006c46] px-3 py-1 rounded-full font-mono font-bold border border-[#bccabf]/30">
                Financial Node: Bangalore South S1
              </span>
            </div>

            {/* Simulated Practice Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-[#bccabf]/40 rounded-2xl p-4 shadow-xs relative overflow-hidden">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Clinic Collections</span>
                <strong className="text-2xl text-slate-800 font-mono block mt-1">₹{(revenue + 8000).toLocaleString()}</strong>
                <span className="text-[11px] text-slate-500 block mt-1">₹8,000 Cash + ₹{revenue.toLocaleString()} UPI synced</span>
                <div className="absolute top-2 right-2 text-emerald-400">
                  <span className="material-symbols-outlined text-4xl opacity-15">account_balance_wallet</span>
                </div>
              </div>

              <div className="bg-[#00341f] text-white rounded-2xl p-4 shadow-xs relative overflow-hidden">
                <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider block">Doctor's Payout Net (80%)</span>
                <strong className="text-2xl text-emerald-400 font-mono block mt-1">₹{((revenue + 8000) * 0.8).toLocaleString()}</strong>
                <span className="text-[11px] text-slate-300 block mt-1">Credited within 24 hours of checkout</span>
                <div className="absolute top-2 right-2 text-white/10">
                  <span className="material-symbols-outlined text-4xl opacity-15">medical_services</span>
                </div>
              </div>

              <div className="bg-white border border-[#bccabf]/40 rounded-2xl p-4 shadow-xs relative overflow-hidden">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">SaaS Platform Share (20%)</span>
                <strong className="text-2.5xl text-[#ba1a1a] font-mono block mt-1">₹{((revenue + 8000) * 0.2).toLocaleString()}</strong>
                <span className="text-[11px] text-slate-500 block mt-1">Automated licensing & live queue support</span>
                <div className="absolute top-2 right-2 text-[#ba1a1a]/10">
                  <span className="material-symbols-outlined text-4xl opacity-15">hub</span>
                </div>
              </div>
            </div>

            {/* Patient Volumes Performance Bar & Satisfaction Feedbacks */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              <div className="lg:col-span-7 bg-white border border-[#bccabf]/40 px-5 py-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="font-bold text-sm text-[#191c1b] pb-2 border-b border-slate-100 flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[#006c46] text-[18px]">family_restroom</span>
                  Patient Flow Analytics & Rating Highlights
                </h4>

                <div className="space-y-3 font-sans text-xs">
                  <div className="flex justify-between font-semibold border-b border-slate-50 pb-2">
                    <span className="text-slate-500">Total Consultations Session Today</span>
                    <strong className="text-slate-800">{patients.filter(p => p.status === "completed").length} Completed</strong>
                  </div>
                  <div className="flex justify-between font-semibold border-b border-slate-50 pb-2">
                    <span className="text-slate-500">Consultation Fee Ticket Price</span>
                    <strong className="text-slate-800">₹{doctors.find(d => d.id === "doc-sharma")?.fee || 500} per patient</strong>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-500">Wait-time SLA Target Score</span>
                    <strong className="text-emerald-700">98% Efficient</strong>
                  </div>

                  {/* Hourly peak simulation */}
                  <div className="bg-[#f0fcf5] border border-[#24a872]/15 rounded-xl p-3.5 mt-2 space-y-2">
                    <strong className="text-xs text-[#006c46] block font-sans">Lobby Wait Peak Hours Tracking</strong>
                    <div className="flex items-end justify-between h-20 px-2 pt-2 gap-2 text-[10px] font-mono text-slate-400">
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-[#bccabf] rounded-t min-h-[10px] h-[30%]"></div>
                        <span>AM</span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-[#006c46] rounded-t min-h-[10px] h-[90%]"></div>
                        <span className="text-[#006c46] font-bold">LUNCH</span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-[#bccabf] rounded-t min-h-[10px] h-[45%]"></div>
                        <span>PM</span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-[#bccabf] rounded-t min-h-[10px] h-[20%]"></div>
                        <span>NIGHT</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Patient feedbacks aggregate */}
              <div className="lg:col-span-5 bg-white border border-[#bccabf]/40 px-5 py-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="font-bold text-sm text-[#191c1b] pb-2 border-b border-slate-100 flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[#006c46] text-[18px]">forum</span>
                  Real-time Patient Feedbacks (★)
                </h4>

                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {feedbacks.length > 0 ? (
                    feedbacks.map(f => (
                      <div key={f.id} className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 relative">
                        <div className="flex justify-between items-center font-bold text-slate-800 mb-1">
                          <span>{f.patientName}</span>
                          <span className="text-emerald-700">★ {f.doctorRating}/5</span>
                        </div>
                        <p className="italic text-[11px]">"{f.comments}"</p>
                        <div className="text-[9px] text-[#5d5f5f] mt-1 font-semibold">
                          Wait Rating: {f.waitTimeRating}/5 • Facility Rating: {f.facilityRating}/5
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-400 italic">No reviews compiled for today's municipal shift.</div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

      </div>

    </div>
  );
}
