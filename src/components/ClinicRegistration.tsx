/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { StaffMember } from "../types";
import { useClinic } from "../context/ClinicContext";
import MediKueLogo from "./MediKueLogo";

interface ClinicRegistrationProps {
  clinics: any[];
  setClinics: React.Dispatch<React.SetStateAction<any[]>>;
  cities: any[];
  staffMembers: StaffMember[];
  setStaffMembers: React.Dispatch<React.SetStateAction<StaffMember[]>>;
  setAuditLogs: React.Dispatch<React.SetStateAction<any[]>>;
  onChangeRole: (role: "patient" | "staff" | "doctor" | "superadmin" | "register-clinic") => void;
}

export default function ClinicRegistration({
  clinics,
  setClinics,
  cities,
  staffMembers,
  setStaffMembers,
  setAuditLogs,
  onChangeRole
}: ClinicRegistrationProps) {
  const { isSandbox, onboardNewClinic } = useClinic();
  // Toggle between modes: 'quick' or 'comprehensive'
  const [registrationMode, setRegistrationMode] = useState<"quick" | "comprehensive">("quick");

  // Multi-step phase for comprehensive program (1, 2, 3, or 4)
  const [comprehensiveStep, setComprehensiveStep] = useState<number>(1);

  // Mode 1: Day 1 (Quick Registration - 2 mins)
  const [quickData, setQuickData] = useState({
    clinicName: "",
    city: "Bengaluru",
    mobileNumber: "",
    docName: "",
    specialty: "General Physician", // General Physician, Pediatric, Gynecology, Multispecialty, Dental, Physiotherapy, Others
    numDoctors: "1",
    whatsAppNumber: ""
  });

  // Mode 2: Multi-Step Comprehensive Program Data Matrix
  const [compData, setCompData] = useState({
    // --- 1. Clinic Information (Basic Profile) ---
    clinicName: "",
    clinicType: "General Physician", // General Physician, Pediatric, Gynecology, Multispecialty, Dental, Physiotherapy, Others
    establishmentYear: "2020",
    registrationNumber: "",
    // Location
    completeAddress: "",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "",
    gmapsLocation: "",
    landmark: "",

    // --- 2. Doctor Information ---
    docFullName: "",
    docSpecialization: "General Consultation",
    docQualification: "MBBS, MD",
    docMedicalCouncilLicense: "",
    docExperience: "8",
    docLanguages: "English, Hindi, Kannada",
    docConsultationFees: "500",
    docOpdTimings: "09:00 AM - 12:30 PM, 04:30 PM - 08:30 PM",

    // --- 3. Clinic Operations ---
    opsWorkingHours: "Monday - Saturday timings: 9:00 AM - 9:00 PM",
    opsHolidaySchedule: "Closed on National Holidays and Sundays",
    opsWalkInAllowed: "Yes", // "Yes" / "No"
    opsAppointmentOnly: "No", // "Yes" / "No"
    opsSlotDuration: "15", // "5" | "10" | "15" | "20"
    opsAvgPatientsPerDay: "35",
    opsNumDoctors: "1",
    opsNumStaff: "2",
    servicesAvailable: {
      Consultation: true,
      Vaccination: true,
      Diagnostics: false,
      Pharmacy: true,
      Physiotherapy: false,
      HealthCheckups: true,
      HomeVisit: false,
      Teleconsultation: false,
      MinorProcedures: false
    },

    // --- 4. EMR & Digital Setup ---
    emrPaperRecords: "Yes", // "Yes" / "No"
    emrUsingSoftware: "No", // "Yes" / "No"
    emrSoftwareName: "",
    emrPrescriptionTemplate: "Default Comprehensive Layout",
    emrInvestigationTemplate: "Standard Primary Template",
    emrFollowUpTemplate: "Standard Follow-Up Notification",
    emrNeedOldRecordsImported: "Yes", // "Yes" / "No"
    emrNumExistingPatients: "150"
  });

  // Simulated compliance files mapping
  const [uploadedLogo, setUploadedLogo] = useState<string | null>(null);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploadedDocPhoto, setUploadedDocPhoto] = useState<string | null>(null);
  const [uploadedRegCert, setUploadedRegCert] = useState<string | null>(null);
  const [uploadedDegreeCert, setUploadedDegreeCert] = useState<string | null>(null);
  const [uploadedGovtId, setUploadedGovtId] = useState<string | null>(null);
  const [uploadedLetterhead, setUploadedLetterhead] = useState<string | null>(null);
  const [uploadedDigitalSig, setUploadedDigitalSig] = useState<string | null>(null);

  // General State Tracker
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleServiceCheckboxChange = (serviceKey: string) => {
    setCompData(prev => ({
      ...prev,
      servicesAvailable: {
        ...prev.servicesAvailable,
        [serviceKey]: !((prev.servicesAvailable as any)[serviceKey])
      }
    }));
  };

  // Helper simulated file trigger
  const simulateFileName = (fieldName: string, setter: (val: string) => void) => {
    const randomNames = {
      logo: ["care_center_brand_logo.png", "city_check_brand.jpg", "medikue_node_green.png"],
      photos: ["clinic_lobby_interior.jpg", "clinic_street_exterior.jpg", "pharmacy_dispensary.png"],
      docPhoto: ["dr_portrait_formal.jpg", "profile_picture_md.jpg"],
      mciCert: ["medical_council_reg_karnataka.pdf", "mci_license_2026.pdf"],
      degree: ["mbbs_degree_convocation.pdf", "md_internal_medicine_diploma.pdf"],
      govtId: ["aadhaar_national_id_card.pdf", "pan_card_verification.jpg"],
      letterhead: ["official_clinic_letterhead_sample.docx", "prescribe_letter_template.pdf"],
      sig: ["digital_signature_authorization.png", "ink_stamp_authorized.png"]
    }[fieldName] || ["compliance_record.pdf"];

    const picked = randomNames[Math.floor(Math.random() * randomNames.length)];
    setter(picked);
  };

  const handleAddPhotoMultiple = () => {
    const freshOptions = ["interior_chambers.jpg", "waiting_hall_ambient.png", "main_road_facade.jpg"];
    const picked = freshOptions[Math.floor(Math.random() * freshOptions.length)];
    if (!uploadedPhotos.includes(picked)) {
      setUploadedPhotos(prev => [...prev, picked]);
    }
  };

  // Handle Submission Process
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (registrationMode === "quick") {
      // Validate Quick Elements
      if (!quickData.clinicName || !quickData.docName || !quickData.mobileNumber || !quickData.whatsAppNumber) {
        setErrorMsg("Please fill in all mandatory fields (Clinic Name, Doctor Name, Mobiles, and WhatsApp Number).");
        return;
      }
      setIsSubmitting(true);

      setTimeout(() => {
        const generatedCode = "MDK-QUICK-" + Math.floor(1000 + Math.random() * 9000);
        const newClinicId = "clinic-quick-" + Date.now();

        // Construct standard clinic instance with quick registration values
        const freshClinic = {
          id: newClinicId,
          name: quickData.clinicName,
          city: quickData.city,
          doctor: quickData.docName,
          license: "MCI-TEMP-" + Math.floor(10000 + Math.random() * 90000),
          address: "Quick Verification Registered Node",
          staffCount: 1,
          status: "Pending Verified Approval", // Flow states in the grid
          isVerified: false,
          subscriptionTier: "Basic",
          subscriptionStatus: "Active",
          monthlyFee: 0,
          patientsServed: 0,
          joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          
          // Additional dynamic properties for metadata previews
          clinicType: quickData.specialty,
          numDoctors: parseInt(quickData.numDoctors) || 1,
          contactPhone: quickData.mobileNumber,
          whatsApp: quickData.whatsAppNumber,
          onboardingType: "Quick Day-1 Program"
        };

        setClinics(prev => [...prev, freshClinic]);

        if (!isSandbox) {
          onboardNewClinic(quickData.clinicName, quickData.city, quickData.docName).catch(err => {
            setErrorMsg("Failed to register live clinic: " + err.message);
          });
        }

        // Auto-provision a default operator credential for simulation ease
        const freshClerk: StaffMember = {
          id: "staff-" + Date.now(),
          name: `Operator @ ${quickData.clinicName}`,
          username: "staff_" + quickData.city.toLowerCase(),
          password: "123",
          role: "Receptionist",
          clinicId: newClinicId,
          clinicName: quickData.clinicName,
          permissions: ["Queue Mgmt", "Billing"],
          activeStatus: true,
          joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        };
        setStaffMembers(prev => [...prev, freshClerk]);

        // System audit trail insertion
        const freshAuditLog = {
          id: "log-" + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          date: "Jun 14",
          operator: "Self-Register Portal",
          action: "Day-1 Quick Onboarding",
          metadata: `New clinic node Registered: '${quickData.clinicName}' in ${quickData.city}. Mob: ${quickData.mobileNumber}. Code: ${generatedCode}`,
          ip: "192.168.1.51",
          node: "GCP-Inbound-Edge"
        };
        setAuditLogs(prev => [freshAuditLog, ...prev]);

        setIsSubmitting(false);
        setSuccessCode(generatedCode);
      }, 1200);

    } else {
      // Validate Comprehensive Elements
      if (!compData.clinicName || !compData.completeAddress || !compData.pinCode) {
        setErrorMsg("Please fill in all mandatory Clinic Profile Fields in Step 1.");
        setComprehensiveStep(1);
        return;
      }
      if (!compData.docFullName || !compData.docMedicalCouncilLicense) {
        setErrorMsg("Please complete key Doctor Medical Council credentials in Step 2.");
        setComprehensiveStep(2);
        return;
      }

      setIsSubmitting(true);

      setTimeout(() => {
        const generatedCode = "MDK-COMP-" + Math.floor(10000 + Math.random() * 89999);
        const newClinicId = "clinic-comp-" + Date.now();

        // Construct high-fidelity clinic payload
        const freshClinic = {
          id: newClinicId,
          name: compData.clinicName,
          city: compData.city,
          doctor: "Dr. " + compData.docFullName + " (" + compData.docQualification + ")",
          license: compData.docMedicalCouncilLicense,
          address: `${compData.completeAddress}, ${compData.landmark ? compData.landmark + ', ' : ''}PIN: ${compData.pinCode}`,
          staffCount: parseInt(compData.opsNumStaff) || 2,
          status: "Pending Verified Approval",
          isVerified: false,
          subscriptionTier: "Standard",
          subscriptionStatus: "Active",
          monthlyFee: 0,
          patientsServed: 0,
          joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          
          // Enhanced data attributes
          clinicType: compData.clinicType,
          establishmentYear: compData.establishmentYear,
          registrationNumber: compData.registrationNumber || "MUNI-REG-2026-X9",
          gmapsLocation: compData.gmapsLocation,
          opsWorkingHours: compData.opsWorkingHours,
          avgPatientsPerDay: compData.opsAvgPatientsPerDay,
          servicesCount: Object.values(compData.servicesAvailable).filter(Boolean).length,
          onboardingType: "Comprehensive EMR Program",
          proofDoc: uploadedRegCert || "medical_registration_regulatory.pdf"
        };

        setClinics(prev => [...prev, freshClinic]);

        // Auto-provision default receptionist for doctor suite
        const freshClerk: StaffMember = {
          id: "staff-" + Date.now(),
          name: `Primary Receptionist @ ${compData.clinicName}`,
          username: "desk_" + compData.clinicName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 8),
          password: "123",
          role: "Lead Receptionist",
          clinicId: newClinicId,
          clinicName: compData.clinicName,
          permissions: ["Queue Mgmt", "Billing", "Medical Record Entry"],
          activeStatus: true,
          joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        };
        setStaffMembers(prev => [...prev, freshClerk]);

        // Audit Trail setup
        const freshAuditLog = {
          id: "log-" + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          date: "Jun 14",
          operator: "Compliance Guard",
          action: "Comprehensive EMR Node Deployment",
          metadata: `Expanded clinic '${compData.clinicName}' with ${freshClinic.servicesCount} services and registered EMR signature pipelines.`,
          ip: "10.0.4.15",
          node: "GCP-Secure-Core"
        };
        setAuditLogs(prev => [freshAuditLog, ...prev]);

        setIsSubmitting(false);
        setSuccessCode(generatedCode);
      }, 1500);
    }
  };

  return (
    <div className="bg-[#f0f4f1] min-h-full flex flex-col justify-start items-center py-8 px-4 overflow-y-auto selection:bg-[#24a872]/20 font-sans">
      
      {!successCode ? (
        <div className="max-w-4xl w-full bg-white border border-[#bccabf]/40 rounded-3xl shadow-xl p-5 md:p-8 space-y-6">
          
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center border-b border-[#bccabf]/30 pb-5">
            <MediKueLogo size="md" showText={true} />
            <h2 className="font-extrabold text-xl md:text-2xl text-[#191c1b] tracking-tight mt-3">
              Medikue Clinic Expansion & Joint Registration
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-lg">
              Onboard your clinic node, verify doctor parameters, structure live working schedules, and setup integrated digital templates.
            </p>
          </div>

          {/* Toggle Segmented Switcher for Day-1 vs Comprehensive */}
          <div className="bg-[#eceeec] p-1 rounded-2xl flex max-w-lg mx-auto border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setRegistrationMode("quick");
                setErrorMsg("");
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                registrationMode === "quick" 
                  ? "bg-[#006c46] text-white shadow-md scale-[1.01]" 
                  : "text-[#3d4a41] hover:bg-slate-150"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">bolt</span>
              <div>
                <span className="block">Day 1 Quick Onboarding</span>
                <span className="block text-[9px] opacity-75 font-normal">Ready in 2 Mins</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setRegistrationMode("comprehensive");
                setErrorMsg("");
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                registrationMode === "comprehensive" 
                  ? "bg-[#006c46] text-white shadow-md scale-[1.01]" 
                  : "text-[#3d4a41] hover:bg-slate-150"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              <div>
                <span className="block">Comprehensive Program</span>
                <span className="block text-[9px] opacity-75 font-normal">EMR, Operations & Documents</span>
              </div>
            </button>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-start gap-2 max-w-xl mx-auto">
              <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
              <div>
                <span className="font-bold">Missing Compliance Information</span>
                <p className="font-normal mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* ==============================================
              COHORT A: DAY 1 QUICK REGISTRATION FORM
             ============================================== */}
          {registrationMode === "quick" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-6 max-w-2xl mx-auto text-xs text-slate-700">
              <div className="bg-[#24a872]/5 border border-[#24a872]/20 rounded-2xl p-4.5 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 border-b border-slate-200/60 pb-2">
                  <span className="material-symbols-outlined text-[#24a872] text-[20px]">flash_on</span>
                  <span className="font-extrabold text-sm text-[#006c46]">Day 1 Setup Information</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Name <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. City Life Pediatric Care"
                      value={quickData.clinicName}
                      onChange={e => setQuickData({ ...quickData, clinicName: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none">Target City <span className="text-red-500">*</span></label>
                    <select
                      value={quickData.city}
                      onChange={e => setQuickData({ ...quickData, city: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                    >
                      {cities.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none">Mobile Number <span className="text-red-500">*</span></label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9845012345"
                      value={quickData.mobileNumber}
                      onChange={e => setQuickData({ ...quickData, mobileNumber: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none font-sans flex items-center gap-1">
                      <span>Doctor-In-Charge Name</span>
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1 rounded">Verified ✓</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Ramesh Chawla"
                      value={quickData.docName}
                      onChange={e => setQuickData({ ...quickData, docName: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none">Primary Specialty <span className="text-red-500">*</span></label>
                    <input
                      list="quick-specialties"
                      required
                      placeholder="e.g. General Physician or Custom Specialty"
                      value={quickData.specialty}
                      onChange={e => setQuickData({ ...quickData, specialty: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                    <datalist id="quick-specialties">
                      <option value="General Physician" />
                      <option value="Pediatric" />
                      <option value="Gynecology" />
                      <option value="Multispecialty" />
                      <option value="Dental" />
                      <option value="Physiotherapy" />
                      <option value="Cardiology" />
                      <option value="Dermatology" />
                      <option value="Orthopedics" />
                    </datalist>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 leading-none">Number of Doctors</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Number of doctors on grid"
                      value={quickData.numDoctors}
                      onChange={e => setQuickData({ ...quickData, numDoctors: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1 leading-none">WhatsApp Connected Number <span className="text-red-500">*</span></label>
                    <input
                      type="tel"
                      required
                      placeholder="For automated patient token and wait-time notifications"
                      value={quickData.whatsAppNumber}
                      onChange={e => setQuickData({ ...quickData, whatsAppNumber: e.target.value })}
                      className="w-full h-10 bg-slate-50 border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">✓ Your token status notifications will be routed automatically through this WhatsApp node.</p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 bg-[#006c46] hover:bg-[#005234] text-white rounded-xl font-bold transition-all shadow-md active:scale-95 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Saving Live Fast Sync Node ...</span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">speed</span>
                    <span>Submit Quick Registration Node</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* ==============================================
              COHORT B: COMPREHENSIVE MULTI-STEP WIZARD
             ============================================== */}
          {registrationMode === "comprehensive" && (
            <div className="space-y-6">
              
              {/* Steps Progress Indicator bar */}
              <div className="grid grid-cols-4 gap-2 text-center select-none">
                {[
                  { step: 1, label: "Basic Profile", s: "Clinic Info" },
                  { step: 2, label: "Doctor Portfolio", s: "Dr Info" },
                  { step: 3, label: "Live Operations", s: "Ops Settings" },
                  { step: 4, label: "EMR Digital Setup", s: "EMR Setup" }
                ].map(item => {
                  const isActive = comprehensiveStep === item.step;
                  const isDone = comprehensiveStep > item.step;
                  return (
                    <div key={item.step} className="space-y-1.5">
                      <div className={`h-2.5 rounded-full transition-all duration-300 ${
                        isActive ? "bg-[#006c46]" : isDone ? "bg-emerald-400" : "bg-slate-200"
                      }`} />
                      <div className="text-[10px] leading-tight">
                        <span className={`block font-black hidden sm:block ${isActive ? "text-[#006c46]" : "text-slate-500"}`}>{item.label}</span>
                        <span className={`block font-bold sm:hidden ${isActive ? "text-[#006c46]" : "text-slate-500"}`}>{item.s}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-6 text-xs text-slate-700">
                
                {/* -------------------- STEP 1: Clinic Profile -------------------- */}
                {comprehensiveStep === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">local_hospital</span>
                        Clinic Profile Credentials (Step 1 of 4)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Name <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. Medikue Green Multispecialty"
                            value={compData.clinicName}
                            onChange={e => setCompData({ ...compData, clinicName: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Type <span className="text-red-500">*</span></label>
                          <input
                            list="comp-specialties"
                            required
                            placeholder="e.g. General Physician or Custom Specialty"
                            value={compData.clinicType}
                            onChange={e => setCompData({ ...compData, clinicType: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                          <datalist id="comp-specialties">
                            <option value="General Physician" />
                            <option value="Pediatric" />
                            <option value="Gynecology" />
                            <option value="Multispecialty" />
                            <option value="Dental" />
                            <option value="Physiotherapy" />
                            <option value="Cardiology" />
                            <option value="Dermatology" />
                            <option value="Orthopedics" />
                          </datalist>
                        </div>

                        {/* File Upload simulations for Clinic Logo and Photos */}
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Brand Logo</label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => simulateFileName("logo", setUploadedLogo)}
                              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 h-9 font-bold px-3 rounded-lg flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer flex-shrink-0"
                            >
                              <span className="material-symbols-outlined text-[14px]">branding_watermark</span>
                              <span>Simulate Logo Upload</span>
                            </button>
                            <div className="border border-dashed border-slate-300 rounded-lg px-2 flex items-center flex-grow text-[10px] text-slate-500 bg-slate-50 truncate">
                              {uploadedLogo || "No file chosen"}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Exterior & Interior Photos</label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={handleAddPhotoMultiple}
                              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 h-9 font-bold px-3 rounded-lg flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer flex-shrink-0"
                            >
                              <span className="material-symbols-outlined text-[14px]">add_a_photo</span>
                              <span>Attach Exterior/Interior</span>
                            </button>
                            <div className="border border-dashed border-slate-300 rounded-lg px-2 flex items-center flex-grow text-[9px] text-[#24a872] bg-emerald-50 truncate font-semibold">
                              {uploadedPhotos.length > 0 
                                ? `Attached: ${uploadedPhotos.join(", ")}` 
                                : "No photos uploaded yet"}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Establishment Year</label>
                          <input
                            type="number"
                            min="1950"
                            max="2026"
                            placeholder="e.g. 2018"
                            value={compData.establishmentYear}
                            onChange={e => setCompData({ ...compData, establishmentYear: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Establishment Registration Number</label>
                          <input
                            type="text"
                            placeholder="e.g. MUNI-KA-4521/2020"
                            value={compData.registrationNumber}
                            onChange={e => setCompData({ ...compData, registrationNumber: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Geography parameters */}
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">location_on</span>
                        Clinic Geographic Grid Coordinates
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Complete Address <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="Street, Block, Sector details"
                            value={compData.completeAddress}
                            onChange={e => setCompData({ ...compData, completeAddress: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">City <span className="text-red-500">*</span></label>
                          <select
                            value={compData.city}
                            onChange={e => setCompData({ ...compData, city: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            {cities.map(c => (
                              <option key={c.id} value={c.name}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">State <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. Karnataka"
                            value={compData.state}
                            onChange={e => setCompData({ ...compData, state: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">PIN Code <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. 560034"
                            value={compData.pinCode}
                            onChange={e => setCompData({ ...compData, pinCode: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Landmark</label>
                          <input
                            type="text"
                            placeholder="e.g. Opposite Municipal Metro Station"
                            value={compData.landmark}
                            onChange={e => setCompData({ ...compData, landmark: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Google Maps Coordinate Location Link</label>
                          <input
                            type="text"
                            placeholder="e.g. https://maps.google.com/?q=12.9716,77.5946"
                            value={compData.gmapsLocation}
                            onChange={e => setCompData({ ...compData, gmapsLocation: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">✓ Powers the Live Patient Map Search locating your physical dispensary cabin.</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(2)}
                        className="bg-[#006c46] hover:bg-[#005234] text-white font-bold h-11 px-6 rounded-xl flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 text-xs shadow-xs"
                      >
                        <span>Next: Doctor Portfolio</span>
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* -------------------- STEP 2: Doctor Information -------------------- */}
                {comprehensiveStep === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">medical_services</span>
                        Practitioner Profile Details (Step 2 of 4)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Doctor Full Name <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. Dr. Ramesh Chawla"
                            value={compData.docFullName}
                            onChange={e => setCompData({ ...compData, docFullName: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Specialization <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. Pediatrics Specialist"
                            value={compData.docSpecialization}
                            onChange={e => setCompData({ ...compData, docSpecialization: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Qualifications <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. MBBS, MD (Paed.), DCH"
                            value={compData.docQualification}
                            onChange={e => setCompData({ ...compData, docQualification: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Years of Experience</label>
                          <input
                            type="number"
                            min="1"
                            value={compData.docExperience}
                            onChange={e => setCompData({ ...compData, docExperience: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Medical Council Registration Number <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. KMC-72941-A"
                            value={compData.docMedicalCouncilLicense}
                            onChange={e => setCompData({ ...compData, docMedicalCouncilLicense: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Languages Spoken</label>
                          <input
                            type="text"
                            placeholder="e.g. English, Hindi, Punjabi"
                            value={compData.docLanguages}
                            onChange={e => setCompData({ ...compData, docLanguages: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Consultation Fees (₹) <span className="text-red-500">*</span></label>
                          <input
                            type="number"
                            min="0"
                            step="50"
                            placeholder="e.g. 500"
                            value={compData.docConsultationFees}
                            onChange={e => setCompData({ ...compData, docConsultationFees: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">OPD Timings Details</label>
                          <input
                            type="text"
                            placeholder="e.g. Mon-Sat: 10:00 AM - 2:00 PM"
                            value={compData.docOpdTimings}
                            onChange={e => setCompData({ ...compData, docOpdTimings: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Doctor's Public Profile Pic</label>
                          <button
                            type="button"
                            onClick={() => simulateFileName("docPhoto", setUploadedDocPhoto)}
                            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 h-10 font-bold px-3 rounded-lg flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer w-full"
                          >
                            <span className="material-symbols-outlined text-[14px]">face</span>
                            <span className="truncate">{uploadedDocPhoto || "Simulate Public Photo Capture"}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Verification files section */}
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">verified</span>
                        Compliance Certificate Upload Simulation
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                        <div className="bg-white border rounded-xl p-3 flex flex-col justify-between h-28 border-slate-200">
                          <span className="text-[10px] text-slate-500 font-bold block">Medical Registration Cert</span>
                          <span className="text-[9px] text-[#24a872] truncate my-1 font-mono">{uploadedRegCert || "No PDF linked"}</span>
                          <button
                            type="button"
                            onClick={() => simulateFileName("mciCert", setUploadedRegCert)}
                            className="w-full py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold cursor-pointer"
                          >
                            Simulate Attachment
                          </button>
                        </div>

                        <div className="bg-white border rounded-xl p-3 flex flex-col justify-between h-28 border-slate-200">
                          <span className="text-[10px] text-slate-500 font-bold block">Degree Certificate PG/UG</span>
                          <span className="text-[9px] text-[#24a872] truncate my-1 font-mono">{uploadedDegreeCert || "No PDF linked"}</span>
                          <button
                            type="button"
                            onClick={() => simulateFileName("degree", setUploadedDegreeCert)}
                            className="w-full py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold cursor-pointer"
                          >
                            Simulate Attachment
                          </button>
                        </div>

                        <div className="bg-white border rounded-xl p-3 flex flex-col justify-between h-28 border-slate-200">
                          <span className="text-[10px] text-slate-500 font-bold block">Government Photo ID</span>
                          <span className="text-[9px] text-[#24a872] truncate my-1 font-mono">{uploadedGovtId || "No PDF linked"}</span>
                          <button
                            type="button"
                            onClick={() => simulateFileName("govtId", setUploadedGovtId)}
                            className="w-full py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold cursor-pointer"
                          >
                            Simulate Attachment
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(1)}
                        className="border border-[#bccabf] hover:bg-slate-100 text-[#3d4a41] font-bold h-11 px-5 rounded-xl flex items-center gap-1 cursor-pointer transition-transform active:scale-95 text-xs"
                      >
                        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                        <span>Back to Step 1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(3)}
                        className="bg-[#006c46] hover:bg-[#005234] text-white font-bold h-11 px-6 rounded-xl flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 text-xs shadow-xs"
                      >
                        <span>Next: Clinic Operations</span>
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* -------------------- STEP 3: Clinic Operations -------------------- */}
                {comprehensiveStep === 3 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                        Hours & Working Flow Settings (Step 3 of 4)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Monday–Sunday Timings <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="e.g. Monday-Saturday: 9am-1pm, 4pm-9pm"
                            value={compData.opsWorkingHours}
                            onChange={e => setCompData({ ...compData, opsWorkingHours: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Holiday Schedule</label>
                          <input
                            type="text"
                            placeholder="e.g. Closed on Sundays & National holidays"
                            value={compData.opsHolidaySchedule}
                            onChange={e => setCompData({ ...compData, opsHolidaySchedule: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Walk-in Queue Allowed?</label>
                          <select
                            value={compData.opsWalkInAllowed}
                            onChange={e => setCompData({ ...compData, opsWalkInAllowed: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            <option value="Yes">Yes - Walk-in Live QR tokens allowed</option>
                            <option value="No">No - Strict pre-booked slots only</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Smart Queue Slot Duration</label>
                          <select
                            value={compData.opsSlotDuration}
                            onChange={e => setCompData({ ...compData, opsSlotDuration: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            <option value="5">5 mins slot (Fast-Flow OPD)</option>
                            <option value="10">10 mins slot</option>
                            <option value="15">15 mins slot (Pediatric/Cons)</option>
                            <option value="20">20 mins slot (Therapy/Diagnostics)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Average Daily Patients Capacity</label>
                          <input
                            type="number"
                            value={compData.opsAvgPatientsPerDay}
                            onChange={e => setCompData({ ...compData, opsAvgPatientsPerDay: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1 leading-none">Number of Doctors</label>
                            <input
                              type="number"
                              value={compData.opsNumDoctors}
                              onChange={e => setCompData({ ...compData, opsNumDoctors: e.target.value })}
                              className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1 leading-none">Number of Staff members</label>
                            <input
                              type="number"
                              value={compData.opsNumStaff}
                              onChange={e => setCompData({ ...compData, opsNumStaff: e.target.value })}
                              className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Services Available checklists */}
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">gpp_good</span>
                        Services & Dispensary Available Checkboxes
                      </h4>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {Object.keys(compData.servicesAvailable).map((serviceKey) => {
                          const isChecked = (compData.servicesAvailable as any)[serviceKey];
                          return (
                            <label
                              key={serviceKey}
                              className={`flex items-center gap-2 p-2.5 border rounded-xl cursor-pointer select-none transition-all ${
                                isChecked 
                                  ? "bg-emerald-50 text-[#006c46] border-[#24a872]/40 font-bold" 
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleServiceCheckboxChange(serviceKey)}
                                className="w-4 h-4 rounded text-[#006c46] focus:ring-0 cursor-pointer"
                              />
                              <span className="text-xs">{serviceKey.replace(/([A-Z])/g, ' $1').trim()}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(2)}
                        className="border border-[#bccabf] hover:bg-slate-100 text-[#3d4a41] font-bold h-11 px-5 rounded-xl flex items-center gap-1 cursor-pointer transition-transform active:scale-95 text-xs"
                      >
                        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                        <span>Back to Step 2</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(4)}
                        className="bg-[#006c46] hover:bg-[#005234] text-white font-bold h-11 px-6 rounded-xl flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 text-xs shadow-xs"
                      >
                        <span>Next: EMR & Digital Templates</span>
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* -------------------- STEP 4: EMR & Digital Setup -------------------- */}
                {comprehensiveStep === 4 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">file_present</span>
                        Existing Practice & EMR Migration (Step 4 of 4)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Currently using paper prescription records?</label>
                          <select
                            value={compData.emrPaperRecords}
                            onChange={e => setCompData({ ...compData, emrPaperRecords: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            <option value="Yes">Yes, primary paper-based</option>
                            <option value="No">No, paperless/hybrid</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Using clinical software already?</label>
                          <select
                            value={compData.emrUsingSoftware}
                            onChange={e => setCompData({ ...compData, emrUsingSoftware: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            <option value="No">No - Move straight to Medikue EMR</option>
                            <option value="Yes">Yes - Currently active software</option>
                          </select>
                        </div>

                        {compData.emrUsingSoftware === "Yes" && (
                          <div className="sm:col-span-2">
                            <label className="block font-bold text-slate-700 mb-1 leading-none">Legacy Software Name <span className="text-red-500">*</span></label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Practo Pro, Clinicia"
                              value={compData.emrSoftwareName}
                              onChange={e => setCompData({ ...compData, emrSoftwareName: e.target.value })}
                              className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Need old patient medical records imported?</label>
                          <select
                            value={compData.emrNeedOldRecordsImported}
                            onChange={e => setCompData({ ...compData, emrNeedOldRecordsImported: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-2 focus:outline-none focus:border-[#006c46]"
                          >
                            <option value="Yes">Yes, import cumulative patient profile registry</option>
                            <option value="No">No, fresh start on Medikue</option>
                          </select>
                        </div>

                        {compData.emrNeedOldRecordsImported === "Yes" && (
                          <div>
                            <label className="block font-bold text-slate-700 mb-1 leading-none">Number of existing patient profiles to sync</label>
                            <input
                              type="number"
                              value={compData.emrNumExistingPatients}
                              onChange={e => setCompData({ ...compData, emrNumExistingPatients: e.target.value })}
                              className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Prescription and signature uploads setup */}
                    <div className="bg-slate-50/70 border border-[#bccabf]/30 rounded-2xl p-4.5 space-y-4">
                      <h4 className="font-extrabold text-sm text-[#006c46] border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">draw</span>
                        Digital EMR Prescription & Letterhead Assets
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Prescription Template preference</label>
                          <input
                            type="text"
                            value={compData.emrPrescriptionTemplate}
                            onChange={e => setCompData({ ...compData, emrPrescriptionTemplate: e.target.value })}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 focus:outline-none focus:border-[#006c46]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none font-sans flex items-center gap-1">
                            <span>Digital Signature Upload</span>
                            <span className="text-[9px] text-slate-400 font-mono">(PNG transparency recommended)</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => simulateFileName("sig", setUploadedDigitalSig)}
                            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 h-10 font-bold px-3 rounded-lg flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer w-full text-left"
                          >
                            <span className="material-symbols-outlined text-[14px]">signature</span>
                            <span className="truncate">{uploadedDigitalSig || "Simulate Secure Stamp/Signature Upload"}</span>
                          </button>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 leading-none">Clinic Letterhead Artwork</label>
                          <button
                            type="button"
                            onClick={() => simulateFileName("letterhead", setUploadedLetterhead)}
                            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 h-10 font-bold px-3 rounded-lg flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer w-full text-left"
                          >
                            <span className="material-symbols-outlined text-[14px]">description</span>
                            <span className="truncate">{uploadedLetterhead || "Simulate Official Letterhead PDF Upload"}</span>
                          </button>
                        </div>

                        <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 flex items-start gap-1.5 leading-tight text-[#006c46]">
                          <span className="material-symbols-outlined text-[16px] shrink-0">task_alt</span>
                          <div>
                            <span className="font-bold">Medikue Verified Signatures</span>
                            <p className="text-[10px] text-slate-600 font-normal mt-0.5">Under Municipal Law, uploaded clinic letterheads and GP digitizations automatically print the Medikue right tick verification.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setComprehensiveStep(3)}
                        className="border border-[#bccabf] hover:bg-slate-100 text-[#3d4a41] font-bold h-11 px-5 rounded-xl flex items-center gap-1 cursor-pointer transition-transform active:scale-95 text-xs"
                      >
                        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                        <span>Back to Step 3</span>
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-[#006c46] hover:bg-[#005234] text-white font-bold h-11 px-6 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 text-xs shadow-md disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <span>Encrypting Onboarding Schema...</span>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
                            <span>Verify & Complete Onboarding</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

              </form>
            </div>
          )}
        </div>
      ) : (
        /* Success splash screen sheet */
        <div className="max-w-xl w-full bg-white border border-[#bccabf]/40 rounded-3xl p-6 md:p-8 space-y-6 text-center shadow-2xl">
          <div className="w-16 h-16 bg-[#e6f4ea] text-[#006c46] rounded-full flex items-center justify-center mx-auto shadow-inner">
            <span className="material-symbols-outlined text-3xl font-bold animate-bounce">verified_user</span>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-[#006c46] text-[10px] font-extrabold px-3 py-1 rounded-full border border-[#24a872]/20 shadow-xs">
              <span>MEDIKUE PLATFORM EXPANSION</span>
              <span>✓</span>
            </div>
            
            <h3 className="font-extrabold text-2xl text-[#191c1b] tracking-tight">Onboarding Payload Synced</h3>
            <p className="text-xs text-slate-500">
               Your decentralized municipal application code is <strong className="font-mono text-[#006c46] bg-[#24a872]/10 px-2 py-0.5 rounded text-sm">{successCode}</strong>.
            </p>
          </div>

          <div className="bg-[#f0fcf5] border border-[#24a872]/20 rounded-2xl p-5 text-xs text-[#006c46] font-sans leading-relaxed text-left space-y-2 shadow-inner">
            <div className="font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[18px]">lock_open</span>
              <span>Demo State Auto-Synchronization Program</span>
            </div> 
            <p className="font-normal text-slate-600 text-[11px]">
              We have successfully deployed the clinic node <strong>{registrationMode === "quick" ? quickData.clinicName : compData.clinicName}</strong> on the regional city grid mapped to <strong>{registrationMode === "quick" ? quickData.city : compData.city}</strong>.
            </p>
            <div className="pt-2.5 border-t border-[#24a872]/10 flex flex-col gap-1 text-[11px] font-bold">
              <span className="text-[#006c46] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Status: Pending Superadmin Verification Review
              </span>
              <span className="text-[#006c46]">
                Created Staff Account: standard Receptionist account provisioned
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => onChangeRole("superadmin")}
              className="flex-1 h-11 bg-[#006c46] text-white font-bold rounded-xl text-xs hover:bg-[#005e3a] cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
              <span>Review in Super Admin Hub</span>
            </button>
            <button
              onClick={() => {
                setSuccessCode(null);
                setUploadedLogo(null);
                setUploadedPhotos([]);
                setUploadedDocPhoto(null);
                setUploadedRegCert(null);
                setUploadedDegreeCert(null);
                setUploadedGovtId(null);
                setUploadedLetterhead(null);
                setUploadedDigitalSig(null);
                setComprehensiveStep(1);
                setQuickData({
                  clinicName: "",
                  city: "Bengaluru",
                  mobileNumber: "",
                  docName: "",
                  specialty: "General Physician",
                  numDoctors: "1",
                  whatsAppNumber: ""
                });
                setCompData({
                  clinicName: "",
                  clinicType: "General Physician",
                  establishmentYear: "2020",
                  registrationNumber: "",
                  completeAddress: "",
                  city: "Bengaluru",
                  state: "Karnataka",
                  pinCode: "",
                  gmapsLocation: "",
                  landmark: "",
                  docFullName: "",
                  docSpecialization: "General Consultation",
                  docQualification: "MBBS, MD",
                  docMedicalCouncilLicense: "",
                  docExperience: "8",
                  docLanguages: "English, Hindi, Kannada",
                  docConsultationFees: "500",
                  docOpdTimings: "09:00 AM - 12:30 PM, 04:30 PM - 08:30 PM",
                  opsWorkingHours: "Monday - Saturday timings: 9:00 AM - 9:00 PM",
                  opsHolidaySchedule: "Closed on National Holidays and Sundays",
                  opsWalkInAllowed: "Yes",
                  opsAppointmentOnly: "No",
                  opsSlotDuration: "15",
                  opsAvgPatientsPerDay: "35",
                  opsNumDoctors: "1",
                  opsNumStaff: "2",
                  servicesAvailable: {
                    Consultation: true,
                    Vaccination: true,
                    Diagnostics: false,
                    Pharmacy: true,
                    Physiotherapy: false,
                    HealthCheckups: true,
                    HomeVisit: false,
                    Teleconsultation: false,
                    MinorProcedures: false
                  },
                  emrPaperRecords: "Yes",
                  emrUsingSoftware: "No",
                  emrSoftwareName: "",
                  emrPrescriptionTemplate: "Default Comprehensive Layout",
                  emrInvestigationTemplate: "Standard Primary Template",
                  emrFollowUpTemplate: "Standard Follow-Up Notification",
                  emrNeedOldRecordsImported: "Yes",
                  emrNumExistingPatients: "150"
                });
              }}
              className="border border-[#bccabf] bg-slate-50 hover:bg-slate-100 text-[#3d4a41] font-bold h-11 px-4 rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">add_business</span>
              <span>Join Another Clinic</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
