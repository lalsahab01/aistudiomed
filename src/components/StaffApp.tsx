/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Doctor, Patient, ClinicReport, StaffMember, StaffActivity } from "../types";

interface StaffAppProps {
  doctors: Doctor[];
  patients: Patient[];
  onAddPatient: (patientData: Omit<Patient, "id" | "tokenNumber" | "status" | "entryTime" | "medications" | "diagnosis" | "notes"> & { status?: Patient["status"]; tokenNumber?: number }) => Patient;
  onUpdatePatientStatus: (patientId: string, status: Patient["status"], additionalFields?: Partial<Patient>) => void;
  onCollectPayment: (patientId: string, amount: number, method: "Cash" | "UPI") => void;
  onAnnounceDelay: (minutes: number, customMessage?: string) => void;
  revenue: number;
  staffMembers: StaffMember[];
  setStaffMembers: React.Dispatch<React.SetStateAction<StaffMember[]>>;
  staffActivities: StaffActivity[];
  setStaffActivities: React.Dispatch<React.SetStateAction<StaffActivity[]>>;
}

export default function StaffApp({
  doctors,
  patients,
  onAddPatient,
  onUpdatePatientStatus,
  onCollectPayment,
  onAnnounceDelay,
  revenue,
  staffMembers,
  setStaffMembers,
  staffActivities,
  setStaffActivities
}: StaffAppProps) {
  
  // Operator Authentication States
  const [loggedInStaff, setLoggedInStaff] = useState<StaffMember | null>(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  // Navigation Tabs: 'queue' | 'register' | 'payments' | 'reports'
  const [activeTab, setActiveTab] = useState<"queue" | "register" | "payments" | "reports">("queue");

  // Modals & Popups Local State
  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentPatient, setPaymentPatient] = useState<Patient | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(500);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "UPI">("UPI");

  // Walk-In and Pending Patient Assignment triggers
  const [walkPaymentMethod, setWalkPaymentMethod] = useState<"Cash" | "UPI">("Cash");
  const [clearingOnlinePatient, setClearingOnlinePatient] = useState<Patient | null>(null);
  const [decidedTokenNumber, setDecidedTokenNumber] = useState<number>(14);
  const [clearingPaymentMethod, setClearingPaymentMethod] = useState<"Cash" | "UPI">("Cash");
  const [staffDelayMinutes, setStaffDelayMinutes] = useState<number>(15);
  const [staffDelayReason, setStaffDelayReason] = useState<string>("heavy registration queue and emergency cases");
  const [showStaffDelayModal, setShowStaffDelayModal] = useState<boolean>(false);

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  // Quick Walk-in form states
  const [walkPhone, setWalkPhone] = useState("");
  const [walkName, setWalkName] = useState("");
  const [walkAge, setWalkAge] = useState("");
  const [walkGender, setWalkGender] = useState<"Male" | "Female" | "Other">("Male");
  const [walkDocId, setWalkDocId] = useState("doc-sharma");
  const [walkReason, setWalkReason] = useState("");
  const [foundReturning, setFoundReturning] = useState(false);

  // PDF report indicator simulation
  const [downloadState, setDownloadState] = useState<"idle" | "preparing" | "saved">("idle");

  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkName || !walkPhone) return;

    const fee = doctors.find(d => d.id === walkDocId)?.fee || 500;

    // Register Patient with the selected payment method
    const registered = onAddPatient({
      name: walkName,
      phone: walkPhone,
      age: parseInt(walkAge) || 30,
      gender: walkGender,
      reason: walkReason,
      paymentAmount: fee,
      paymentMethod: walkPaymentMethod
    });

    // Auto clear & collect payment in-hand before entering chamber query
    onCollectPayment(registered.id, fee, walkPaymentMethod);

    // Sync activity to Doctor's compliance ledger
    const freshAct: StaffActivity = {
      id: "act-" + Date.now(),
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      operatorName: loggedInStaff?.name || "Front Desk",
      action: "Register Walk-in & Collect In-hand",
      details: `Queued Walk-in & Collected fee ₹${fee} via ${walkPaymentMethod} for ${walkName} (#${registered.tokenNumber})`,
      approved: true
    };
    setStaffActivities(prev => [...prev, freshAct]);

    // Reset fields
    setWalkName("");
    setWalkPhone("");
    setWalkAge("");
    setWalkGender("Male");
    setWalkReason("");
    setFoundReturning(false);
    
    // Close modal if triggered from modal, or switch tab
    setShowAddModal(false);
    setActiveTab("queue");
  };

  const handlePhoneType = (val: string) => {
    const cleaned = val.replace(/\D/g, "");
    setWalkPhone(cleaned);

    if (cleaned === "9876543210") {
      setFoundReturning(true);
      setWalkName("Rajesh Kumar");
      setWalkAge("38");
      setWalkGender("Male");
      setWalkReason("Fever & Cold");
    } else {
      setFoundReturning(false);
    }
  };

  // Payment triggers completion
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentPatient) return;

    onCollectPayment(paymentPatient.id, paymentAmount, paymentMethod);
    onUpdatePatientStatus(paymentPatient.id, "completed");

    // Sync activity to Doctor's compliance ledger
    const freshAct: StaffActivity = {
      id: "act-" + Date.now(),
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      operatorName: loggedInStaff?.name || "Front Desk",
      action: "Clearance Checkout",
      details: `Collected checkout fee ₹${paymentAmount} via ${paymentMethod} for ${paymentPatient.name} (#${paymentPatient.tokenNumber})`,
      approved: true
    };
    setStaffActivities(prev => [...prev, freshAct]);

    setPaymentPatient(null);
  };

  const handleClearOnlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clearingOnlinePatient) return;

    // Collect payment representation
    onCollectPayment(clearingOnlinePatient.id, clearingOnlinePatient.paymentAmount, clearingPaymentMethod);

    // Enter into standard waiting queue with decided token configuration
    onUpdatePatientStatus(clearingOnlinePatient.id, "waiting", {
      tokenNumber: decidedTokenNumber,
      paymentMethod: clearingPaymentMethod
    });

    // Sync activity to compliance journal
    const freshAct: StaffActivity = {
      id: "act-" + Date.now(),
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      operatorName: loggedInStaff?.name || "Front Desk",
      action: "Assign Token & Clear Online Booking",
      details: `Cleared front lobby queue for online booked patient: ${clearingOnlinePatient.name}. Collected ₹${clearingOnlinePatient.paymentAmount} via ${clearingPaymentMethod}; Assigned Token #${decidedTokenNumber}`,
      approved: true
    };
    setStaffActivities(prev => [...prev, freshAct]);

    // Reset clearing state
    setClearingOnlinePatient(null);
  };

  const currentChamberPatient = patients.find(p => p.status === "in-chamber");
  const waitingPatients = patients.filter(p => p.status === "waiting");
  const completedPatients = patients.filter(p => p.status === "completed");

  const nowServingNum = currentChamberPatient?.tokenNumber || 14;

  const simulatePDFDownload = () => {
    setDownloadState("preparing");
    setTimeout(() => {
      setDownloadState("saved");
      setTimeout(() => setDownloadState("idle"), 2500);
    }, 1500);
  };

  // Secure Frontline Operator Login gate
  if (!loggedInStaff) {
    return (
      <div className="bg-[#f2f5f3] flex-grow flex items-center justify-center p-4 md:p-8 overflow-y-auto w-full h-full min-h-[500px] selection:bg-[#24a872]/20 font-sans">
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          
          {/* Left panel explaining login credentials */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#004d31] to-[#002e1d] text-white rounded-2xl p-6 flex flex-col justify-between shadow-md">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-emerald-400 text-3xl">terminal</span>
                <span className="font-extrabold tracking-tight text-lg">Medikue+ Frontline</span>
              </div>
              <h3 className="font-bold text-xl leading-tight">Clinic Queue Kiosk Terminal</h3>
              <p className="text-xs text-emerald-300 mt-2 leading-relaxed">Authorized operator console. Log in to manage patient token slips, verify QR registrants, and audit UPI digital deposits.</p>

              {/* Guide to test users */}
              <div className="mt-6 bg-[#001f12]/50 rounded-xl p-4 border border-emerald-800 space-y-2 text-xs">
                <p className="font-bold text-emerald-300 select-none">Operational Registry Accounts:</p>
                
                {/* Seed users print */}
                <div className="divide-y divide-emerald-900/40 text-[11px] leading-relaxed">
                  {staffMembers.map(user => (
                    <div key={user.id} className="py-2 first:pt-0">
                      <div className="flex justify-between items-center">
                        <strong className="text-white">{user.name}</strong>
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${user.activeStatus ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/30 text-amber-300 font-bold animate-pulse"}`}>
                          {user.activeStatus ? "APPROVED" : "BLOCKED"}
                        </span>
                      </div>
                      <p className="text-emerald-400">Username: <code className="font-mono bg-emerald-950 px-1 rounded">{user.username}</code> | Pass: <span className="font-mono bg-emerald-950 px-1 rounded">{user.password}</span></p>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-emerald-400 pt-1 italic select-none">Tip: If you onboard a new staff account as a Doctor, it will instantly list here in synchronized state!</p>
              </div>
            </div>

            <p className="text-[10px] text-emerald-400 font-mono mt-6 select-none">NODEID: BLR-TERMINAL-04 • SYNCHRONIZED</p>
          </div>

          {/* Right login card */}
          <div className="md:col-span-7 bg-white border border-[#bccabf]/40 rounded-2xl p-6 md:p-8 flex flex-col justify-center shadow-lg">
            <h4 className="font-bold text-xl text-[#006c46] mb-1 select-none">Clinic Operator Authentication</h4>
            <p className="text-xs text-slate-500 mb-6 select-none">Enter secure credentials assigned to your clinical role profile.</p>

            {loginError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl mb-4 leading-relaxed font-semibold">
                <strong>{loginError.includes("ACCESS DENIED") ? "🚨 Access Denied" : "⚠️ Authentication Restraint"}</strong>
                <p className="font-normal mt-0.5">{loginError}</p>
              </div>
            )}

            <form onSubmit={e => e.preventDefault()} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">System Operator Username</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-2 text-[20px] select-none">badge</span>
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={e => setUsernameInput(e.target.value)}
                    placeholder="e.g. sunil"
                    className="w-full h-10 pl-10 pr-3 bg-slate-50 border border-slate-300 rounded-lg text-xs leading-none focus:outline-none focus:border-[#006c46]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Security Passcode</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-2 text-[20px] select-none">lock</span>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full h-10 pl-10 pr-3 bg-slate-50 border border-slate-300 rounded-lg text-xs leading-none focus:outline-none focus:border-[#006c46]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!usernameInput || !passwordInput) {
                    setLoginError("Please fill in both operator credentials.");
                    return;
                  }
                  const match = staffMembers.find(s => s.username?.toLowerCase() === usernameInput.toLowerCase() && s.password === passwordInput);
                  if (!match) {
                    setLoginError("Invalid terminal access credentials. Please verify your operator ID and password.");
                    return;
                  }
                  if (!match.activeStatus) {
                    setLoginError("ACCESS DENIED: Credentials verified, but registration requires Doctor's active login approval activation. Please check with Dr. Sharma.");
                    return;
                  }

                  // Successful login
                  setLoggedInStaff(match);
                  setLoginError("");
                  
                  // Log event
                  const freshAct = {
                    id: "act-" + Date.now(),
                    timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                    operatorName: match.name,
                    action: "Kiosk Login",
                    details: "Frontdesk operator authenticated. Queue session synchronized.",
                    approved: true
                  };
                  setStaffActivities(prev => [...prev, freshAct]);
                }}
                className="w-full h-11 bg-[#006c46] hover:bg-[#005234] text-white font-bold rounded-xl shadow-sm cursor-pointer transition-colors mt-2 text-xs flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">vpn_key</span>
                Authenticate Secure Terminal Node
              </button>
            </form>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f7faf8] h-full flex flex-col relative md:flex-row text-[#191c1b] font-sans selection:bg-[#24a872]/20">
      
      {/* Side Navigation Control (Desktop / Tablet view) */}
      <nav className="hidden md:flex flex-col shrink-0 bg-white border-r border-[#bccabf]/30 w-64 p-4 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#bccabf]/30">
          <div className="w-10 h-10 rounded-full bg-[#24a872]/20 text-[#006c46] border border-[#24a872]/30 flex items-center justify-center font-bold text-sm shrink-0">
            DS
          </div>
          <div>
            <h2 className="font-bold text-sm text-[#006c46]">Desk System</h2>
            <p className="text-[11px] text-[#5d5f5f]">Staff Terminal • Dr. Sharma</p>
          </div>
        </div>

        <div className="flex-grow space-y-1">
          <button
            onClick={() => setActiveTab("queue")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold select-none transition-all ${
              activeTab === "queue"
                ? "bg-[#d7e6de]/70 text-[#006c46] border border-[#24a872]/20"
                : "text-[#3d4a41] hover:bg-[#eceeec]/40"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">reorder</span>
            Live Queue OS
          </button>
          <button
            onClick={() => {
              setActiveTab("register");
              setFoundReturning(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold select-none transition-all ${
              activeTab === "register"
                ? "bg-[#d7e6de]/70 text-[#006c46] border border-[#24a872]/20"
                : "text-[#3d4a41] hover:bg-[#eceeec]/40"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">person_add</span>
            Manual Registration
          </button>
          <button
            onClick={() => setActiveTab("payments")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold select-none transition-all ${
              activeTab === "payments"
                ? "bg-[#d7e6de]/70 text-[#006c46] border border-[#24a872]/20"
                : "text-[#3d4a41] hover:bg-[#eceeec]/40"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">payments</span>
            Payments QR
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold select-none transition-all ${
              activeTab === "reports"
                ? "bg-[#d7e6de]/70 text-[#006c46] border border-[#24a872]/20"
                : "text-[#3d4a41] hover:bg-[#eceeec]/40"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">assessment</span>
            ClinicFlow Reports
          </button>
        </div>

        <div className="pt-4 border-t border-[#bccabf]/20 space-y-3 select-none">
          <div className="bg-[#eceeec] p-3 rounded-lg text-xs text-[#3d4a41] space-y-1">
            <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block">Active Operator Context</span>
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {loggedInStaff?.name}
            </div>
            <p className="text-[10px] text-slate-500 font-mono italic leading-none">{loggedInStaff?.role}</p>
          </div>

          <button
            onClick={() => {
              setLoggedInStaff(null);
              setUsernameInput("");
              setPasswordInput("");
            }}
            className="w-full bg-[#ffdad6] hover:bg-[#ffb4ab] text-[#93000a] text-[10px] font-bold py-2 rounded-lg cursor-pointer transition-colors border border-red-200 uppercase tracking-wider"
          >
            Lock Operator Session
          </button>
        </div>
      </nav>

      {/* Main Interactive Flow Screen Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Mobile Header indicator */}
        <div className="md:hidden bg-white border-b border-[#e6e9e7] px-4 py-3 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006c46] text-xl font-bold">desk_phone</span>
            <h2 className="font-bold text-[#006c46] text-base">Front-Desk OS</h2>
          </div>
          <span className="bg-[#f0fdfa] text-[#006c46] font-semibold text-xs px-2.5 py-0.5 rounded-full border border-[#24a872]/20">
            Token #{nowServingNum} Active
          </span>
        </div>

        {/* Tab content renderer */}
        <div className="flex-grow overflow-y-auto p-4 md:p-6 space-y-6">
          
          {/* QUEUE TAB */}
          {activeTab === "queue" && (
            <div className="space-y-4 max-w-4xl mx-auto">
              
              {/* Sticky Action Panel */}
              <div className="bg-white p-4 rounded-xl border border-[#bccabf]/30 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-xs">
                <div>
                  <h2 className="font-bold text-lg text-[#191c1b]">Reception Queue Board</h2>
                  <p className="text-xs text-[#5d5f5f]">Drag, check in, announce clinic delays easily.</p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="flex-grow sm:flex-grow-0 bg-[#006c46] hover:bg-[#0f766e] text-white px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 shadow-xs shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px] font-bold">add</span>
                    Add Patient
                  </button>
                  {/* Custom delay broadcaster trigger */}
                  <button
                    onClick={() => setShowStaffDelayModal(true)}
                    className="flex-grow sm:flex-grow-0 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-xs shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#ba1a1a]">campaign</span>
                    <span>Broadcast Delay ({staffDelayMinutes}m)</span>
                  </button>
                </div>
              </div>

              {/* PENDING ONLINE REGISTRANTS (UNPAID) */}
              {patients.filter(p => p.status === "unpaid-online").length > 0 && (
                <div className="bg-amber-50/70 border border-amber-300/65 rounded-xl p-4 space-y-3 animate-fade-in shadow-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-amber-800 flex items-center gap-1 uppercase tracking-wide">
                      <span className="material-symbols-outlined text-[16px] align-middle">pending_actions</span>
                      <span>Online Registrations Pending Fee Clearance</span>
                    </span>
                    <span className="text-[10px] bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full font-bold">
                      {patients.filter(p => p.status === "unpaid-online").length} Pending Desk
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {patients.filter(p => p.status === "unpaid-online").map(pat => (
                      <div key={pat.id} className="bg-white border border-amber-200 rounded-lg p-3 flex justify-between items-center shadow-xs">
                        <div>
                          <h4 className="font-bold text-xs text-slate-800">{pat.name}</h4>
                          <p className="text-[10px] text-slate-500 mt-0.5">{pat.phone} • Age {pat.age} • {pat.reason || "General Consult"}</p>
                          <span className="inline-flex mt-1.5 text-[9px] text-amber-800 bg-amber-50 font-bold px-1.5 py-0.5 rounded border border-amber-500/15 uppercase">
                            Tentative slot (Unpaid)
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            setClearingOnlinePatient(pat);
                            const nextAvailToken = patients.length > 0 ? Math.max(...patients.map(p => p.tokenNumber)) + 1 : 14;
                            setDecidedTokenNumber(nextAvailToken);
                          }}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] px-3.5 py-2 rounded-lg transition-all active:scale-95 cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span className="material-symbols-outlined text-[14px]">point_of_sale</span>
                          <span>Clear Slot</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Waiting list table */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs text-[#5d5f5f] px-1">
                  <span className="font-semibold text-[#191c1b]">{waitingPatients.length + (currentChamberPatient ? 1 : 0)} Patients Active in List</span>
                  <span>Last refreshed: Just Now</span>
                </div>

                {/* CURRENT IN-CHAMBER HIGHLIGHT */}
                {currentChamberPatient && (
                  <div className="bg-[#d7e6de]/40 border border-[#006c46]/30 rounded-xl p-4 flex justify-between items-center relative overflow-hidden shadow-xs">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#006c46]"></div>
                    <div className="flex items-center gap-3">
                      <div className="bg-white border border-[#24a872]/20 rounded-lg p-2 flex flex-col items-center justify-center min-w-[56px] text-center">
                        <span className="text-[10px] text-[#5d5f5f] font-semibold uppercase tracking-wider">Token</span>
                        <span className="text-xl font-bold text-[#006c46]">#{currentChamberPatient.tokenNumber}</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-base text-[#191c1b] flex items-center gap-2">
                          {currentChamberPatient.name}
                          <span className="font-hindi text-xs text-[#3e4947] font-normal">{currentChamberPatient.hindiName}</span>
                        </h4>
                        <p className="text-xs text-[#5d5f5f] mt-0.5">{currentChamberPatient.age}M • {currentChamberPatient.reason}</p>
                        <span className="inline-flex items-center gap-1 bg-[#24a872]/20 text-[#006c46] text-[10px] font-bold px-2 py-0.5 rounded-full mt-2 border border-[#24a872]/30">
                          <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>door_open</span>
                          IN CHAMBER
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setPaymentPatient(currentChamberPatient);
                          setPaymentAmount(currentChamberPatient.paymentAmount);
                        }}
                        title="Mark checkout check complete & gather cash/UPI fee"
                        className="bg-[#006c46] hover:bg-[#0f766e] text-white p-2.5 rounded-lg active:scale-95 transition-all text-sm shrink-0"
                      >
                        <span className="material-symbols-outlined text-lg align-middle" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
                      </button>
                      <button
                        onClick={() => onUpdatePatientStatus(currentChamberPatient.id, "absent")}
                        title="Mark current caller absent"
                        className="bg-white hover:bg-rose-50 border border-[#ba1a1a]/30 text-[#ba1a1a] p-2.5 rounded-lg active:scale-95 transition-all"
                      >
                        <span className="material-symbols-outlined text-lg align-middle">block</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* WAITING LIST */}
                {waitingPatients.length === 0 && !currentChamberPatient ? (
                  <div className="text-center p-8 bg-white rounded-xl border border-[#bccabf]/30">
                    <span className="material-symbols-outlined text-neutral-400 text-4xl mb-2">hotel_class</span>
                    <h5 className="font-bold text-sm">No waiting patients left!</h5>
                    <p className="text-xs text-[#5d5f5f] mt-1">Great job front-desk. Press '+ Add Patient' to book next queue.</p>
                  </div>
                ) : (
                  waitingPatients.map(pat => (
                    <div
                      key={pat.id}
                      className="bg-white border border-[#bccabf]/40 rounded-xl p-4 flex justify-between items-center hover:border-[#24a872]/50 transition-all duration-150"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-[#f0fdfa] border border-[#bccabf]/20 rounded-lg p-2 flex flex-col items-center justify-center min-w-[56px] text-center">
                          <span className="text-[10px] text-[#5d5f5f] font-semibold uppercase tracking-wider">Token</span>
                          <span className="text-lg font-bold text-[#191c1b]">#{pat.tokenNumber}</span>
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-[#191c1b]">{pat.name}</h4>
                          <p className="text-xs text-[#5d5f5f] mt-0.5">{pat.age}Yrs • {pat.gender} • {pat.reason || "General Checkup"}</p>
                          <span className="inline-flex items-center gap-1 bg-[#f2f4f2] text-[#3d4a41] text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1.5">
                            <span className="material-symbols-outlined text-[12px]">schedule</span>
                            WAITING
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {staffActivities.some(a => a.patientId === pat.id && !a.approved) ? (
                          <span className="text-[10px] font-extrabold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 animate-pulse uppercase flex items-center gap-1 shrink-0 select-none">
                            <span className="material-symbols-outlined text-[13px] animate-spin">sync</span>
                            <span>Awaiting Doc Approval</span>
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                const freshAct = {
                                  id: "act-entry-" + Date.now(),
                                  timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
                                  operatorName: loggedInStaff?.name || "Front Desk Staff",
                                  action: "Walk-in Patient Entry Request",
                                  details: `Requesting acceptance to admit ${pat.name} (Token #${pat.tokenNumber}) into the Doctor's Chamber`,
                                  approved: false,
                                  patientId: pat.id,
                                };
                                setStaffActivities(prev => [...prev, freshAct]);
                              }}
                              title="Request Doctor to admit into consultation chamber"
                              className="bg-[#f0fdfa] hover:bg-emerald-100 text-[#006c46] border border-[#24a872]/20 p-2.5 rounded-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center"
                            >
                              <span className="material-symbols-outlined text-lg align-middle" style={{ fontVariationSettings: "'FILL' 1" }}>meeting_room</span>
                            </button>
                            <button
                              onClick={() => onUpdatePatientStatus(pat.id, "absent")}
                              title="Mark patient as absent"
                              className="bg-slate-50 hover:bg-slate-100 text-[#5d5f5f] p-2.5 rounded-lg active:scale-95 transition-all border border-[#bccabf]/30 cursor-pointer flex items-center justify-center"
                            >
                              <span className="material-symbols-outlined text-lg align-middle">block</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom statistics panel */}
              <div className="bg-[#eceeec] border border-[#bccabf]/30 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3 text-[#191c1b] font-semibold text-xs mt-4">
                <span>In Queue Chamber: <strong>{waitingPatients.length + (currentChamberPatient ? 1 : 0)} Patients</strong></span>
                <span className="hidden sm:inline text-slate-400">|</span>
                <span>Visits Done Today: <strong>{completedPatients.length} Checked out</strong></span>
                <span className="hidden sm:inline text-slate-400">|</span>
                <span className="text-[#006c46] font-bold text-sm">Total Revenue Taken: ₹{revenue.toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* MANUAL REGISTRATION TAB */}
          {activeTab === "register" && (
            <div className="max-w-md mx-auto bg-white border border-[#bccabf]/40 rounded-xl p-5 md:p-6 shadow-sm">
              <div className="mb-4">
                <h3 className="font-bold text-lg text-[#006c46]">Desk Registration Form</h3>
                <p className="text-xs text-[#5d5f5f]">Quick patient walk-in registry. Auto pre-fills matching details.</p>
              </div>

              <form onSubmit={handleWalkInSubmit} className="space-y-4">
                {/* Phone number */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#191c1b]">Phone Number</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="Enter 10-digit phone"
                    value={walkPhone}
                    onChange={(e) => handlePhoneType(e.target.value)}
                    className="w-full h-11 border border-[#bccabf] rounded-lg px-3 text-sm focus:border-[#006c46] outline-none"
                  />
                  {foundReturning && (
                    <div className="flex items-center gap-1.5 p-2 bg-[#d7e6de]/70 rounded-lg mt-1 border border-[#24a872]/20 text-[#00341f] text-xs font-bold leading-none animate-fade-in">
                      <span className="material-symbols-outlined text-[16px] text-[#006c46]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <span>Returning patient found: Rajesh Kumar</span>
                    </div>
                  )}
                </div>

                {/* Patient Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#191c1b]">Patient Name</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Rajesh Kumar"
                    value={walkName}
                    disabled={foundReturning}
                    onChange={(e) => setWalkName(e.target.value)}
                    className={`w-full h-11 border rounded-lg px-3 text-sm outline-none ${
                      foundReturning ? "bg-[#f2f4f2] text-[#5d5f5f] border-slate-200 cursor-not-allowed" : "border-[#bccabf] focus:border-[#006c46]"
                    }`}
                  />
                </div>

                {/* Age & Gender row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#191c1b]">Age (Yrs)</label>
                    <input
                      type="number"
                      required
                      placeholder="Age"
                      value={walkAge}
                      disabled={foundReturning}
                      onChange={(e) => setWalkAge(e.target.value)}
                      className={`w-full h-11 border rounded-lg px-3 text-sm outline-none ${
                        foundReturning ? "bg-[#f2f4f2] text-[#5d5f5f] border-slate-200 cursor-not-allowed" : "border-[#bccabf] focus:border-[#006c46]"
                      }`}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#191c1b]">Gender</label>
                    <div className="flex h-11 border border-[#bccabf] rounded-[#lg] overflow-hidden divide-x divide-[#bccabf]/40">
                      {["Male", "Female", "Other"].map(g => (
                        <button
                          key={g}
                          type="button"
                          disabled={foundReturning}
                          onClick={() => setWalkGender(g as any)}
                          className={`flex-1 text-[11px] font-semibold select-none ${
                            walkGender === g ? "bg-[#eceeec] text-[#006c46]" : "bg-white text-slate-600"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Doctor Select */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#191c1b]">Assign Doctor Cabin</label>
                  <select
                    value={walkDocId}
                    onChange={(e) => setWalkDocId(e.target.value)}
                    className="w-full h-11 border border-[#bccabf] bg-white rounded-lg px-2 text-sm focus:border-[#006c46] outline-none"
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.specialty})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reason */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#191c1b]">Reason Cabin Visit</label>
                  <input
                    type="text"
                    placeholder="E.g. Cold, Fever"
                    value={walkReason}
                    onChange={(e) => setWalkReason(e.target.value)}
                    className="w-full h-11 border border-[#bccabf] rounded-lg px-3 text-sm focus:border-[#006c46] outline-none"
                  />
                </div>

                {/* Immediate Payment collection selector */}
                <div className="bg-[#f0f4f1] border border-[#bccabf]/30 p-3 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700">Immediate In-Hand Fee Collection:</span>
                    <span className="text-xs font-extrabold text-[#006c46] bg-emerald-50 px-1.5 py-0.5 rounded border border-[#24a872]/20">
                      ₹{doctors.find(d => d.id === walkDocId)?.fee || 500}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWalkPaymentMethod("Cash")}
                      className={`h-10 text-xs font-bold rounded-lg flex items-center justify-center gap-1 border cursor-pointer transition-all ${
                        walkPaymentMethod === "Cash"
                          ? "bg-white border-[#24a872] text-[#006c46] shadow-xs font-extrabold"
                          : "bg-white/40 border-slate-200 text-slate-500 hover:bg-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">payments</span>
                      <span>Cash In-Hand</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWalkPaymentMethod("UPI")}
                      className={`h-10 text-xs font-bold rounded-lg flex items-center justify-center gap-1 border cursor-pointer transition-all ${
                        walkPaymentMethod === "UPI"
                          ? "bg-white border-[#24a872] text-[#006c46] shadow-xs font-extrabold"
                          : "bg-white/40 border-slate-200 text-slate-500 hover:bg-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
                      <span>UPI Scan</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white py-3 rounded-lg text-sm font-semibold transition-transform active:scale-95 mt-4 flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  Add &amp; Collect Fee ₹{doctors.find(d => d.id === walkDocId)?.fee || 500}
                </button>
              </form>
            </div>
          )}

          {/* PAYMENTS TAB */}
          {activeTab === "payments" && (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="bg-white p-4 rounded-xl border border-[#bccabf]/30 shadow-xs">
                <h3 className="font-bold text-lg text-[#006c46]">Ready Payments & Checkout</h3>
                <p className="text-xs text-[#5d5f5f]">Patients scheduled or completed awaiting fee clearance.</p>
              </div>

              <div className="bg-white border border-[#bccabf]/40 rounded-xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-sm divide-y divide-[#bccabf]/40">
                  <thead className="bg-[#f2f4f2] text-xs font-semibold text-[#3d4a41]">
                    <tr>
                      <th className="p-3">Token</th>
                      <th className="p-3">Patient Name</th>
                      <th className="p-3">Cabin Fee</th>
                      <th className="p-3">Payment Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {patients.filter(p => p.status !== "completed").map(pat => (
                      <tr key={pat.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-mono font-bold text-[#006c46]">#{pat.tokenNumber}</td>
                        <td className="p-3">
                          <span className="font-bold">{pat.name}</span>
                          <span className="text-xs text-[#5d5f5f] block">{pat.reason}</span>
                        </td>
                        <td className="p-3 font-semibold">₹{pat.paymentAmount}</td>
                        <td className="p-3">
                          <span className="bg-[#ffdad6] text-[#ba1a1a] px-2.5 py-0.5 rounded-full text-xs font-semibold border border-rose-200">
                            Unpaid
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => {
                              setPaymentPatient(pat);
                              setPaymentAmount(pat.paymentAmount);
                            }}
                            className="bg-[#24a872] hover:bg-[#006c46] text-white px-3.5 py-1.5 rounded-md text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                          >
                            Collect
                          </button>
                        </td>
                      </tr>
                    ))}
                    {patients.filter(p => p.status === "completed").map(pat => (
                      <tr key={pat.id} className="opacity-70 bg-slate-50/50">
                        <td className="p-3 font-mono">#{pat.tokenNumber}</td>
                        <td className="p-3 font-medium text-slate-500">{pat.name}</td>
                        <td className="p-3">₹{pat.paymentAmount}</td>
                        <td className="p-3">
                          <span className="bg-[#d7e6de] text-[#006c46] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                            Cleared ({pat.paymentMethod})
                          </span>
                        </td>
                        <td className="p-3 text-right text-xs text-slate-400">Approved</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REPORTS TAB */}
          {activeTab === "reports" && (
            <div className="max-w-4xl mx-auto space-y-6">
              
              {/* Daily Report Title details */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="font-bold text-2xl">Daily Clinic Reports</h2>
                  <p className="text-sm text-[#5d5f5f]">Clinic OS Performance &amp; Revenue Overview</p>
                </div>
                
                <div className="inline-flex bg-[#eceeec] border border-[#bccabf] rounded-lg p-1">
                  <button className="bg-white text-slate-900 border border-[#bccabf]/30 text-xs px-3 py-1 rounded font-semibold shadow-xs">Today</button>
                  <button className="text-[#3d4a41] text-xs px-3 py-1 font-semibold hover:bg-slate-100 rounded">Yesterday</button>
                  <button className="text-[#3d4a41] text-xs px-3 py-1 font-semibold hover:bg-slate-100 rounded">Custom</button>
                </div>
              </div>

              {/* Stat card block grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-4 flex flex-col gap-1 shadow-xs">
                  <span className="text-xs text-[#5d5f5f] font-semibold">Total Patients Managed</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold">{patients.length + 31}</span>
                    <span className="bg-[#24a872]/20 text-[#006c46] text-xs font-semibold px-1 rounded flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[12px] font-bold">arrow_upward</span> 12%
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">Compared to yesterday (42)</span>
                </div>

                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-4 flex flex-col gap-1 shadow-xs">
                  <span className="text-xs text-[#5d5f5f] font-semibold">Total Cleared Revenue</span>
                  <span className="text-3xl font-bold">₹{(revenue + 8000).toLocaleString()}</span>
                  <div className="flex gap-2 text-[10px] text-[#5d5f5f]">
                    <span>Cash: ₹8,000</span>
                    <span>•</span>
                    <span>UPI: ₹{revenue.toLocaleString()}</span>
                  </div>
                </div>

                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-4 flex flex-col gap-1 shadow-xs">
                  <span className="text-xs text-[#5d5f5f] font-semibold">Average Waiting Time</span>
                  <span className="text-3xl font-bold">22 min</span>
                  <span className="text-[10px] text-emerald-600 font-semibold">Target limit set: &lt; 30m</span>
                </div>

                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-4 flex flex-col gap-1 shadow-xs justify-center">
                  <span className="text-xs text-[#5d5f5f] font-semibold">Hour Peak Density</span>
                  <span className="text-base font-bold text-[#006c46] leading-tight">11:00 AM - 12:00 PM</span>
                  <span className="text-[10px] text-[#3d4a41]">Holds 14 patients peak cases</span>
                </div>

              </div>

              {/* Bar charts per hour & patient list layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Visual statistics representation */}
                <div className="bg-white border border-[#bccabf]/30 rounded-xl p-5 lg:col-span-5 flex flex-col gap-4 shadow-xs">
                  <h4 className="font-bold text-sm">Patient Distribution Per Hour</h4>
                  
                  {/* Vertical bar bars matching screenshots */}
                  <div className="h-44 border-b border-[#bccabf]/50 flex items-end justify-between relative pb-1">
                    <div className="absolute left-0 top-0 bottom-0 text-[10px] text-slate-400 flex flex-col justify-between h-full select-none">
                      <span>15</span>
                      <span>10</span>
                      <span>5</span>
                      <span>0</span>
                    </div>

                    <div className="flex-1 ml-6 h-full flex items-end justify-between gap-1.5">
                      {/* Bars with standard category estimates height */}
                      <div className="flex-1 bg-emerald-100 rounded-t h-[20%]" title="9AM: 3 patients"></div>
                      <div className="flex-1 bg-[#24a872]/50 rounded-t h-[60%]" title="10AM: 9 patients"></div>
                      <div className="flex-1 bg-[#006c46] rounded-t h-[90%]" title="11AM: 14 patients"></div>
                      <div className="flex-1 bg-[#24a872]/80 rounded-t h-[50%]" title="12PM: 7 patients"></div>
                      <div className="flex-1 bg-emerald-100 rounded-t h-[30%]" title="1PM: 5 patients"></div>
                      <div className="flex-1 bg-slate-100 rounded-t h-[10%]" title="2PM: 1 patient"></div>
                      <div className="flex-1 bg-[#24a872] rounded-t h-[40%]" title="3PM: 6 patients"></div>
                    </div>
                  </div>

                  <div className="flex justify-between text-[10px] text-[#5d5f5f] font-semibold pl-6 select-none">
                    <span>9A</span>
                    <span>10A</span>
                    <span>11A</span>
                    <span>12P</span>
                    <span>1P</span>
                    <span>2P</span>
                    <span>3P</span>
                  </div>
                </div>

                <div className="bg-white border border-[#bccabf]/30 rounded-xl overflow-hidden lg:col-span-7 flex flex-col shadow-xs">
                  <div className="p-4 border-b border-[#bccabf]/30 flex justify-between items-center bg-slate-50/50">
                    <h4 className="font-bold text-sm">Completed Operations Log</h4>
                    <input
                      type="text"
                      placeholder="Search list..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="border border-[#bccabf] rounded text-[11px] px-2.5 py-1 bg-white outline-none"
                    />
                  </div>
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs divide-y divide-[#bccabf]/30">
                      <thead className="bg-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="p-3">Ref</th>
                          <th className="p-3">Patient</th>
                          <th className="p-3">Visit Reason</th>
                          <th className="p-3">Filing State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {patients.filter(p => !searchTerm || p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(pat => (
                          <tr key={pat.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-[#006c46]">#{pat.tokenNumber}</td>
                            <td className="p-3">
                              <span className="font-bold">{pat.name}</span>
                              <span className="text-[10px] text-slate-400 block">{pat.gender} • {pat.age}</span>
                            </td>
                            <td className="p-3 font-medium text-slate-600">{pat.reason}</td>
                            <td className="p-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                pat.status === "completed"
                                  ? "bg-emerald-100 text-[#006c46]"
                                  : pat.status === "absent"
                                  ? "bg-slate-100 text-slate-500"
                                  : "bg-blue-100 text-blue-700"
                              }`}>
                                {pat.status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* Action Banner */}
              <button
                onClick={simulatePDFDownload}
                className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-xs"
              >
                <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                {downloadState === "idle" && "Download Complete PDF Report"}
                {downloadState === "preparing" && "Preparing Report Document..."}
                {downloadState === "saved" && "Daily PDF Report Saved!"}
              </button>

            </div>
          )}

        </div>

        {/* Dynamic Payment Collector Modal dialog Overlay */}
        {paymentPatient && (
          <div className="fixed inset-0 z-50 bg-[#2d3130]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
            <div className="w-full max-w-md bg-white border border-[#bccabf]/30 rounded-t-xl sm:rounded-xl shadow-lg overflow-hidden flex flex-col max-h-[85vh]">
              
              <div className="px-4 py-3 bg-slate-50 border-b border-[#bccabf]/30 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="bg-[#d7e6de] text-[#00341f] rounded-full w-8 h-8 flex items-center justify-center font-bold text-xs">
                    #{paymentPatient.tokenNumber}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">{paymentPatient.name}</h3>
                    <p className="text-[10px] text-[#5d5f5f]">{paymentPatient.phone}</p>
                  </div>
                </div>
                <button
                  onClick={() => setPaymentPatient(null)}
                  className="p-1 hover:bg-slate-200 rounded-full transition-colors text-slate-500"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="p-4 md:p-6 space-y-5 overflow-y-auto flex-1">
                
                {/* Cash Consultation Fee Amount Input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-500" htmlFor="fee">Consultation Fee (INR)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input
                      id="fee"
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(parseInt(e.target.value) || 0)}
                      className="w-full pl-8 pr-12 py-3 bg-white border border-[#bccabf] rounded-lg font-bold text-lg text-right outline-none focus:border-[#006c46]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">INR</span>
                  </div>
                </div>

                {/* Cash/UPI option selectors */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-slate-500">Pick payment route:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("Cash")}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border transition-all ${
                        paymentMethod === "Cash"
                          ? "border-[#006c46] border-2 bg-[#d7e6de]/30 text-[#006c46] font-semibold"
                          : "border-[#bccabf] bg-white text-slate-600"
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">payments</span>
                      <span className="text-xs">Physical Cash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("UPI")}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border transition-all ${
                        paymentMethod === "UPI"
                          ? "border-[#006c46] border-2 bg-[#d7e6de]/30 text-[#006c46] font-semibold"
                          : "border-[#bccabf] bg-white text-slate-600"
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">qr_code_scanner</span>
                      <span className="text-xs">UPI Scanner</span>
                    </button>
                  </div>
                </div>

                {/* Simulated live scanner QR */}
                {paymentMethod === "UPI" && (
                  <div className="bg-[#f2f4f2] text-center p-4 rounded-lg flex flex-col justify-center items-center gap-3 border border-[#bccabf]/30">
                    <p className="text-xs text-[#303332] font-semibold leading-none">UPI checkout scan endpoints</p>
                    <div className="w-40 h-44 bg-white border border-[#bccabf]/30 p-2 rounded flex items-center justify-center">
                      <img
                        alt="Static UPI checkout scan endpoint"
                        className="w-full h-full object-contain mix-blend-multiply opacity-85"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAEvU5M8Wh1AD4Xv2uORzoIcfNG26-BywtEriRmRTQjsTYPRl0954hbKz5k1wsyDwy5XMKujxcWe7Kaq0-Mhf0U6WQNgTq-adBkC_54mEvQXF_Z5p-lW_X6cTLbUfGYobcdVxx-OX6DXRLtZ3zu_OgNxmwXUxckZJFCrVwYZ9JV6oOxekSLSEmV08QdMKWCN75xhripHrrM_i6h9_LhtwrNKD5ijhuqadOnwUyFHehVwXb8JhfrNGAeDITAxGdnZlqj_tWMvln57a8p"
                      />
                    </div>
                    <span className="bg-white border border-[#24a872]/20 text-[#006c46] px-3 py-1 rounded-full text-[10px] font-bold">
                      clinicos@upi
                    </span>
                  </div>
                )}

              </div>

              {/* Confirm Collect block */}
              <div className="p-4 bg-slate-50 border-t border-[#bccabf]/30 flex flex-col gap-2 sticky bottom-0">
                <button
                  type="button"
                  onClick={handlePaymentSubmit}
                  className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all text-center select-none"
                >
                  <span className="material-symbols-outlined text-[18px]">gpp_good</span>
                  Approve Clearance &amp; Checkout
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Dynamic Online Booking Clear & Token Decider Modal */}
        {clearingOnlinePatient && (
          <div className="fixed inset-0 z-50 bg-[#2d3130]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white border border-[#bccabf]/30 rounded-xl shadow-xl overflow-hidden flex flex-col">
              
              <div className="px-4 py-3 bg-slate-50 border-b border-[#bccabf]/30 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="bg-amber-100 text-amber-800 rounded-full w-8 h-8 flex items-center justify-center font-bold text-xs shrink-0">
                    <span className="material-symbols-outlined text-[16px]">point_of_sale</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">Clear Payment &amp; Assign Token</h3>
                    <p className="text-[10px] text-[#5d5f5f]">{clearingOnlinePatient.name} ({clearingOnlinePatient.phone})</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClearingOnlinePatient(null)}
                  className="p-1 hover:bg-slate-200 rounded-full transition-colors text-slate-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <form onSubmit={handleClearOnlineSubmit} className="p-4 md:p-6 space-y-4">
                
                {/* Token Decider Input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-500" htmlFor="decided-token">
                    Decide Token Number (Clinic Authority)
                  </label>
                  <input
                    id="decided-token"
                    type="number"
                    required
                    min={1}
                    value={decidedTokenNumber}
                    onChange={(e) => setDecidedTokenNumber(parseInt(e.target.value) || 1)}
                    className="w-full px-3 h-11 bg-white border border-[#bccabf] rounded-lg font-bold text-base outline-none focus:border-[#006c46]"
                  />
                  <p className="text-[10px] text-slate-400">Suggesting next sequence number in active ledger list</p>
                </div>

                {/* Amount to collect */}
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 flex justify-between items-center text-xs">
                  <span className="text-blue-900 font-bold">Total Cabin Fee to Collect:</span>
                  <span className="font-black text-blue-950 text-sm">₹{clearingOnlinePatient.paymentAmount}</span>
                </div>

                {/* Cash/UPI option selectors */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-slate-500">In-Hand Cash / UPI Desk Clearance:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setClearingPaymentMethod("Cash")}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border cursor-pointer transition-all ${
                        clearingPaymentMethod === "Cash"
                          ? "border-[#006c46] border-2 bg-emerald-50 text-[#006c46] font-bold"
                          : "border-[#bccabf] bg-white text-slate-600"
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">payments</span>
                      <span className="text-xs">Collected Cash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setClearingPaymentMethod("UPI")}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border cursor-pointer transition-all ${
                        clearingPaymentMethod === "UPI"
                          ? "border-[#006c46] border-2 bg-emerald-50 text-[#006c46] font-bold"
                          : "border-[#bccabf] bg-white text-slate-600"
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">qr_code_scanner</span>
                      <span className="text-xs">UPI QR Desk Scan</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#bccabf]/20 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setClearingOnlinePatient(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold h-11 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#006c46] hover:bg-[#0f766e] text-white text-xs font-bold h-11 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer text-center"
                  >
                    Clear &amp; Queue Up
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}

        {/* Global Staff Quick-register overlay/modal */}
        {/* Custom Staff Delay Broadcaster Modal with explanation */}
        {showStaffDelayModal && (
          <div className="fixed inset-0 z-50 bg-[#2d3130]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white border border-[#ba1a1a]/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              
              <div className="px-4 py-3 bg-rose-50 border-b border-rose-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#ba1a1a] text-xl">campaign</span>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#93000a]">Broadcast Queue Delay Alert</h3>
                    <p className="text-[10px] text-rose-800">Informs all waiting room screens & patient apps</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStaffDelayModal(false)}
                  className="p-1 hover:bg-rose-100 rounded-full transition-colors text-[#ba1a1a] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Delay minutes input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600" htmlFor="staff-delay-minutes-input">
                    Delay Duration (Minutes)
                  </label>
                  <div className="relative">
                    <input
                      id="staff-delay-minutes-input"
                      type="number"
                      required
                      min={1}
                      max={180}
                      value={staffDelayMinutes}
                      onChange={(e) => setStaffDelayMinutes(parseInt(e.target.value) || 15)}
                      className="w-full pl-3 pr-12 h-10 bg-slate-50 border border-slate-300 rounded-lg font-bold text-sm outline-none focus:border-[#ba1a1a]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">mins</span>
                  </div>
                </div>

                {/* Delay explanation input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600" htmlFor="staff-delay-reason-input">
                    Detailed Explanation (Why is there a delay?)
                  </label>
                  <textarea
                    id="staff-delay-reason-input"
                    required
                    rows={3}
                    placeholder="Provide a reason (e.g. Doctor is attending an urgent delivery case)"
                    value={staffDelayReason}
                    onChange={(e) => setStaffDelayReason(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#ba1a1a] resize-none"
                  />
                </div>

                {/* Preset Suggestions for easy click */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">Quick templates:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "emergency case override",
                      "lobby crowd volume backlog",
                      "server connectivity issue",
                      "doctor late transit delay",
                      "extended discussion with complex patient"
                    ].map(template => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => setStaffDelayReason(template)}
                        className={`text-[10px] px-2 py-1 rounded-md border transition-all cursor-pointer ${
                          staffDelayReason === template 
                            ? "bg-rose-50 border-rose-300 text-[#ba1a1a] font-bold" 
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {template}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Preview block */}
                <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-[10px] text-amber-900">
                  <span className="font-bold block text-amber-950 uppercase tracking-wider mb-0.5">Live Broadcast Preview:</span>
                  <p className="italic">
                    "Clinic Notice: Under active scheduling updates, Dr. Sharma's consult cube is reporting a wait duration delay of +{staffDelayMinutes} minutes due to {staffDelayReason}."
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowStaffDelayModal(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold h-10 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAnnounceDelay(
                        staffDelayMinutes,
                        `Clinic Notice: Under active scheduling updates, Dr. Sharma's consult cube is reporting a wait duration delay of +${staffDelayMinutes} minutes due to ${staffDelayReason}.`
                      );
                      setShowStaffDelayModal(false);
                    }}
                    className="flex-1 bg-[#ba1a1a] hover:bg-[#93000a] text-white text-xs font-bold h-10 rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">campaign</span>
                    <span>Publish Alert</span>
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-[#2d3130]/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-xl shadow-lg border border-[#bccabf]/30 overflow-hidden relative">
              <div className="px-4 py-3 border-b border-[#bccabf]/30 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-sm text-[#006c46]">Add Walk-In Patient</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>
              <div className="p-4 max-h-[75vh] overflow-y-auto">
                <form onSubmit={handleWalkInSubmit} className="space-y-4">
                  {/* Phone */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#191c1b]">Phone Number</label>
                    <input
                      type="tel"
                      required
                      placeholder="Enter 10-digit number"
                      maxLength={10}
                      value={walkPhone}
                      onChange={(e) => handlePhoneType(e.target.value)}
                      className="w-full h-10 border border-[#bccabf] rounded-lg px-3 text-xs outline-none focus:border-[#006c46]"
                    />
                    {foundReturning && (
                      <div className="flex items-center gap-1 p-2 bg-[#d7e6de]/75 rounded-lg text-[10px] text-[#00341f] border border-[#24a872]/20 font-bold leading-none animate-fade-in mt-1">
                        <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        <span>Returning: Rajesh Kumar</span>
                      </div>
                    )}
                  </div>
                  {/* Name */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#191c1b]">Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Patient name"
                      value={walkName}
                      disabled={foundReturning}
                      onChange={(e) => setWalkName(e.target.value)}
                      className={`w-full h-10 border rounded-lg px-3 text-xs outline-none ${
                        foundReturning ? "bg-slate-100 text-slate-500 cursor-not-allowed border-slate-200" : "border-[#bccabf] focus:border-[#006c46]"
                      }`}
                    />
                  </div>
                  {/* Age */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-[#191c1b]">Age (Yrs)</label>
                      <input
                        type="number"
                        required
                        placeholder="Age"
                        value={walkAge}
                        disabled={foundReturning}
                        onChange={(e) => setWalkAge(e.target.value)}
                        className={`w-full h-10 border rounded-lg px-3 text-xs outline-none ${
                          foundReturning ? "bg-slate-100 text-slate-500 cursor-not-allowed border-slate-200" : "border-[#bccabf] focus:border-[#006c46]"
                        }`}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-[#191c1b]">Gender</label>
                      <select
                        disabled={foundReturning}
                        value={walkGender}
                        onChange={(e) => setWalkGender(e.target.value as any)}
                        className={`w-full h-10 border bg-white rounded-lg px-1 text-xs outline-none ${
                          foundReturning ? "bg-slate-100 text-slate-500 cursor-not-allowed border-slate-200" : "border-[#bccabf] focus:border-[#006c46]"
                        }`}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  {/* Reason */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#191c1b]">Visit Reason</label>
                    <input
                      type="text"
                      placeholder="E.g. Fever, Follow-up"
                      value={walkReason}
                      onChange={(e) => setWalkReason(e.target.value)}
                      className="w-full h-10 border border-[#bccabf] rounded-lg px-3 text-xs focus:border-[#006c46]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white py-2.5 rounded-lg text-xs font-semibold animate-pulse-short shadow-xs mt-2"
                  >
                    Add to live Queue
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Bottom tab menu items (Mobile layout) */}
        <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#bccabf]/30 flex justify-around items-center z-40 md:hidden shrink-0">
          <button
            onClick={() => setActiveTab("queue")}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
              activeTab === "queue" ? "text-[#006c46] font-semibold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${activeTab === "queue" ? 1 : 0}` }}>
              reorder
            </span>
            <span className="text-[10px] mt-0.5">Queue</span>
          </button>
          
          <button
            onClick={() => {
              setActiveTab("register");
              setFoundReturning(false);
            }}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
              activeTab === "register" ? "text-[#006c46] font-semibold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">
              person_add
            </span>
            <span className="text-[10px] mt-0.5">Register</span>
          </button>

          <button
            onClick={() => setActiveTab("payments")}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
              activeTab === "payments" ? "text-[#006c46] font-semibold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${activeTab === "payments" ? 1 : 0}` }}>
              payments
            </span>
            <span className="text-[10px] mt-0.5">Payments</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
              activeTab === "reports" ? "text-[#006c46] font-semibold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${activeTab === "reports" ? 1 : 0}` }}>
              assessment
            </span>
            <span className="text-[10px] mt-0.5">Reports</span>
          </button>
        </nav>

      </div>

    </div>
  );
}
