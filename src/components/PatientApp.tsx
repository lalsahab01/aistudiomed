/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Doctor, Patient, Feedback } from "../types";
import { ABSTRACT_BG_IMAGE } from "../data";
import MediKueLogo from "./MediKueLogo";

interface PatientAppProps {
  doctors: Doctor[];
  patients: Patient[];
  onAddPatient: (patientData: Omit<Patient, "id" | "tokenNumber" | "status" | "entryTime" | "medications" | "diagnosis" | "notes"> & { status?: Patient["status"]; tokenNumber?: number }) => Patient;
  onAddFeedback: (feedback: Omit<Feedback, "id">) => void;
  onLeaveQueue: (patientId: string) => void;
  clinics?: any[];
  setClinics?: React.Dispatch<React.SetStateAction<any[]>>;
  pendingDoctors?: any[];
  setPendingDoctors?: React.Dispatch<React.SetStateAction<any[]>>;
  staffMembers?: any[];
  setStaffMembers?: React.Dispatch<React.SetStateAction<any[]>>;
  setAuditLogs?: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function PatientApp({
  doctors,
  patients,
  onAddPatient,
  onAddFeedback,
  onLeaveQueue,
  clinics = [],
  setClinics,
  pendingDoctors = [],
  setPendingDoctors,
  staffMembers = [],
  setStaffMembers,
  setAuditLogs
}: PatientAppProps) {
  // Local Flow: 'landing' | 'select-doctor' | 'register' | 'tracking' | 'feedback' | 'success'
  const [activeScreen, setActiveScreen] = useState<string>("landing");
  const [selectedDocId, setSelectedDocId] = useState<string>("doc-sharma");
  const [lang, setLang] = useState<"en" | "hi">("en");

  // Dynamic Geolocation Coordination Settings
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>({ lat: 12.9716, lng: 77.5946 }); // Default close to Bengaluru
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedClinicId, setSelectedClinicId] = useState<string>("all");
  const [locationStatus, setLocationStatus] = useState<"idle" | "detecting" | "detected" | "error" | "simulated">("simulated");
  const [activeTab, setActiveTab] = useState<"doctors" | "clinics">("clinics"); // Default to clinics view so they instantly see live geographic grids!
  const [selectedCityFilter, setSelectedCityFilter] = useState<string>("All");
  
  // Interactive Modal for scanning Clinic QR codes
  const [activeQrModalClinic, setActiveQrModalClinic] = useState<any | null>(null);

  // Payment states for online vs clinic lobby payment routes
  const [paymentModeSelection, setPaymentModeSelection] = useState<"online" | "desk">("online");
  const [showDeskPaymentPopup, setShowDeskPaymentPopup] = useState(false);
  const [showOnlinePaymentGateway, setShowOnlinePaymentGateway] = useState(false);
  const [isPayingGateLoading, setIsPayingGateLoading] = useState(false);

  // Clinic Hard Coordinates Map (Preset)
  const CLINIC_COORDS: { [key: string]: { lat: number; lng: number } } = {
    "clinic-apollo": { lat: 12.9784, lng: 77.5902 }, // Bengaluru MG Road
    "clinic-max": { lat: 28.6139, lng: 77.2090 },    // Delhi Connaught Place
    "clinic-hope": { lat: 19.0176, lng: 72.8561 },   // Mumbai Dadar
    "clinic-dharma": { lat: 18.5126, lng: 73.8529 }, // Pune Deccan
    "clinic-carefirst": { lat: 26.8500, lng: 80.9499 } // Lucknow Hazratganj
  };

  const getClinicCoords = (clinic: any) => {
    if (CLINIC_COORDS[clinic.id]) return CLINIC_COORDS[clinic.id];
    const hash = clinic.name.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
    const offsetLat = (hash % 100) / 1500 - 0.03;
    const offsetLng = (hash % 80) / 1500 - 0.02;
    
    const base = {
      "Bengaluru": { lat: 12.9716, lng: 77.5946 },
      "Delhi-NCR": { lat: 28.7041, lng: 77.1025 },
      "Mumbai": { lat: 19.0760, lng: 72.8777 },
      "Pune": { lat: 18.5204, lng: 73.8567 },
      "Lucknow": { lat: 26.8467, lng: 80.9462 }
    }[clinic.city as string] || { lat: 12.9716, lng: 77.5946 };

    return { lat: base.lat + offsetLat, lng: base.lng + offsetLng };
  };

  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return parseFloat((R * c).toFixed(1));
  };

  // Detect live browser location setting
  const handleDetectLiveLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocationStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocationStatus("detected");
      },
      (error) => {
        console.error("GPS detection error:", error);
        setLocationStatus("error");
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  // OTP Verification Simulation State
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpEntered, setOtpEntered] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [isOtpLoading, setIsOtpLoading] = useState(false);
  const [otpErrorMsg, setOtpErrorMsg] = useState("");

  // Registration Form State
  const [formData, setFormState] = useState({
    name: "",
    phone: "",
    age: "",
    gender: "Male" as "Male" | "Female" | "Other",
    reason: ""
  });

  // Active tracked patient (default to Rajesh Kumar so they don't have to register from scratch to see the beautiful token #14 tracking screen)
  const defaultTracked = patients.find(p => p.id === "pat-rajesh") || null;
  const [trackedPatient, setTrackedPatient] = useState<Patient | null>(defaultTracked);

  // Opt-in for WhatsApp
  const [whatsAppOptIn, setWhatsOptIn] = useState(true);

  // Feedback states
  const [docRating, setDocRating] = useState<number>(4);
  const [waitRating, setWaitRating] = useState<number>(3);
  const [facilityRating, setFacilityRating] = useState<number>(4);
  const [comments, setComments] = useState<string>("");

  // Handle phone auto-complete/returning patient search
  const handlePhoneChange = (num: string) => {
    // Only numeric raw digits
    const cleaned = num.replace(/\D/g, "");
    setFormState(prev => ({ ...prev, phone: cleaned }));
    setOtpRequested(false);
    setOtpVerified(false);
    setOtpEntered("");
    setOtpErrorMsg("");

    if (cleaned === "9876543210") {
      // Auto-prefill Rajesh कुमार's details
      setFormState(prev => ({
        ...prev,
        name: "Rajesh Kumar",
        age: "38",
        gender: "Male" as const,
        reason: "Fever & Cold"
      }));
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    if (!otpVerified) {
      setOtpErrorMsg(lang === "en" ? "Mobile validation required: Please request and confirm the SMS verification passcode first." : "मोबाइल सत्यापन आवश्यक: कृपया संदेश कोड की पुष्टि करें।");
      return;
    }

    if (paymentModeSelection === "online") {
      setShowOnlinePaymentGateway(true);
      setIsPayingGateLoading(true);
      setTimeout(() => {
        setIsPayingGateLoading(false);
      }, 2000);
    } else {
      setShowDeskPaymentPopup(true);
    }
  };

  const confirmOnlinePaymentSync = () => {
    const fee = doctors.find(d => d.id === selectedDocId)?.fee || 500;
    const newPat = onAddPatient({
      name: formData.name,
      phone: formData.phone,
      age: parseInt(formData.age) || 30,
      gender: formData.gender,
      reason: formData.reason,
      paymentAmount: fee,
      paymentMethod: "UPI" as const,
      status: "waiting",
      tokenNumber: undefined // Will assign automatic token
    });

    setOtpRequested(false);
    setOtpVerified(false);
    setOtpEntered("");
    setShowOnlinePaymentGateway(false);

    setTrackedPatient(newPat);
    setActiveScreen("tracking");
  };

  const confirmDeskPaymentRegistration = () => {
    const fee = doctors.find(d => d.id === selectedDocId)?.fee || 500;
    const newPat = onAddPatient({
      name: formData.name,
      phone: formData.phone,
      age: parseInt(formData.age) || 30,
      gender: formData.gender,
      reason: formData.reason,
      paymentAmount: fee,
      paymentMethod: "Pending" as const,
      status: "unpaid-online",
      tokenNumber: 0 // Explicitly unassigned token
    });

    setOtpRequested(false);
    setOtpVerified(false);
    setOtpEntered("");
    setShowDeskPaymentPopup(false);

    setTrackedPatient(newPat);
    setActiveScreen("tracking");
  };

  const handleFeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddFeedback({
      patientName: trackedPatient?.name || "Anonymity",
      doctorRating: docRating,
      waitTimeRating: waitRating,
      facilityRating: facilityRating,
      comments: comments
    });
    setActiveScreen("success");
    // Clear feedback state
    setComments("");
  };

  // Compute serving details
  const activeDocObj = doctors.find(d => d.id === (trackedPatient ? "doc-sharma" : selectedDocId)) || doctors[0];
  const nowServingNum = patients.find(p => p.status === "in-chamber")?.tokenNumber || 9;
  const aheadCount = trackedPatient
    ? patients.filter(p => p.status === "waiting" && p.tokenNumber < trackedPatient.tokenNumber).length
    : 5;

  return (
    <div className="bg-[#f7faf8] text-[#191c1b] h-full flex flex-col font-sans relative overflow-hidden select-none outline-none">
      
      {/* Top Header */}
      <header className="bg-white border-b border-[#e6e9e7] flex justify-between items-center px-4 md:px-6 h-16 shrink-0 relative z-10 shadow-sm">
        <div className="flex items-center gap-2">
          {activeScreen !== "landing" && (
            <button
              onClick={() => {
                if (activeScreen === "select-doctor") setActiveScreen("landing");
                else if (activeScreen === "register") setActiveScreen("select-doctor");
                else if (activeScreen === "tracking") setActiveScreen("register");
                else if (activeScreen === "feedback") setActiveScreen("tracking");
                else if (activeScreen === "success") setActiveScreen("landing");
              }}
              className="text-[#3d4a41] hover:bg-slate-100 p-2 rounded-full transition-all active:scale-90"
              aria-label="Back"
            >
              <span className="material-symbols-outlined text-xl align-middle">arrow_back</span>
            </button>
          )}
          <MediKueLogo size="sm" showText={true} />
          {trackedPatient && (
            <div className="hidden sm:flex h-5 w-px bg-slate-200 mx-1"></div>
          )}
          {trackedPatient && (
            <span className="hidden sm:inline-flex items-center gap-1 bg-[#24a872]/10 text-[#006c46] text-[10px] px-2.5 py-0.5 rounded-full font-bold font-mono border border-[#24a872]/20">
              <span className="w-1 h-1 rounded-full bg-[#24a872]"></span>
              Token #{trackedPatient.tokenNumber} Tracked
            </span>
          )}
        </div>

        {/* Global Language Toggle Component */}
        <div className="flex bg-[#f2f4f2] border border-[#bccabf] rounded-full overflow-hidden shadow-xs shrink-0 self-center animate-fade-in">
          <button
            onClick={() => setLang("en")}
            className={`px-3 py-1 text-xs font-semibold select-none transition-all ${
              lang === "en"
                ? "bg-[#006c46] text-white"
                : "text-[#3d4a41] hover:bg-[#eceeec]"
            }`}
          >
            EN
          </button>
          <div className="w-[1px] bg-[#bccabf]"></div>
          <button
            onClick={() => setLang("hi")}
            className={`px-3 py-1 font-hindi text-xs font-semibold select-none transition-all ${
              lang === "hi"
                ? "bg-[#006c46] text-white"
                : "text-[#3d4a41] hover:bg-[#eceeec]"
            }`}
          >
            हिंदी
          </button>
        </div>
      </header>

      {/* Main Flow Canvas Wrapper */}
      <div className="flex-grow overflow-y-auto w-full relative z-0 flex flex-col">
        {activeScreen === "landing" && (
          <div className="min-h-full flex flex-col justify-center items-center px-4 relative py-6">
            {/* Background Pattern dots */}
            <div className="absolute inset-0 bg-[radial-gradient(#bccabf_1px,transparent_1px)] [background-size:24px_24px] opacity-35 pointer-events-none z-0"></div>
            
            <div className="relative z-10 max-w-sm w-full bg-white border border-[#bccabf]/30 rounded-2xl p-6 md:p-8 shadow-md text-center flex flex-col items-center">
              {/* Dynamic Incorporated Logo */}
              <MediKueLogo size="lg" showText={true} className="mb-4" />

              <div className="w-full bg-[#f2f4f2]/60 border border-[#bccabf]/25 rounded-xl p-2.5 mb-5 text-[11px] text-slate-600 flex items-center justify-center gap-1.5 font-medium leading-none select-none">
                <span className="w-2 h-2 rounded-full bg-[#24a872] animate-pulse"></span>
                <span>Active Smart Live Locator Engine Online</span>
              </div>

              <h2 className="font-bold text-xl text-[#191c1b] tracking-tight leading-snug mb-3">
                {lang === "en" ? "Welcome! Let's get you in the queue." : "स्वागत है! आइए आपको कतार में शामिल करें।"}
              </h2>

              <p className="font-hindi text-[#3d4a41] text-xs leading-relaxed mb-4">
                {lang === "en" ? "Instant smartphone registration, skip waiting room stress." : "त्वरित मोबाइल पंजीकरण, प्रतीक्षा गृह के तनाव को छोड़ें।"}
              </p>

              <div className="w-full h-[1px] bg-[#bccabf]/30 my-4"></div>

              <div className="flex items-center gap-2 text-[#3d4a41] text-xs justify-center mb-6 select-none font-mono">
                <span className="material-symbols-outlined text-[16px] text-[#24a872]">schedule</span>
                <span>{lang === "en" ? "Average wait time: 12-15 mins" : "औसत प्रतीक्षा समय: 12-15 मिनट"}</span>
              </div>

              {/* Patient Demo shortcut link */}
              {defaultTracked && (
                <button
                  onClick={() => {
                    setTrackedPatient(defaultTracked);
                    setActiveScreen("tracking");
                  }}
                  className="mb-5 text-[11px] font-bold text-[#006c46] hover:underline cursor-pointer flex items-center gap-1 select-none"
                >
                  <span className="material-symbols-outlined text-[15px]">arrow_circle_right</span>
                  {lang === "en" ? "Track Active Token #14 (Rajesh Kumar)" : "सक्रिय टोकन #14 ट्रैक करें (राजेश कुमार)"}
                </button>
              )}

              {/* Main Button */}
              <button
                onClick={() => setActiveScreen("select-doctor")}
                className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white flex items-center justify-center gap-2 h-13 rounded-xl font-bold transition-all shadow-sm active:scale-95 cursor-pointer text-sm"
              >
                <span>{lang === "en" ? "Search & Join Queue" : "खोजें और कतार में शामिल हों"}</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}

        {/* Doctor & Clinic Selection with Geolocation & QR Scanner */}
        {activeScreen === "select-doctor" && (
          <div className="p-4 md:p-6 max-w-2xl mx-auto w-full flex-grow flex flex-col gap-5">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="font-bold text-xl tracking-tight text-emerald-950 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[24px] text-[#24a872]">share_location</span>
                  {lang === "en" ? "Interactive Live Directory" : "इंटरएक्टिव निर्देशिका"}
                </h2>
                <p className="text-xs text-[#5d5f5f]">
                  {lang === "en" 
                    ? "Locate live clinics nearest to you via device coordinates or scanning Node QRs." 
                    : "कोऑर्डिनेट्स या क्यूआर द्वारा अपने निकटतम क्लीनिकों का पता लगाएं।"}
                </p>
              </div>

              {/* Selector Tabs for Clinics or Raw Doctor directory */}
              <div className="flex bg-[#eceeec] p-1 rounded-xl w-full md:w-auto self-stretch md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("clinics")}
                  className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    activeTab === "clinics" ? "bg-[#006c46] text-white shadow-xs" : "text-[#3d4a41] hover:bg-white/50"
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">domain</span>
                  {lang === "en" ? "Live Clinics" : "लाइव क्लीनिक"}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("doctors")}
                  className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    activeTab === "doctors" ? "bg-[#006c46] text-white shadow-xs" : "text-[#3d4a41] hover:bg-white/50"
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">medical_services</span>
                  {lang === "en" ? "Doctors List" : "डॉक्टर सूची"}
                </button>
              </div>
            </div>

            {/* Smart Live GPS Locator Panel */}
            <div className="bg-[#24a872]/5 border border-[#24a872]/20 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                  <div>
                    <span className="font-bold text-slate-700">Live GPS Search: </span>
                    <span className="text-[#006c46] font-mono font-bold">
                      {locationStatus === "simulated" && `Simulated Mobile Node`}
                      {locationStatus === "detecting" && `Detecting Device Satellites...`}
                      {locationStatus === "detected" && `Live Coordinates Locked`}
                      {locationStatus === "error" && `Location service denied, simulated`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDetectLiveLocation}
                    disabled={locationStatus === "detecting"}
                    className="bg-white hover:bg-slate-50 text-[#006c46] border border-[#24a872]/30 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer select-none"
                  >
                    <span className="material-symbols-outlined text-[14px]">my_location</span>
                    {lang === "en" ? "Use My Live Device GPS" : "लाइव स्थान जानें"}
                  </button>
                </div>
              </div>

              {/* Preset location buttons for simulator coordinate dynamic updates */}
              <div className="space-y-1.5 pt-2.5 border-t border-[#24a872]/10">
                <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block">
                  Simulate Device Spotting (Changes your geographic center & updates distances instantly):
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { name: "Bengaluru", lat: 12.9716, lng: 77.5946, label: "Bengaluru Grid" },
                    { name: "Delhi-NCR", lat: 28.7041, lng: 77.1025, label: "Delhi-NCR Grid" },
                    { name: "Mumbai", lat: 19.0760, lng: 72.8777, label: "Mumbai Grid" },
                    { name: "Pune", lat: 18.5204, lng: 73.8567, label: "Pune Grid" },
                    { name: "Lucknow", lat: 26.8467, lng: 80.9462, label: "Lucknow Grid" }
                  ].map(simCity => {
                    const isActive = userCoords && Math.abs(userCoords.lat - simCity.lat) < 0.05;
                    return (
                      <button
                        key={simCity.name}
                        type="button"
                        onClick={() => {
                          setUserCoords({ lat: simCity.lat, lng: simCity.lng });
                          setLocationStatus("simulated");
                          setSelectedCityFilter(simCity.name);
                        }}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                            : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        📍 {simCity.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Search Field */}
              <div className="relative">
                <input
                  type="text"
                  placeholder={lang === "en" ? "Search clinics, specialties, or doctor names..." : "चिकित्सालय, विशेषता या डॉक्टर का नाम खोजें..."}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-[#bccabf] rounded-xl pl-9 pr-4 h-11 text-xs text-[#191c1b] focus:outline-none focus:border-[#006c46] shadow-xs"
                />
                <span className="material-symbols-outlined text-[#3d4a41] absolute left-3 top-3 text-[18px]">search</span>
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-3 top-3.5 text-[10px] text-slate-400 hover:text-slate-600 font-bold">
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* List Content */}
            {activeTab === "clinics" ? (
              <div className="space-y-3.5">
                {/* Dynamically Filtered Clinics with GPS calculations */}
                {clinics
                  .map(clinic => {
                    const coords = getClinicCoords(clinic);
                    const distance = userCoords 
                      ? getDistanceKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng)
                      : null;
                    return { ...clinic, distance };
                  })
                  .filter(clinic => {
                    const q = searchQuery.toLowerCase();
                    if (searchQuery) {
                      return (
                        clinic.name.toLowerCase().includes(q) ||
                        clinic.city.toLowerCase().includes(q)
                      );
                    }
                    if (selectedCityFilter !== "All" && selectedCityFilter !== "") {
                      return clinic.city.toLowerCase() === selectedCityFilter.toLowerCase();
                    }
                    return true;
                  })
                  // Sort by distance dynamically
                  .sort((a, b) => (a.distance || 0) - (b.distance || 0))
                  .map(clinic => {
                    const isClinicLive = clinic.status === "Verified";
                    return (
                      <div
                        key={clinic.id}
                        className="bg-white border border-[#bccabf]/40 hover:border-[#24a872]/50 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all duration-200 shadow-xs relative overflow-hidden group"
                      >
                        {/* Status bar marker */}
                        <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${
                          isClinicLive ? "bg-emerald-500" : "bg-amber-400"
                        }`}></div>

                        <div className="space-y-1 pl-2.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-800 text-sm group-hover:text-[#006c46] transition-colors">{clinic.name}</span>
                            <span className="text-[9px] text-slate-500 bg-slate-100 font-bold px-2 py-0.5 rounded">
                              {clinic.city}
                            </span>
                            {/* Live Badge */}
                            {isClinicLive ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded border border-emerald-500/10">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Live On Grid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded border border-amber-500/10">
                                Onboarding Audit
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500 font-semibold font-mono">
                            {/* Dynamic Distance Calculation Badge */}
                            {clinic.distance !== null && (
                              <span className="flex items-center gap-0.5 text-[#006c46] bg-[#24a872]/8 px-1.5 py-0.5 rounded">
                                <span className="material-symbols-outlined text-[12px]">location_on</span>
                                <span>{clinic.distance} km away</span>
                              </span>
                            )}
                            <span>| </span>
                            <span className="text-slate-450">Cumulative Patients Seen: <strong className="text-slate-600">{clinic.patientsServed || 120}</strong></span>
                          </div>
                        </div>

                        {/* Actions for inbuilt scan or booking */}
                        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end pt-2 md:pt-0 border-t border-slate-50 md:border-t-0 pl-2">
                          {/* Unique QR popup code button */}
                          <button
                            type="button"
                            onClick={() => setActiveQrModalClinic(clinic)}
                            className="bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-[#006c46] border border-slate-200 hover:border-[#24a872]/30 w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs"
                            title="Generate and scan this clinic's unique QR code"
                          >
                            <span className="material-symbols-outlined text-[20px] font-extrabold">qr_code_2</span>
                          </button>

                          <button
                            disabled={!isClinicLive}
                            onClick={() => {
                              // Link doctor that works at this clinic, or fall back
                              const matchedDoc = doctors.find(d => d.clinicId === clinic.id) || doctors[0];
                              setSelectedDocId(matchedDoc.id);
                              setActiveScreen("register");
                            }}
                            className={`flex-grow md:flex-grow-0 h-10 px-4 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              isClinicLive 
                                ? "bg-[#006c46] hover:bg-[#0f766e] text-white shadow-xs" 
                                : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                            }`}
                          >
                            <span>Join Clinic Queue</span>
                            <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              // Doctors tabs
              <div className="space-y-3.5">
                {doctors
                  .filter(doc => {
                    if (searchQuery) {
                      const q = searchQuery.toLowerCase();
                      return doc.name.toLowerCase().includes(q) || doc.specialty.toLowerCase().includes(q);
                    }
                    return true;
                  })
                  .map(doc => (
                    <div
                      key={doc.id}
                      className={`bg-white border rounded-2xl p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center hover:bg-[#f2f4f2]/30 transition-all border-[#bccabf]/60 relative ${
                        doc.status === "Offline" ? "opacity-65" : ""
                      }`}
                    >
                      <div className="flex gap-4 items-start w-full sm:w-auto">
                        <div className="relative shrink-0">
                          <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 flex-shrink-0 border border-[#bccabf]">
                            <img alt={doc.name} className="w-full h-full object-cover" src={doc.photoUrl} />
                          </div>
                          {doc.status === "Available" && (
                            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-[15px] leading-tight text-slate-800">{doc.name}</h3>
                          </div>
                          <p className="font-hindi text-[11px] text-[#5d5f5f] mt-0.5">{doc.hindiName}</p>
                          <p className="text-[11px] font-bold text-[#006c46] mt-0.5 uppercase tracking-wide">{doc.specialty}</p>

                          {/* Beautiful requested Verified Badger: below every doctor Right tick of Medikue Verified */}
                          <div className="mt-2 flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded border border-emerald-500/10">
                              <span>Medikue Verified</span>
                              <span className="text-[#24a872] font-black">✓</span>
                            </span>
                          </div>

                          <div className="mt-3.5 flex flex-wrap gap-2 text-[10px] font-bold font-mono">
                            <span className="flex items-center gap-1 bg-[#eceeec] text-slate-700 px-2 py-1 rounded-md">
                              <span className="material-symbols-outlined text-[13px]">schedule</span>
                              {doc.status === "Available" ? "No wait" : doc.status === "Busy" ? `${doc.waitTimeMin} min wait` : "Available tomorrow"}
                            </span>
                            <span className="flex items-center gap-1 bg-[#eceeec] text-slate-700 px-2 py-1 rounded-md">
                              <span className="material-symbols-outlined text-[13px]">payments</span>
                              ₹{doc.fee}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="w-full sm:w-auto self-stretch sm:self-center flex items-end shrink-0">
                        <button
                          type="button"
                          disabled={doc.status === "Offline"}
                          onClick={() => {
                            setSelectedDocId(doc.id);
                            setActiveScreen("register");
                          }}
                          className={`w-full sm:w-auto h-10 px-5 rounded-xl text-xs font-bold transition-all text-center select-none active:scale-95 cursor-pointer ${
                            doc.status === "Offline"
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                              : "bg-[#24a872] hover:bg-[#006c46] text-white shadow-xs"
                          }`}
                        >
                          {doc.status === "Offline" ? "Unavailable" : doc.status === "Busy" ? "Join Queue" : "Select Doctor"}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Registration Form */}
        {activeScreen === "register" && (
          <form
            onSubmit={handleRegisterSubmit}
            className="p-4 md:p-6 max-w-md mx-auto w-full flex-grow flex flex-col gap-5 justify-between"
          >
            <div className="space-y-4">
              <div>
                <h2 className="font-bold text-2xl tracking-tight">
                  {lang === "en" ? "Patient Details" : "मरीज़ का विवरण"}
                </h2>
                <h3 className="font-hindi text-sm text-[#3d4a41]">
                  {lang === "en" ? "Enter details to reserve your token." : "मरीज़ का विवरण दर्ज करें।"}
                </h3>
              </div>

              {/* Demo Hint */}
              <div className="p-3 bg-[#eceeec] rounded-lg border border-[#bccabf]/30 text-xs text-[#3d4a41]">
                <strong className="text-[#006c46]">💡 Quick Tip: </strong>
                {lang === "en" ? (
                  <>
                    Type <code className="font-mono bg-white px-1">9876543210</code> in the mobile field to auto-load returning patient <strong>Rajesh Kumar</strong>!
                  </>
                ) : (
                  <>
                    वापस आने वाले मरीज़ <strong>राजेश कुमार</strong> को तुरंत लोड करने के लिए <code className="font-mono bg-white px-1">9876543210</code> टाइप करें!
                  </>
                )}
              </div>

              {/* Phone Input */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-baseline mb-0.5">
                  <label className="font-semibold text-sm text-[#191c1b]" htmlFor="p-phone">Phone Number</label>
                  <span className="font-hindi text-xs text-[#5d5f5f]">फ़ोन नंबर</span>
                </div>
                <div className="relative flex items-center bg-white rounded-lg border border-[#bccabf] focus-within:border-[#006c46] focus-within:ring-1 focus-within:ring-[#006c46] overflow-hidden transition-all shadow-xs">
                  <div className="pl-3 pr-2 text-sm text-[#3d4a41] font-semibold border-r border-[#bccabf]/40 mr-2">
                    +91
                  </div>
                  <input
                    id="p-phone"
                    required
                    type="tel"
                    pattern="[0-9]{10}"
                    placeholder="e.g. 98123 45678"
                    value={formData.phone}
                    maxLength={10}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className="w-full h-12 bg-transparent border-none text-[#191c1b] placeholder:text-[#cbd5e1] outline-none text-sm"
                  />
                  <div className="pr-3 text-[#3d4a41]">
                    <span className="material-symbols-outlined text-[18px] align-middle">smartphone</span>
                  </div>
                </div>
              </div>

              {/* Dynamic SMS OTP Verification Controller Block */}
              {formData.phone.length === 10 && (
                <div className="bg-[#f0fcf5] border border-[#24a872]/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#006c46] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">verified_user</span>
                      OTP Verification Engine
                    </span>
                    {otpVerified ? (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[12px]">check</span> Secured
                      </span>
                    ) : (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[12px] animate-pulse">lock</span> Verification Pending
                      </span>
                    )}
                  </div>

                  {otpErrorMsg && (
                    <p className="text-[11px] text-red-650 bg-red-50 p-2 rounded-lg border border-red-100 font-semibold">{otpErrorMsg}</p>
                  )}

                  {!otpRequested && !otpVerified && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOtpLoading(true);
                        setOtpErrorMsg("");
                        setTimeout(() => {
                          setIsOtpLoading(false);
                          setOtpRequested(true);
                        }, 800);
                      }}
                      className="w-full h-10 bg-[#006c46]/10 text-[#006c46] hover:bg-[#006c46]/20 font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
                    >
                      {isOtpLoading ? (
                        <span>Simulating SMS Dispatch...</span>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[16px]">sms</span>
                          <span>Send OTP verification code</span>
                        </>
                      )}
                    </button>
                  )}

                  {otpRequested && !otpVerified && (
                    <div className="space-y-2">
                      <p className="text-[10px] text-slate-500 leading-tight">
                        We sent a simulated 4-digit code to <strong>+91 {formData.phone.slice(0, 3)} - *** - {formData.phone.slice(7)}</strong> via SMS. Enter <strong>1202</strong> below to proceed:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={otpEntered}
                          onChange={e => setOtpEntered(e.target.value.replace(/\D/g, ""))}
                          placeholder="e.g. 1202"
                          className="flex-grow h-10 bg-white border border-[#bccabf] rounded-lg px-3 text-sm focus:outline-none focus:border-[#006c46] font-mono tracking-widest text-center font-bold text-lg"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (otpEntered === "1202") {
                              setOtpVerified(true);
                              setOtpErrorMsg("");
                            } else {
                              setOtpErrorMsg(lang === "en" ? "Incorrect passkey! Please enter the simulated code 1202." : "गलत कोड! कृपया अनुकरणीय कोड 1202 दर्ज करें।");
                            }
                          }}
                          className="bg-[#006c46] hover:bg-[#005234] text-white font-bold text-xs px-4 h-10 rounded-lg cursor-pointer transition-colors"
                        >
                          Verify Code
                        </button>
                      </div>
                    </div>
                  )}

                  {otpVerified && (
                    <div className="space-y-3">
                      <p className="text-xs text-emerald-800 leading-snug bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20">
                        🎉 Phone verified! Detail directories synchronized.
                      </p>

                      {/* Family switcher shortcut (The exact feature: auto written returning, but can change manually for family members!) */}
                      <div className="bg-white p-3 rounded-xl border border-[#bccabf]/30 space-y-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Co-Registration Quick-switch</span>
                        <p className="text-[11px] text-slate-500 leading-tight">Registering yourself or a family member on this confirmed number?</p>
                        
                        <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                          <button
                            type="button"
                            onClick={() => {
                              setFormState({
                                name: "Rajesh Kumar",
                                phone: formData.phone,
                                age: "38",
                                gender: "Male",
                                reason: "Follow-up Fever"
                              });
                              setOtpErrorMsg("");
                            }}
                            className={`p-2 rounded-lg border text-left transition-all ${
                              formData.name === "Rajesh Kumar"
                                ? "border-[#006c46] bg-[#006c46]/5 font-bold text-[#006c46]"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            🧑 Rajesh Kumar (Self)
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFormState({
                                name: "Aarav Kumar (Son)",
                                phone: formData.phone,
                                age: "12",
                                gender: "Male",
                                reason: "Pediatric Cough check"
                              });
                              setOtpErrorMsg("");
                            }}
                            className={`p-2 rounded-lg border text-left transition-all ${
                              formData.name.includes("Aarav")
                                ? "border-[#006c46] bg-[#006c46]/5 font-bold text-[#006c46]"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            👦 Aarav Kumar (Son)
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFormState({
                                name: "Ananya Kumar (Spouse)",
                                phone: formData.phone,
                                age: "34",
                                gender: "Female",
                                reason: "Flu & Sore throat"
                              });
                              setOtpErrorMsg("");
                            }}
                            className={`p-2 rounded-lg border text-left transition-all ${
                              formData.name.includes("Ananya")
                                ? "border-[#006c46] bg-[#006c46]/5 font-bold text-[#006c46]"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            👩 Ananya Kumar (Spouse)
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFormState({
                                name: "",
                                phone: formData.phone,
                                age: "",
                                gender: "Male",
                                reason: ""
                              });
                              setOtpErrorMsg("");
                            }}
                            className={`p-2 rounded-lg border text-left transition-all text-xs ${
                              (!formData.name || (!formData.name.includes("Rajesh") && !formData.name.includes("Aarav") && !formData.name.includes("Ananya")))
                                ? "border-[#006c46] bg-[#006c46]/5 font-bold text-[#006c46]"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            ➕ Other Family Member
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Name Input */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-baseline mb-0.5">
                  <label className="font-semibold text-sm text-[#191c1b]" htmlFor="p-name">Full Name</label>
                  <span className="font-hindi text-xs text-[#5d5f5f]">पूरा नाम</span>
                </div>
                <div className="relative flex items-center bg-white rounded-lg border border-[#bccabf] focus-within:border-[#006c46] focus-within:ring-1 focus-within:ring-[#006c46] overflow-hidden transition-all shadow-xs">
                  <input
                    id="p-name"
                    required
                    type="text"
                    placeholder={lang === "en" ? "Enter patient's name" : "मरीज़ का नाम दर्ज करें"}
                    value={formData.name}
                    onChange={(e) => setFormState(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full h-12 bg-transparent border-none px-3 text-[#191c1b] placeholder:text-[#cbd5e1] outline-none text-sm"
                  />
                  <div className="pr-3 text-[#3d4a41]">
                    <span className="material-symbols-outlined text-[18px] align-middle">person</span>
                  </div>
                </div>
              </div>

              {/* Age and Gender row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-sm text-[#191c1b]" htmlFor="p-age">Age (Yrs)</label>
                  <input
                    id="p-age"
                    type="number"
                    required
                    min={1}
                    max={120}
                    placeholder="e.g. 45"
                    value={formData.age}
                    onChange={(e) => setFormState(prev => ({ ...prev, age: e.target.value }))}
                    className="w-full h-12 bg-white rounded-lg border border-[#bccabf] focus:border-[#006c46] focus:ring-1 focus:ring-[#006c46] px-3 text-[#191c1b] outline-none text-sm shadow-xs"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-sm text-[#191c1b]">Gender</label>
                  <div className="flex h-12 bg-white rounded-lg border border-[#bccabf] divide-x divide-[#bccabf]/40 overflow-hidden shadow-xs">
                    {(["Male", "Female", "Other"] as const).map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setFormState(prev => ({ ...prev, gender: g }))}
                        className={`flex-1 text-xs font-semibold transition-all select-none ${
                          formData.gender === g
                            ? "bg-[#eceeec] text-[#006c46]"
                            : "text-[#3d4a41] hover:bg-[#eceeec]/30"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm text-[#191c1b]" htmlFor="p-reason">
                  Reason for Visit <span className="text-xs text-[#5d5f5f] font-normal">(Optional)</span>
                </label>
                <input
                  id="p-reason"
                  type="text"
                  placeholder="e.g. Fever, Follow-up checkups"
                  value={formData.reason}
                  onChange={(e) => setFormState(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full h-12 bg-white rounded-lg border border-[#bccabf] focus:border-[#006c46] focus:ring-1 focus:ring-[#006c46] px-3 text-[#191c1b] outline-none text-sm shadow-xs"
                />
              </div>

              {/* Unique Smart Payment Gateway Selector Option */}
              <div className="bg-[#f0f4f1] border border-[#bccabf]/40 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-[10px] uppercase font-extrabold text-[#3d4a41]/75 tracking-wider">Choose Registration mode:</span>
                  <span className="text-[9px] text-[#006c46] bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-500/10">Instant Sync</span>
                </div>
                
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentModeSelection("online")}
                    className={`p-3 rounded-xl border text-left flex justify-between items-center transition-all cursor-pointer ${
                      paymentModeSelection === "online"
                        ? "bg-white border-[#24a872] shadow-xs font-bold text-[#006c46]"
                        : "bg-white/60 border-slate-250 hover:bg-white text-slate-700"
                    }`}
                  >
                    <div>
                      <p className="text-xs flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>credit_card</span>
                        <span>Pay Online Now (₹{doctors.find(d => d.id === selectedDocId)?.fee || 500})</span>
                      </p>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-0.5 ml-5">Assign token instantly after online UPI clearance</p>
                    </div>
                    {paymentModeSelection === "online" && (
                      <span className="material-symbols-outlined text-emerald-600 text-[18px]">check_circle</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentModeSelection("desk")}
                    className={`p-3 rounded-xl border text-left flex justify-between items-center transition-all cursor-pointer ${
                      paymentModeSelection === "desk"
                        ? "bg-white border-[#24a872] shadow-xs font-bold text-[#006c46]"
                        : "bg-white/60 border-slate-250 hover:bg-white text-slate-700"
                    }`}
                  >
                    <div>
                      <p className="text-xs flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]">payments</span>
                        <span>Pay in Hand at Front-Desk</span>
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 ml-5">Pay cash/UPI at entry; staff will assign token manually</p>
                    </div>
                    {paymentModeSelection === "desk" && (
                      <span className="material-symbols-outlined text-emerald-600 text-[18px]">check_circle</span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white flex items-center justify-center gap-2 h-14 rounded-xl font-semibold transition-all shadow-sm active:scale-95 mt-6"
            >
              <span>
                {paymentModeSelection === "online" 
                  ? `Confirm & Pay Fee ₹${doctors.find(d => d.id === selectedDocId)?.fee || 500}` 
                  : "Confirm & Register at Clinic"}
              </span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </form>
        )}

        {/* Live Queue Tracking Screen */}
        {activeScreen === "tracking" && trackedPatient && (
          <div className="p-4 md:p-6 max-w-md mx-auto w-full flex-grow flex flex-col gap-6 justify-between">
            <div className="space-y-6">
              
              {/* Token Hero Banner */}
              <div className="text-center py-4 bg-white border border-[#bccabf]/30 rounded-2xl shadow-xs">
                {trackedPatient.status === "unpaid-online" || trackedPatient.tokenNumber === 0 ? (
                  <>
                    <h3 className="text-xs font-semibold text-amber-700 flex items-center justify-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">warning</span>
                      <span>Awaiting Front Desk Verification</span>
                    </h3>
                    <div className="font-extrabold text-2xl text-amber-600 leading-tight my-4 uppercase tracking-wide px-4">
                      Pending Token
                    </div>
                    <p className="text-[11px] text-[#5d5f5f] px-6">Provide your name &amp; phone to the clinic receptionist to complete payment and gain an active spot in the workspace queue.</p>
                  </>
                ) : (
                  <>
                    <h3 className="text-sm font-semibold text-[#5d5f5f]">Your Token Number</h3>
                    <div className="font-extrabold text-7xl text-[#006c46] leading-none my-2">
                      #{trackedPatient.tokenNumber}
                    </div>
                  </>
                )}
                <p className="text-xs text-[#3d4a41] mt-2 font-medium">{trackedPatient.name}</p>
              </div>

              {/* Status Section */}
              <div className="bg-white border border-[#bccabf]/30 rounded-xl p-5 space-y-4 shadow-sm relative overflow-hidden">
                <div className="text-center">
                  {trackedPatient.status === "unpaid-online" || trackedPatient.tokenNumber === 0 ? (
                    <>
                      <h4 className="text-sm font-bold text-slate-800">Tentative Registration Reserved</h4>
                      <p className="text-xs text-[#5d5f5f] mt-1">Live queue tracking features will unlock instantly when your in-hand payment is processed by clinic staff.</p>
                    </>
                  ) : (
                    <>
                      <h4 className="text-lg font-bold text-[#191c1b]">
                        {aheadCount > 0 ? `${aheadCount} patients ahead of you` : "You are next / In Consultation!"}
                      </h4>
                      <div className="inline-flex items-center gap-1.5 bg-[#f2f4f2] text-[#3d4a41] text-xs font-semibold px-3 py-1.5 rounded-full mt-2">
                        <span className="material-symbols-outlined text-[16px] text-[#006c46]">schedule</span>
                        <span>~{aheadCount * 5 + 5} minutes wait</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Progress bar */}
                <div className="space-y-1 pt-2">
                  <div className="flex justify-between text-xs text-[#5d5f5f]">
                    <span>Now Serving: #{nowServingNum}</span>
                    <span className="font-bold text-[#006c46]">
                      You: {trackedPatient.status === "unpaid-online" || trackedPatient.tokenNumber === 0 ? "Pending Desk Clearance" : `#${trackedPatient.tokenNumber}`}
                    </span>
                  </div>
                  <div className="w-full bg-[#f2f4f2] rounded-full h-3 relative overflow-hidden">
                    <div
                      style={{ width: `${trackedPatient.status === "unpaid-online" || trackedPatient.tokenNumber === 0 ? 0 : Math.min(100, Math.max(10, 100 - (aheadCount * 15)))}%` }}
                      className="bg-[#24a872] h-full rounded-full transition-all duration-1000 ease-in-out"
                    ></div>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-full animate-pulse-short"></div>
                  </div>
                </div>
              </div>

              {/* Status indicator bar */}
              <div className="bg-[#d7e6de]/40 text-[#00341f] p-4 rounded-xl flex items-center justify-between border border-[#bccabf]/20">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl align-middle" style={{ fontVariationSettings: "'FILL' 1" }}>door_open</span>
                  <span className="text-sm font-semibold">Chamber Status:</span>
                </div>
                <span className="text-sm font-bold bg-white text-[#006c46] px-3 py-0.5 rounded-md border border-[#24a872]/20">
                  Token #{nowServingNum} is Inside
                </span>
              </div>

              {/* WhatsApp Toggle */}
              <div className="bg-white rounded-xl p-4 flex justify-between items-center border border-[#bccabf]/30 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold shrink-0">
                    <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>forum</span>
                  </div>
                  <div>
                    <h5 className="text-sm font-bold">Get WhatsApp updates?</h5>
                    <p className="text-xs text-[#5d5f5f]">Auto-notify when your turn is close</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whatsAppOptIn}
                    onChange={(e) => setWhatsOptIn(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#bccabf] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#24a872]"></div>
                </label>
              </div>

              {/* Interactive Demo Trigger to Leave or Provide Feedback */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveScreen("feedback")}
                  className="bg-[#f2f4f2] text-[#3d4a41] border border-[#bccabf] py-2.5 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Write Visit Review
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLeaveQueue(trackedPatient.id);
                    setTrackedPatient(null);
                    setActiveScreen("landing");
                  }}
                  className="bg-[#ffdad6] text-[#ba1a1a] hover:bg-rose-100 py-2.5 rounded-lg text-xs font-semibold transition-colors"
                >
                  Leave Queue Room
                </button>
              </div>

            </div>

            <div className="text-center text-xs text-[#5d5f5f] pt-4">
              Estimated wait times dynamically update based on doctor speed.
            </div>
          </div>
        )}

        {/* Feedback Score Screen */}
        {activeScreen === "feedback" && (
          <form
            onSubmit={handleFeedSubmit}
            className="p-4 md:p-6 max-w-md mx-auto w-full flex-grow flex flex-col gap-5 justify-between"
          >
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="font-bold text-2xl text-[#006c46] tracking-tight mb-1">We value your feedback!</h2>
                <p className="text-xs text-[#5d5f5f]">Help us improve patient experiences at City Care Clinic.</p>
              </div>

              {/* Block 1: Doctor Consultation */}
              <div className="p-4 bg-white border border-[#bccabf]/30 rounded-xl space-y-2 text-center shadow-xs">
                <label className="block text-sm font-semibold">How was your consultation checkup?</label>
                <div className="flex justify-center gap-2 text-2xl">
                  {[1, 2, 3, 4, 5].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setDocRating(num)}
                      className="text-amber-400 focus:outline-none transition-transform active:scale-125"
                    >
                      <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: `'FILL' ${docRating >= num ? 1 : 0}` }}>
                        star
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Block 2: Wait Time */}
              <div className="p-4 bg-white border border-[#bccabf]/30 rounded-xl space-y-2 text-center shadow-xs">
                <label className="block text-sm font-semibold">How would you rate wait-room times?</label>
                <div className="flex justify-center gap-2 text-2xl">
                  {[1, 2, 3, 4, 5].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setWaitRating(num)}
                      className="text-amber-400 focus:outline-none transition-transform active:scale-125"
                    >
                      <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: `'FILL' ${waitRating >= num ? 1 : 0}` }}>
                        star
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Likert Scale */}
              <div className="p-4 bg-white border border-[#bccabf]/30 rounded-xl space-y-3 text-center shadow-xs">
                <label className="block text-sm font-semibold">Satisfaction with clean diagnostic facility?</label>
                <div className="flex justify-between items-center px-1">
                  <span className="text-xs text-[#5d5f5f]">Poor</span>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setFacilityRating(num)}
                        className={`w-9 h-9 rounded-full border text-xs font-semibold transition-all flex items-center justify-center ${
                          facilityRating === num
                            ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                            : "border-[#bccabf] text-[#191c1b] hover:bg-[#eceeec]/30"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-[#5d5f5f]">Excellent</span>
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold" htmlFor="p-comments">Any additional remarks?</label>
                <textarea
                  id="p-comments"
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Tell us what we can improve..."
                  className="w-full bg-white rounded-lg border border-[#bccabf] focus:border-[#006c46] focus:ring-1 focus:ring-[#006c46] p-3 text-sm text-[#191c1b] outline-none resize-none shadow-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#006c46] hover:bg-[#0f766e] text-white py-3.5 rounded-xl font-semibold transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5 mt-4"
            >
              <span>Submit Review</span>
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </form>
        )}

        {/* Success complete screen */}
        {activeScreen === "success" && (
          <div className="p-6 max-w-sm mx-auto w-full flex-grow flex flex-col justify-center items-center text-center gap-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </div>
            <div>
              <h1 className="font-bold text-2xl mb-1">Feedback Complete</h1>
              <p className="text-sm text-[#5d5f5f]">Thank you for helping us enrich Pune’s medical facility care!</p>
            </div>
            <button
              onClick={() => {
                setActiveScreen("landing");
              }}
              className="bg-[#006c46] text-white px-8 py-2.5 rounded-full text-sm font-semibold transition-transform active:scale-95 shadow-xs"
            >
              Return to Landing Page
            </button>
          </div>
        )}
      </div>

      {/* Unique Inbuilt Clinic QR Code Overlay Modal */}
      {activeQrModalClinic && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in animate-duration-250">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center border border-slate-200 shadow-2xl relative">
            
            {/* Close Circle Button */}
            <button
              onClick={() => setActiveQrModalClinic(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 hover:bg-slate-100 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] font-bold">close</span>
            </button>

            <div className="flex flex-col items-center">
              {/* MediKue Unified Header logo */}
              <MediKueLogo size="sm" showText={true} className="mb-4" />
              
              <h3 className="font-extrabold text-[#0f4c3a] text-base leading-tight">{activeQrModalClinic.name}</h3>
              <p className="text-[10px] text-[#24a872] uppercase tracking-wider font-extrabold mt-0.5">{activeQrModalClinic.city} Express Node</p>
              
              <div className="w-full h-px bg-slate-100 my-4" />

              {/* Unique Vector QR Code Container */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 shadow-inner relative flex items-center justify-center w-52 h-52 group">
                {/* SVG QR Code */}
                <svg width="160" height="160" viewBox="0 0 29 29" shapeRendering="crispEdges" className="text-emerald-950">
                  {/* Position detection markers (Top-Left) */}
                  <path d="M0,0 h7 v7 h-7 z M1,1 h5 v5 h-5 z M2,2 h3 v3 h-3 z" fill="currentColor" />
                  {/* Position detection markers (Top-Right) */}
                  <path d="M22,0 h7 v7 h-7 z M23,1 h5 v5 h-5 z M24,2 h3 v3 h-3 z" fill="currentColor" />
                  {/* Position detection markers (Bottom-Left) */}
                  <path d="M0,22 h7 v7 h-7 z M1,23 h5 v5 h-5 z M2,24 h3 v3 h-3 z" fill="currentColor" />
                  
                  {/* Core randomized structural grid representation distinct for each clinic */}
                  <path d={`
                    M 8,0 h2 v2 h-1 v1 h-1 z M 12,0 h5 v1 h-2 v2 h-3 z M 18,2 h3 v1 h-3 z
                    M 8,4 h4 v1 h-4 z M 14,4 h5 v1 h-5 z M 10,6 h2 v2 h-2 z M 13,8 h5 v1 h-3 v1 h-2 z
                    M 20,8 h2 v2 h-2 z M 0,8 h3 v1 h-3 z M 4,10 h3 v1 h-3 z M 9,10 h4 v1 h-4 z M 16,10 h5 v1 h-5 z
                    M 11,12 h6 v1 h-6 z M 19,12 h3 v1 h-3 z M 24,12 h3 v1 h-3 z M 8,14 h4 v1 h-4 z M 15,14 h6 v1 h-6 z
                    M 23,14 h4 v1 h-4 z M 10,16 h4 v1 h-4 z M 16,16 h3 v1 h-3 z M 21,16 h4 v1 h-4 z M 12,18 h6 v1 h-6 z
                    M 19,18 h4 v1 h-4 z M 25,18 h3 v1 h-3 z M 8,20 h4 v1 h-4 z M 14,20 h6 v1 h-6 z M 22,20 h4 v1 h-4 z
                    M 10,22 h3 v1 h-3 z M 15,22 h4 v1 h-4 z M 20,22 h3 v1 h-3 z M 8,24 h5 v1 h-5 z M 15,24 h6 v1 h-6 z
                    M 10,26 h4 v1 h-4 z M 16,26 h3 v1 h-3 z M 21,26 h4 v1 h-4 z M 12,28 h6 v1 h-6 z M 19,28 h4 v1 h-4 z
                    ${activeQrModalClinic.id === 'clinic-apollo' ? 'M 9,9 h3 v3 h-3 z' : 'M 14,14 h2 v2 h-2 z'}
                  `} fill="currentColor" />
                  
                  {/* Decorative Medical Heart '+' right in the center of the QR */}
                  <g transform="translate(14.5, 14.5) scale(0.24)">
                    <rect x="-8" y="-18" width="16" height="36" rx="4" fill="#24a872" stroke="white" strokeWidth="3" />
                    <rect x="-18" y="-8" width="36" height="16" rx="4" fill="#24a872" stroke="white" strokeWidth="3" />
                  </g>
                </svg>

                {/* Pulsing Scan Sight overlay */}
                <div className="absolute inset-0 border border-emerald-500/20 rounded-2xl pointer-events-none group-hover:border-emerald-500/50 transition-all duration-300">
                  <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#24a872]"></div>
                  <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#24a872]"></div>
                  <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#24a872]"></div>
                  <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#24a872]"></div>
                </div>
              </div>

              <div className="mt-4 text-[10px] leading-tight text-slate-500 max-w-xs px-2">
                <span className="font-extrabold text-slate-800 block mb-0.5">Clinic Node ID: {activeQrModalClinic.id}</span>
                Each clinic features an inbuilt unique QR poster. Scan with your smartphone camera to claim your express digital token instantly!
              </div>

              {/* Instant Scan Simulation Button */}
              <button
                type="button"
                onClick={() => {
                  const matchedDoc = doctors.find(d => d.clinicId === activeQrModalClinic.id) || doctors[0];
                  setSelectedDocId(matchedDoc.id);
                  setFormState(prev => ({
                    ...prev,
                    reason: `Walk-in Express Scan at ${activeQrModalClinic.name}`
                  }));
                  setActiveScreen("register");
                  setActiveQrModalClinic(null);
                }}
                className="w-full mt-4 bg-[#24a872] hover:bg-[#006c46] text-white font-bold h-11 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">cell_tower</span>
                <span>Simulate Walk-in QR Scan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unique Custom Front-Desk Payment Alert Warning Popup Dialog */}
      {showDeskPaymentPopup && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in shadow-2xl">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center border border-slate-150 shadow-2xl relative">
            <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-4 font-bold">
              <span className="material-symbols-outlined text-[24px]">payments</span>
            </div>
            
            <h3 className="font-extrabold text-slate-900 text-base leading-tight">⚠️ Desk Payment Required</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Since you are registering online and <strong>not paying online</strong>, you must pay in-person at the clinic entrance desk. 
            </p>
            <p className="text-xs text-slate-600 mt-2.5 leading-relaxed bg-amber-50 p-3 rounded-lg border border-amber-200 text-left">
              The front-desk receptionist will collect your registration fee in hand and decide/assign your active queue token number. Your position will remain unassigned until processed.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowDeskPaymentPopup(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold h-11 rounded-xl transition-all cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={confirmDeskPaymentRegistration}
                className="flex-1 bg-[#006c46] hover:bg-[#0f766e] text-white text-xs font-semibold h-11 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
              >
                Acknowledge & Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Online UPI Scan & Pay simulated gateway drawer modal */}
      {showOnlinePaymentGateway && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-2.5 h-2.5 rounded-full bg-[#006c46] animate-ping"></div>
              <span className="text-xs font-extrabold text-[#006c46] uppercase tracking-wider">Medikue Instant Pay Gateway</span>
            </div>

            <h3 className="font-bold text-slate-900 text-base leading-tight font-sans">Secure UPI Clearance</h3>
            <p className="text-xs text-[#5d5f5f] mt-1">Consultation fee for {doctors.find(d => d.id === selectedDocId)?.name || 'Dr. Sharma'}</p>

            <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 my-4 flex flex-col items-center justify-center relative min-h-[220px]">
              {isPayingGateLoading ? (
                <div className="space-y-3 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-10 h-10 border-4 border-[#24a872] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-bold text-slate-700 animate-pulse">Contacting Banking Server Gateway...</p>
                  <p className="text-[10px] text-slate-400">Verifying secure token slot connection</p>
                </div>
              ) : (
                <div className="space-y-4 flex flex-col items-center w-full">
                  <div className="text-2xl font-black text-slate-800 tracking-tight">₹{doctors.find(d => d.id === selectedDocId)?.fee || 500}.00</div>
                  
                  {/* Mock QR Code for fast manual payment */}
                  <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm flex items-center justify-center">
                    <svg width="120" height="120" viewBox="0 0 29 29" shapeRendering="crispEdges" className="text-slate-900">
                      <path d="M0,0 h7 v7 h-7 z M1,1 h5 v5 h-5 z M2,2 h3 v3 h-3 z" fill="currentColor" />
                      <path d="M22,0 h7 v7 h-7 z M23,1 h5 v5 h-5 z M24,2 h3 v3 h-3 z" fill="currentColor" />
                      <path d="M0,22 h7 v7 h-7 z M1,23 h5 v5 h-5 z M2,24 h3 v3 h-3 z" fill="currentColor" />
                      <path d="M 8,0 h2 v2 h-1 v1 h-1 z M 12,0 h5 v1 h-2 v2 h-3 z M 10,6 h2 v2 h-2 z M 18,2 h3 v1 h-3 z M 8,4 h4 v1 h-4 z M 14,4 h5 v1 h-5 z" fill="currentColor" />
                    </svg>
                  </div>

                  <p className="text-[10px] text-[#5d5f5f] leading-snug max-w-[200px] text-center">Scan with Google Pay, PhonePe, Bhim, paytm or cash apps to credit instantly.</p>
                  
                  <button
                    type="button"
                    onClick={confirmOnlinePaymentSync}
                    className="w-full bg-[#006c46] hover:bg-[#005234] text-white font-bold h-11 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">check_circle</span>
                    <span>Confirm Mock ₹{doctors.find(d => d.id === selectedDocId)?.fee || 500} UPI Paid</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowOnlinePaymentGateway(false)}
              className="text-[#ba1a1a] hover:underline text-xs font-semibold cursor-pointer"
            >
              Cancel Payment &amp; Change option
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
