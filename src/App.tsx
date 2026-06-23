/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Doctor, Patient, Feedback, Medication } from "./types";
import {
  INITIAL_DOCTORS,
  INITIAL_PATIENTS,
  INITIAL_FEEDBACKS,
  COMPLETED_HISTORY_SAMPLE
} from "./data";
import RoleSelector from "./components/RoleSelector";
import PatientApp from "./components/PatientApp";
import StaffApp from "./components/StaffApp";
import DoctorApp from "./components/DoctorApp";
import SuperAdminApp from "./components/SuperAdminApp";
import ClinicRegistration from "./components/ClinicRegistration";

// Initial Seed Data for Super Admin Ecosystem
const INITIAL_CLINICS = [
  { id: "clinic-apollo", name: "Apollo Clinic", city: "Bengaluru", status: "Verified", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 15000, patientsServed: 120 },
  { id: "clinic-max", name: "Max Health Centre", city: "Delhi-NCR", status: "Verified", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 15000, patientsServed: 340 },
  { id: "clinic-hope", name: "Hope Family Clinic", city: "Mumbai", status: "Verified", subscriptionTier: "Standard", subscriptionStatus: "Active", monthlyFee: 7500, patientsServed: 85 },
  { id: "clinic-dharma", name: "Dharma Health Clinic", city: "Pune", status: "Pending Audit", subscriptionTier: "Basic", subscriptionStatus: "Active", monthlyFee: 2500, patientsServed: 0 },
  { id: "clinic-carefirst", name: "Care First Outpatient", city: "Lucknow", status: "Pending Audit", subscriptionTier: "Growth", subscriptionStatus: "Active", monthlyFee: 15000, patientsServed: 0 }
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
  // Master Sync States
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [patients, setPatients] = useState<Patient[]>(INITIAL_PATIENTS);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>(INITIAL_FEEDBACKS);
  
  // Simulated Revenue Today
  const [revenue, setRevenue] = useState<number>(6500); // 6500 starts as UPI collected

  // Super Admin Ecosystem States
  const [clinics, setClinics] = useState<any[]>(INITIAL_CLINICS);
  const [cities, setCities] = useState<any[]>(INITIAL_CITIES);
  const [staffMembers, setStaffMembers] = useState<any[]>(INITIAL_STAFF);
  const [staffActivities, setStaffActivities] = useState<any[]>(INITIAL_STAFF_ACTIVITIES);
  const [pendingDoctors, setPendingDoctors] = useState<any[]>(INITIAL_PENDING_DOCTORS);
  const [supportTickets, setSupportTickets] = useState<any[]>(INITIAL_SUPPORT_TICKETS);
  const [auditLogs, setAuditLogs] = useState<any[]>(INITIAL_AUDIT_LOGS);
  const [activeBroadcast, setActiveBroadcast] = useState<{ message: string; severity: "info" | "warning" | "error"; id: string } | null>(null);

  // Active Demo Role Simulation
  const [currentRole, setCurrentRole] = useState<"patient" | "staff" | "doctor" | "superadmin" | "register-clinic">("superadmin");

  // Reset State to default specs
  const handleResetState = () => {
    setDoctors(INITIAL_DOCTORS);
    setPatients(INITIAL_PATIENTS);
    setFeedbacks(INITIAL_FEEDBACKS);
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

  // Add Walk-in or QR register patient
  const handleAddPatient = (patientData: Omit<Patient, "id" | "tokenNumber" | "status" | "entryTime" | "medications" | "diagnosis" | "notes">) => {
    const nextTokenNumber = patients.length > 0 
      ? Math.max(...patients.map(p => p.tokenNumber)) + 1 
      : 14;

    const newPatient: Patient = {
      ...patientData,
      id: "pat-" + Date.now(),
      tokenNumber: nextTokenNumber,
      status: "waiting",
      entryTime: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      medications: [],
      diagnosis: [],
      notes: ""
    };

    setPatients(prev => [...prev, newPatient]);
    return newPatient;
  };

  // Transition statuses (e.g. Call In, absent, checkout)
  const handleUpdatePatientStatus = (patientId: string, status: Patient["status"]) => {
    setPatients(prev =>
      prev.map(p => {
        if (p.id === patientId) {
          // If status completed directly from doctor without receptionist fee collecting
          if (status === "completed" && p.status !== "completed") {
            // Auto add to payment list
            const fee = doctors.find(d => d.id === "doc-sharma")?.fee || 500;
            setRevenue(prevRev => prevRev + fee);
            return { ...p, status, paymentMethod: "UPI" as const, paymentAmount: fee };
          }
          return { ...p, status };
        }
        // If one enters chamber, other active chamber patient is set to checked out completed
        if (status === "in-chamber" && p.status === "in-chamber") {
          return { ...p, status: "completed", paymentMethod: "Cash" as const };
        }
        return p;
      })
    );
  };

  // Modify medications
  const handleModifyMedications = (patientId: string, meds: Medication[]) => {
    setPatients(prev =>
      prev.map(p => (p.id === patientId ? { ...p, medications: meds } : p))
    );
  };

  // Collect cash/UPI payments from front desk S4 payment collects
  const handleCollectPayment = (patientId: string, amount: number, method: "Cash" | "UPI") => {
    setRevenue(prev => prev + amount);
    setPatients(prev =>
      prev.map(p => (p.id === patientId ? { ...p, paymentAmount: amount, paymentMethod: method } : p))
    );
  };

  // Trigger simulated delayed announcements
  const handleAnnounceDelay = (minutes: number) => {
    setDoctors(prev =>
      prev.map(doc => {
        if (doc.id === "doc-sharma") {
          return { ...doc, waitTimeMin: doc.waitTimeMin + minutes, status: "Busy" };
        }
        return doc;
      })
    );
  };

  // Patient Feedbacks adding
  const handleAddFeedback = (newReview: Omit<Feedback, "id">) => {
    const feedbackObj: Feedback = {
      ...newReview,
      id: "feed-" + Date.now()
    };
    setFeedbacks(prev => [feedbackObj, ...prev]);
  };

  // Remove / Exit queue
  const handleLeaveQueue = (patientId: string) => {
    setPatients(prev => prev.filter(p => p.id !== patientId));
  };

  // Simulated Tick - Automatically adds a random patient walk-in
  const handleSimulateTick = () => {
    const testNames = ["Ritu Sharma", "Amit Shah", "Sandeep Roy", "Preeti Mehta", "Sanjay Dutt"];
    const testReasons = ["Routine Sugar Check", "Cough Suppressant Advice", "Fever body strength loss", "Stomach Soreness review"];
    const randomName = testNames[Math.floor(Math.random() * testNames.length)];
    const randomReason = testReasons[Math.floor(Math.random() * testReasons.length)];
    
    handleAddPatient({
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

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden font-sans bg-[#f7faf8]">
      
      {/* Dynamic Demo selector toolbar */}
      <RoleSelector
        currentRole={currentRole}
        onChangeRole={setCurrentRole}
        onResetState={handleResetState}
        onSimulateTick={handleSimulateTick}
        waitingCount={activeWaitingListCount}
        revenue={revenue + 8000} // Sums up starting offline Cash balance ₹8000 + synced live UPI
      />

      {/* Global Campaign Broadcast Overlay warning bar */}
      {activeBroadcast && currentRole !== "superadmin" && (
        <div className={`px-4 py-2 flex items-center justify-between text-xs font-semibold shrink-0 animate-pulse border-b transition-all ${
          activeBroadcast.severity === "error" 
            ? "bg-red-950 text-red-300 border-red-900/35" 
            : activeBroadcast.severity === "warning" 
              ? "bg-amber-950 text-amber-300 border-amber-900/35" 
              : "bg-blue-950 text-blue-300 border-blue-900/35"
        }`}>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[15px] animate-bounce">campaign</span>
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

      {/* Synchronized Screen Router */}
      <div className="flex-1 overflow-hidden relative">
        {currentRole === "patient" && (
          <PatientApp
            doctors={doctors}
            patients={patients}
            onAddPatient={handleAddPatient}
            onAddFeedback={handleAddFeedback}
            onLeaveQueue={handleLeaveQueue}
            clinics={clinics}
            setClinics={setClinics}
            pendingDoctors={pendingDoctors}
            setPendingDoctors={setPendingDoctors}
            staffMembers={staffMembers}
            setStaffMembers={setStaffMembers}
            setAuditLogs={setAuditLogs}
          />
        )}

        {currentRole === "staff" && (
          <StaffApp
            doctors={doctors}
            patients={patients}
            onAddPatient={handleAddPatient}
            onUpdatePatientStatus={handleUpdatePatientStatus}
            onCollectPayment={handleCollectPayment}
            onAnnounceDelay={handleAnnounceDelay}
            revenue={revenue}
            staffMembers={staffMembers}
            setStaffMembers={setStaffMembers}
            staffActivities={staffActivities}
            setStaffActivities={setStaffActivities}
          />
        )}

        {currentRole === "doctor" && (
          <DoctorApp
            doctors={doctors}
            patients={patients}
            onUpdatePatientStatus={handleUpdatePatientStatus}
            onModifyPatientMedications={handleModifyMedications}
            onAnnounceDelay={handleAnnounceDelay}
            completedHistoryList={COMPLETED_HISTORY_SAMPLE}
            staffMembers={staffMembers}
            setStaffMembers={setStaffMembers}
            staffActivities={staffActivities}
            setStaffActivities={setStaffActivities}
            revenue={revenue}
            feedbacks={feedbacks}
          />
        )}

        {currentRole === "superadmin" && (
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

        {currentRole === "register-clinic" && (
          <ClinicRegistration
            clinics={clinics}
            setClinics={setClinics}
            cities={cities}
            staffMembers={staffMembers}
            setStaffMembers={setStaffMembers}
            setAuditLogs={setAuditLogs}
            onChangeRole={setCurrentRole}
          />
        )}
      </div>

    </div>
  );
}
