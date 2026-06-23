/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Doctor, Patient, Feedback, Medication, StaffMember, StaffActivity } from "./types";
import {
  INITIAL_DOCTORS,
  INITIAL_PATIENTS,
  INITIAL_FEEDBACKS,
  COMPLETED_HISTORY_SAMPLE
} from "./data";
import { ClinicProvider, useClinic } from "./context/ClinicContext";
import RoleSelector from "./components/RoleSelector";
import PatientApp from "./components/PatientApp";
import StaffApp from "./components/StaffApp";
import DoctorApp from "./components/DoctorApp";
import SuperAdminApp from "./components/SuperAdminApp";
import ClinicRegistration from "./components/ClinicRegistration";
import GoogleWorkspaceHub from "./components/GoogleWorkspaceHub";
import LoginScreen from "./components/LoginScreen";

// Initial Seed Data for Ecosystem compatibility
const INITIAL_CLINICS = [
  { id: "clinic-apollo", name: "Apollo Clinic", city: "Bengaluru", status: "Verified", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 0, patientsServed: 120 },
  { id: "clinic-max", name: "Max Health Centre", city: "Delhi-NCR", status: "Verified", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 0, patientsServed: 340 },
  { id: "clinic-hope", name: "Hope Family Clinic", city: "Mumbai", status: "Verified", subscriptionTier: "Standard", subscriptionStatus: "Active", monthlyFee: 0, patientsServed: 85 },
  { id: "clinic-dharma", name: "Dharma Health Clinic", city: "Pune", status: "Pending Audit", subscriptionTier: "Basic", subscriptionStatus: "Active", monthlyFee: 0, patientsServed: 0 },
  { id: "clinic-carefirst", name: "Care First Outpatient", city: "Lucknow", status: "Pending Audit", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 0, patientsServed: 0 }
];

const INITIAL_CITIES = [
  { id: "city-blr", name: "Bengaluru", status: "Active", clinicsCount: 3, doctorsCount: 5, patientDailyFlow: 240, monthlyRevenue: 30000, tier: "Tier-1 Metro", regulationsChecked: true },
  { id: "city-mum", name: "Mumbai", status: "Active", clinicsCount: 2, doctorsCount: 4, patientDailyFlow: 180, monthlyRevenue: 22500, tier: "Tier-1 Metro", regulationsChecked: true },
  { id: "city-del", name: "Delhi-NCR", status: "Active", clinicsCount: 4, doctorsCount: 7, patientDailyFlow: 450, monthlyRevenue: 45000, tier: "Tier-1 Metro", regulationsChecked: true },
  { id: "city-lko", name: "Lucknow", status: "Active", clinicsCount: 1, doctorsCount: 2, patientDailyFlow: 45, monthlyRevenue: 2500, tier: "Tier-2 Zone", regulationsChecked: true },
  { id: "city-pun", name: "Pune", status: "Active", clinicsCount: 1, doctorsCount: 3, patientDailyFlow: 110, monthlyRevenue: 7500, tier: "Tier-2 Zone", regulationsChecked: true }
];

const INITIAL_STAFF = [
  { id: "staff-1", name: "Sunil Gupta", username: "sunil", password: "123", role: "Receptionist", clinicId: "clinic-apollo", clinicName: "Apollo Clinic", permissions: ["Queue Mgmt", "Billing"], activeStatus: true, joinedDate: "Jan 12, 2025" },
  { id: "staff-2", name: "Maria D'Souza", username: "maria", password: "123", role: "Triage Nurse", clinicId: "clinic-apollo", clinicName: "Apollo Clinic", permissions: ["Queue Mgmt", "Medical Record Entry"], activeStatus: true, joinedDate: "Feb 10, 2025" },
  { id: "staff-3", name: "Vikram Singh", username: "vikram", password: "123", role: "Billing Coordinator", clinicId: "clinic-max", clinicName: "Max Health Centre", permissions: ["Billing"], activeStatus: false, joinedDate: "May 20, 2024" }
];

const INITIAL_STAFF_ACTIVITIES = [
  { id: "act-1", timestamp: "10:30 AM", operatorName: "Sunil Gupta", action: "Register Walk-in Patient", details: "Queued Ritu Sharma (#15) under Dr. Sharma", approved: false },
  { id: "act-2", timestamp: "10:45 AM", operatorName: "Maria D'Souza", action: "Clearance Checkout", details: "Collected ₹500 via UPI for Rajesh Kumar (#14)", approved: true },
  { id: "act-3", timestamp: "11:10 AM", operatorName: "Sunil Gupta", action: "Manual Queue Override", details: "Prioritized emergency triage patient check", approved: false }
];

const INITIAL_PENDING_DOCTORS = [
  { id: "pdoc-1", name: "Ramesh", lastName: "Iyer", hindiName: "डॉ. रमेश अय्यर", specialty: "Cardiologist", licenseNumber: "MCI-2023-89410", degrees: "MD, DM (Card.)", experience: "12 Years", fee: 800, targetCity: "Bengaluru", status: "Pending Verification", photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCvxcUN_56w5E0V5uI8fN1T63N-cZ-kvJU04r-6-pI9tVf56XA2Y3BiywF2my5JDXR4k0hdtIVnDy-fjMGiXPzjX2vvOi_1l_3URoAKGXqQQATYulSSnZjR9pDiqsUvhFiPhWcuBRKL6xGjaxXxkM7_AuvOonos9D3UVAMb4huySJ6ZgvwNj3HiS6oYKy4RyynwEVQtqwRu1zqqLekG1uYu8jZpI1aZpa6kcjtxorgXCONGHdWpSkwmKZ-BxXnNahjQONDRNvj7Zajb" },
  { id: "pdoc-2", name: "Priya", lastName: "Sen", hindiName: "डॉ. प्रिया सेन", specialty: "Gynecologist", licenseNumber: "MCI-2022-10582", degrees: "MS - Obstetrics & Gynaecology", experience: "8 Years", fee: 600, targetCity: "Kolkata", status: "Pending Verification", photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtlJWxoBKGg5D6XtD3qN5zh-0fLGSlFDLAZIPRRN2QxlbBg25lOlqcQohfRVsPj7OHvtAlIJDa9ZXAjOLaTSrRZxgc24dk72ck0F4fMdla5bpSggp0pSA_Bzrk6GbePU9MGySIC9D_eaRrxB-lSUDsKoltz0d-a9-Uz5ylwcgd-_zxVe8v6KI0dolvg3nmBRAVYbWHn11IM99mtZoGJOkyPM5-QiMJZUkcFXyqwFPFiOs2_D7n4LnPRy1MgkSo9EdkYPiPd0Hu-hMW" }
];

const INITIAL_SUPPORT_TICKETS = [
  { id: "TKT-0102", senderName: "Nurse Maria D'Souza", clinicName: "Apollo Clinic, Bengaluru", category: "Thermal Slip Printer Offline", issueDescription: "When printing token slips for token numbers above 15, the paper jam alert triggers on our thermal receptionist printer. Need support on configuring default margins.", severity: "Medium", status: "Open", openedTime: "10:14 AM", replies: [] },
  { id: "TKT-0104", senderName: "Rajesh Kumar (Patient)", clinicName: "Apollo Clinic", category: "UPI Payment Sync Lag", issueDescription: "My phone completed UPI payment of Rs 500 successfully on screen, but front desk console still showed payment pending. Please check synchrony trail.", severity: "High", status: "Open", openedTime: "10:25 AM", replies: [{ role: "reporter", message: "Patient sent transaction receipt screenshot reference #90248", time: "10:26 AM" }] }
];

const INITIAL_AUDIT_LOGS = [
  { id: "log-1", timestamp: "10:01:22 AM", date: "Jun 14", operator: "System Daemon", action: "Initialized Cloud Nodes", metadata: "NABL & GCP health checks configured successfully.", ip: "127.0.0.1", node: "AWS-Reg-India-South" },
  { id: "log-2", timestamp: "10:05:43 AM", date: "Jun 14", operator: "Super Admin (Lead)", action: "Subscription Billed Audit", metadata: "Apollo Clinic Bengaluru monthly cycle initialized.", ip: "192.168.1.1", node: "AWS-Reg-India-South" }
];

export default function App() {
  return (
    <ClinicProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </ClinicProvider>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    user,
    clinic,
    loading,
    isSandbox,
    patients,
    doctors,
    setDoctors,
    feedbacks,
    revenue,
    setRevenue,
    activeBroadcast,
    setActiveBroadcast,
    registerPatient,
    updatePatientStatus,
    modifyMedications,
    collectPayment,
    announceDelay,
    addFeedback,
    leaveQueue,
    logout,
    enterSandbox
  } = useClinic();

  // Local state for layout panels to bridge ecosystem screens
  const [clinics, setClinics] = useState<any[]>(INITIAL_CLINICS);
  const [cities, setCities] = useState<any[]>(INITIAL_CITIES);
  const [staffMembers, setStaffMembers] = useState<any[]>(INITIAL_STAFF);
  const [staffActivities, setStaffActivities] = useState<any[]>(INITIAL_STAFF_ACTIVITIES);
  const [pendingDoctors, setPendingDoctors] = useState<any[]>(INITIAL_PENDING_DOCTORS);
  const [supportTickets, setSupportTickets] = useState<any[]>(INITIAL_SUPPORT_TICKETS);
  const [auditLogs, setAuditLogs] = useState<any[]>(INITIAL_AUDIT_LOGS);

  // Simulated Active Sandbox View (for the demo panel)
  const [sandboxRole, setSandboxRole] = useState<"patient" | "staff" | "doctor" | "superadmin" | "register-clinic">("superadmin");

  // Google Workspace Sync Hub state
  const [isGoogleHubOpen, setIsGoogleHubOpen] = useState(false);

  // Auth & Onboarding Redirect Guard
  useEffect(() => {
    if (loading) return;

    if (!user) {
      // If we are on public patient route, we can let them view it
      if (location.pathname === "/patient") return;
      if (location.pathname !== "/") {
        navigate("/");
      }
    } else {
      // User is logged in. Check clinic onboarding.
      if (!user.clinicId) {
        if (location.pathname !== "/onboard") {
          navigate("/onboard");
        }
      } else if (location.pathname === "/" || location.pathname === "/onboard") {
        // Automatically redirect to role specific route
        if (user.role === "admin") navigate("/admin");
        else if (user.role === "doctor") navigate("/doctor");
        else if (user.role === "staff") navigate("/staff");
        else if (user.role === "patient") navigate("/patient");
      }
    }
  }, [user, loading, location.pathname, navigate]);

  // Reset State to default specs
  const handleResetState = () => {
    setRevenue(6500);
    setClinics(INITIAL_CLINICS);
    setCities(INITIAL_CITIES);
    setStaffMembers(INITIAL_STAFF);
    setStaffActivities(INITIAL_STAFF_ACTIVITIES);
    setPendingDoctors(INITIAL_PENDING_DOCTORS);
    setSupportTickets(INITIAL_SUPPORT_TICKETS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setActiveBroadcast(null);
  };

  // Simulated live patient addition trigger
  const handleSimulateTick = () => {
    const testNames = ["Ritu Sharma", "Amit Shah", "Sandeep Roy", "Preeti Mehta", "Sanjay Dutt"];
    const testReasons = ["Routine Sugar Check", "Cough Suppressant Advice", "Fever body strength loss", "Stomach Soreness review"];
    const randomName = testNames[Math.floor(Math.random() * testNames.length)];
    const randomReason = testReasons[Math.floor(Math.random() * testReasons.length)];
    
    registerPatient({
      name: randomName,
      phone: "9" + Math.floor(100000000 + Math.random() * 900000000).toString(),
      age: Math.floor(Math.random() * 60) + 18,
      gender: Math.random() > 0.5 ? "Male" : "Female",
      reason: randomReason,
      paymentAmount: 500,
      paymentMethod: "Pending"
    });
  };

  const activeWaitingListCount = patients.filter(p => p.status === "waiting" || p.status === "in-chamber").length;

  // Render Loader
  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#f4f7f5] text-[#006c46]">
        <div className="w-12 h-12 border-4 border-[#34d399] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-semibold tracking-wide">Syncing Medikue+ Secure Core...</p>
      </div>
    );
  }

  // Render Login screen if not authenticated/sandbox
  if (!user) {
    return <LoginScreen onLoginSuccess={(role) => {
      if (role === "superadmin") setSandboxRole("superadmin");
    }} />;
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden font-sans bg-[#f7faf8]">
      
      {/* 1. Sandbox Mode Controller: maintains exact original demo panel experience */}
      {isSandbox ? (
        <RoleSelector
          currentRole={sandboxRole}
          onChangeRole={setSandboxRole}
          onResetState={handleResetState}
          onSimulateTick={handleSimulateTick}
          waitingCount={activeWaitingListCount}
          revenue={revenue + 8000}
          onOpenGoogleHub={() => setIsGoogleHubOpen(true)}
        />
      ) : (
        /* 2. Sleek Production Header for Authenticated Clinic operators */
        <div className="bg-[#111827] border-b border-slate-800 text-slate-300 px-6 py-3 shrink-0 flex items-center justify-between shadow-md z-30">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#34d399] text-xl">local_hospital</span>
            <div>
              <span className="text-white font-bold text-sm tracking-tight">Medikue+ OS</span>
              <span className="ml-2.5 text-[11px] font-bold uppercase bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/40">
                {clinic?.clinicName || "Setting up Clinic..."}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs font-semibold text-slate-400 hidden sm:block">
              Active: <span className="text-white">{user.name}</span> ({user.role.toUpperCase()})
            </div>
            
            <button
              onClick={() => setIsGoogleHubOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors text-white font-bold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[13px]">sync</span>
              <span>Google Sync</span>
            </button>

            <button
              onClick={logout}
              className="hover:bg-slate-800 text-xs text-red-400 border border-red-900/30 px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">logout</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Global Campaign Broadcast Overlay warning bar */}
      {activeBroadcast && (
        <div className={`px-4 py-2 flex items-center justify-between text-xs font-semibold shrink-0 animate-pulse border-b transition-all ${
          activeBroadcast.severity === "error" 
            ? "bg-red-950 text-red-300 border-red-900/35" 
            : activeBroadcast.severity === "warning" 
              ? "bg-amber-950 text-amber-300 border-amber-900/35" 
              : "bg-blue-950 text-blue-300 border-blue-900/35"
        }`}>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[15px]">campaign</span>
            <span><strong>[SYSTEM BROADCAST ALERT]</strong> {activeBroadcast.message}</span>
          </div>
          <button 
            onClick={() => setActiveBroadcast(null)} 
            className="hover:underline font-bold bg-[#ffffff]/10 px-2 py-0.5 rounded text-[10px]"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Primary Application Layout Switch */}
      <div className="flex-1 overflow-hidden relative">
        {isSandbox ? (
          /* Sandbox mode swaps component containers dynamically in real-time */
          <>
            {sandboxRole === "patient" && (
              <PatientApp
                doctors={doctors}
                patients={patients}
                onAddPatient={registerPatient}
                onAddFeedback={addFeedback}
                onLeaveQueue={leaveQueue}
                clinics={clinics}
                setClinics={setClinics}
                pendingDoctors={pendingDoctors}
                setPendingDoctors={setPendingDoctors}
                staffMembers={staffMembers}
                setStaffMembers={setStaffMembers}
                setAuditLogs={setAuditLogs}
              />
            )}

            {sandboxRole === "staff" && (
              <StaffApp
                doctors={doctors}
                patients={patients}
                onAddPatient={registerPatient}
                onUpdatePatientStatus={updatePatientStatus}
                onCollectPayment={collectPayment}
                onAnnounceDelay={announceDelay}
                revenue={revenue}
                staffMembers={staffMembers}
                setStaffMembers={setStaffMembers}
                staffActivities={staffActivities}
                setStaffActivities={setStaffActivities}
              />
            )}

            {sandboxRole === "doctor" && (
              <DoctorApp
                doctors={doctors}
                patients={patients}
                onUpdatePatientStatus={updatePatientStatus}
                onModifyPatientMedications={modifyMedications}
                onAnnounceDelay={announceDelay}
                completedHistoryList={COMPLETED_HISTORY_SAMPLE}
                staffMembers={staffMembers}
                setStaffMembers={setStaffMembers}
                staffActivities={staffActivities}
                setStaffActivities={setStaffActivities}
                revenue={revenue}
                feedbacks={feedbacks}
              />
            )}

            {sandboxRole === "superadmin" && (
              <SuperAdminApp
                doctors={doctors}
                setDoctors={setDoctors}
                patients={patients}
                feedbacks={feedbacks}
                revenue={revenue}
                setRevenue={setRevenue}
                clinics={clinics}
                setClinics={setClinics}
                cities={cities}
                setCities={setCities}
                staffMembers={staffMembers}
                setStaffMembers={setStaffMembers}
                pendingDoctors={pendingDoctors}
                setPendingDoctors={setPendingDoctors}
                supportTickets={supportTickets}
                setSupportTickets={setSupportTickets}
                auditLogs={auditLogs}
                setAuditLogs={setAuditLogs}
                activeBroadcast={activeBroadcast}
                setActiveBroadcast={setActiveBroadcast}
              />
            )}

            {sandboxRole === "register-clinic" && (
              <ClinicRegistration
                clinics={clinics}
                setClinics={setClinics}
                cities={cities}
                staffMembers={staffMembers}
                setStaffMembers={setStaffMembers}
                setAuditLogs={setAuditLogs}
                onChangeRole={(role) => setSandboxRole(role as any)}
              />
            )}
          </>
        ) : (
          /* Live Production Mode maps components cleanly to explicit paths with route guards */
          <Routes>
            <Route path="/admin" element={
              user.role === "admin" ? (
                <SuperAdminApp
                  doctors={doctors}
                  setDoctors={setDoctors}
                  patients={patients}
                  feedbacks={feedbacks}
                  revenue={revenue}
                  setRevenue={setRevenue}
                  clinics={[clinic]}
                  setClinics={() => {}}
                  cities={cities}
                  setCities={setCities}
                  staffMembers={staffMembers}
                  setStaffMembers={setStaffMembers}
                  pendingDoctors={pendingDoctors}
                  setPendingDoctors={setPendingDoctors}
                  supportTickets={supportTickets}
                  setSupportTickets={setSupportTickets}
                  auditLogs={auditLogs}
                  setAuditLogs={setAuditLogs}
                  activeBroadcast={activeBroadcast}
                  setActiveBroadcast={setActiveBroadcast}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } />

            <Route path="/doctor" element={
              user.role === "doctor" ? (
                <DoctorApp
                  doctors={doctors}
                  patients={patients}
                  onUpdatePatientStatus={updatePatientStatus}
                  onModifyPatientMedications={modifyMedications}
                  onAnnounceDelay={announceDelay}
                  completedHistoryList={COMPLETED_HISTORY_SAMPLE}
                  staffMembers={staffMembers}
                  setStaffMembers={setStaffMembers}
                  staffActivities={staffActivities}
                  setStaffActivities={setStaffActivities}
                  revenue={revenue}
                  feedbacks={feedbacks}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } />

            <Route path="/staff" element={
              user.role === "staff" ? (
                <StaffApp
                  doctors={doctors}
                  patients={patients}
                  onAddPatient={registerPatient}
                  onUpdatePatientStatus={updatePatientStatus}
                  onCollectPayment={collectPayment}
                  onAnnounceDelay={announceDelay}
                  revenue={revenue}
                  staffMembers={staffMembers}
                  setStaffMembers={setStaffMembers}
                  staffActivities={staffActivities}
                  setStaffActivities={setStaffActivities}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } />

            <Route path="/patient" element={
              <PatientApp
                doctors={doctors}
                patients={patients}
                onAddPatient={registerPatient}
                onAddFeedback={addFeedback}
                onLeaveQueue={leaveQueue}
                clinics={[clinic]}
                setClinics={() => {}}
                pendingDoctors={[]}
                setPendingDoctors={() => {}}
                staffMembers={[]}
                setStaffMembers={() => {}}
                setAuditLogs={() => {}}
              />
            } />

            <Route path="/onboard" element={
              !user.clinicId ? (
                <ClinicRegistration
                  clinics={clinics}
                  setClinics={setClinics}
                  cities={cities}
                  staffMembers={staffMembers}
                  setStaffMembers={setStaffMembers}
                  setAuditLogs={setAuditLogs}
                  onChangeRole={() => {}}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </div>

      <GoogleWorkspaceHub
        isOpen={isGoogleHubOpen}
        onClose={() => setIsGoogleHubOpen(false)}
        patients={patients}
        doctors={doctors}
        revenue={revenue}
      />

    </div>
  );
}
