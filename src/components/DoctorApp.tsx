/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Doctor, Patient, Medication, StaffMember, StaffActivity, Feedback } from "../types";
import { COMPLETED_HISTORY_SAMPLE, DR_PROFILE_ICON } from "../data";

// Scribe-AI: Recognizable medications dictionary mapping common shorthand abbreviations to clean, professional products
const RECOGNIZABLE_DRUGS: { [key: string]: { name: string; category: string } } = {
  para: { name: "Tab. Paracetamol 650mg", category: "Antipyretic / Fever" },
  paracetamol: { name: "Tab. Paracetamol 500mg", category: "Generic Antipyretic" },
  pcm: { name: "Tab. Paracetamol 650mg", category: "Antipyretic / Painkiller" },
  amox: { name: "Cap. Amoxicillin 500mg", category: "Antibiotic" },
  amoxicillin: { name: "Cap. Amoxicillin 500mg", category: "Antibiotic" },
  augmentin: { name: "Tab. Augmentin 625 DUO", category: "Penicillin Antibiotic" },
  pantocid: { name: "Tab. Pantocid 40mg", category: "Proton-pump Inhibitor" },
  panto: { name: "Tab. Pantoprazole 40mg", category: "Antacid / Gastro" },
  pan: { name: "Tab. Pantocid 40mg", category: "Antacid / Gastro" },
  cetirizine: { name: "Tab. Cetirizine 10mg", category: "Antihistamine / Allergy" },
  ceti: { name: "Tab. Cetirizine 10mg", category: "Antihistamine / Allergy" },
  limcee: { name: "Tab. Limcee 500mg Chewable", category: "Vitamin C Supplement" },
  vitc: { name: "Tab. Vitamin C Supplement", category: "Immunity Supplement" },
  ambroxol: { name: "Syp. Ambroxol Cough 5ml", category: "Mucolytic Cough Suppressant" },
  cough: { name: "Syp. Codistar Cough Syrup", category: "Cough Suppressant" },
  crocin: { name: "Tab. Crocin Pain Relief", category: "Analgesic / Pain" },
  combiflam: { name: "Tab. Combiflam Dual Action", category: "NSAID / Pain Relief" },
  ibuprofen: { name: "Tab. Ibuprofen 400mg", category: "Nonsteroidal Anti-inflammatory" },
  metformin: { name: "Tab. Metformin 500mg SR", category: "Biguanide Antidiabetic" },
  glycomet: { name: "Tab. Glycomet 500mg", category: "Antidiabetic" },
  atorvas: { name: "Tab. Atorvastatin 10mg", category: "HMG-CoA Reductase Inhibitor" },
  lipitor: { name: "Tab. Lipitor 10mg", category: "Llipid-lowering agent" }
};

// Extractor that translates shorthand text lines in real-time
function parseSingleShorthandLine(line: string): Medication | null {
  const cleanLine = line.trim();
  if (!cleanLine) return null;

  // 1. Identify Drug Name
  let foundDrug = "Unknown Generic Medication";
  let foundCategory = "Clinical Advice";
  let matchedKey = "";
  
  const words = cleanLine.toLowerCase().split(/[\s,]+/);
  for (const word of words) {
    const cleanWord = word.replace(/[^a-z0-9]/g, "");
    if (RECOGNIZABLE_DRUGS[cleanWord]) {
      foundDrug = RECOGNIZABLE_DRUGS[cleanWord].name;
      foundCategory = RECOGNIZABLE_DRUGS[cleanWord].category;
      matchedKey = cleanWord;
      break;
    }
  }

  if (!matchedKey) {
    for (const key of Object.keys(RECOGNIZABLE_DRUGS)) {
      if (cleanLine.toLowerCase().includes(key)) {
        foundDrug = RECOGNIZABLE_DRUGS[key].name;
        foundCategory = RECOGNIZABLE_DRUGS[key].category;
        matchedKey = key;
        break;
      }
    }
  }

  if (!matchedKey && words.length > 0) {
    const candidateWords = words.filter(w => {
      const cw = w.toLowerCase();
      return !cw.includes("-") && 
             !cw.match(/^\d+[dwd]$/) && 
             !cw.match(/^\d+$/) && 
             !["bd", "tds", "od", "hs", "pc", "ac", "days", "weeks", "months"].includes(cw);
    });
    if (candidateWords.length > 0) {
      foundDrug = candidateWords.slice(0, 2).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    }
  }

  // 2. Identify Dosage
  let foundDosage = "1-0-1"; // default
  const dosageMatch = cleanLine.match(/\b([0-2]-[0-2]-[0-2](-[0-2])?)\b/);
  if (dosageMatch) {
    foundDosage = dosageMatch[1];
  } else {
    const lLine = cleanLine.toLowerCase();
    if (lLine.includes("bd") || lLine.includes("bid")) {
      foundDosage = "1-0-1 (BD)";
    } else if (lLine.includes("tds") || lLine.includes("tid") || lLine.includes("thrice")) {
      foundDosage = "1-1-1 (TDS)";
    } else if (lLine.includes("od") || lLine.includes("qd") || lLine.includes("once")) {
      foundDosage = "1-0-0 (OD)";
    } else if (lLine.includes("hs") || lLine.includes("bedtime") || lLine.includes("night") || lLine.includes("before bed")) {
      foundDosage = "0-0-1 (HS)";
    }
  }

  // 3. Identify Duration (e.g., 3 days, 5 days, 5d, 7d)
  let foundDuration = "5 Days"; 
  const dShortMatch = cleanLine.match(/\b(\d+)\s*d\b/i);
  const dLongMatch = cleanLine.match(/\b(\d+)\s*day(s)?\b/i);
  const wMatch = cleanLine.match(/\b(\d+)\s*week(s)?\b/i);
  
  if (dShortMatch) {
    foundDuration = `${dShortMatch[1]} Days`;
  } else if (dLongMatch) {
    foundDuration = `${dLongMatch[1]} Days`;
  } else if (wMatch) {
    foundDuration = `${wMatch[1]} Weeks`;
  }

  // 4. Identify Instructions (ac, pc, after food, before food)
  let foundInstruction = "After Food"; 
  const lLine = cleanLine.toLowerCase();
  if (lLine.includes("ac") || lLine.includes("before food") || lLine.includes("empty stomach") || lLine.includes("empty")) {
    foundInstruction = "Before Food (AC)";
  } else if (lLine.includes("pc") || lLine.includes("after food")) {
    foundInstruction = "After Food (PC)";
  } else if (lLine.includes("with milk") || lLine.includes("milk")) {
    foundInstruction = "With Milk/Water";
  } else if (lLine.includes("hs") || lLine.includes("night") || lLine.includes("bedtime") || lLine.includes("before bed")) {
    foundInstruction = "Before Bedtime";
  }

  return {
    id: "med-extracted-" + Math.floor(Math.random() * 100000),
    name: foundDrug,
    dosage: foundDosage,
    duration: foundDuration,
    instruction: foundInstruction,
    category: foundCategory
  };
}

// Scribe-AI Vocal: NLP voice transcription interpreter for spoken physician directions
function parseNaturalLanguageVoiceSpeech(transcript: string): Medication | null {
  const clean = transcript.toLowerCase().trim();
  if (!clean) return null;

  // 1. Identify Drug Product
  let foundDrug = "Unknown Medication";
  let foundCategory = "Clinical Medicine";
  let matchedKey = "";

  // Look for any keys of RECOGNIZABLE_DRUGS as matching substrings
  for (const key of Object.keys(RECOGNIZABLE_DRUGS)) {
    if (clean.includes(key)) {
      foundDrug = RECOGNIZABLE_DRUGS[key].name;
      foundCategory = RECOGNIZABLE_DRUGS[key].category;
      matchedKey = key;
      break;
    }
  }

  // Look for other indicators if nothing found
  if (!matchedKey) {
    const pcmMatch = clean.match(/paracetamol\s*(\d+)?/);
    if (pcmMatch) {
      const mg = pcmMatch[1] ? pcmMatch[1] + "mg" : "500mg";
      foundDrug = `Tab. Paracetamol ${mg}`;
      foundCategory = "Generic Antipyretic";
    } else {
      const words = clean.split(/\s+/);
      const candidates = words.filter(w => w.length > 3 && !["recommend", "basis", "health", "recommend", "prescribe", "twice", "thrice", "daily", "before", "after", "morning", "night", "days", "weeks", "with", "took", "take", "some", "your", "only", "well"].includes(w));
      if (candidates.length > 0) {
        foundDrug = candidates.slice(0, 2).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
  }

  // If explicit mg value is spoken, update the drug name
  const mgMatch = clean.match(/(\d+)\s*(mg|milligram)/i);
  if (mgMatch) {
    const mgVal = mgMatch[1];
    if (foundDrug.toLowerCase().includes("paracetamol")) {
      foundDrug = `Tab. Paracetamol ${mgVal}mg`;
    } else if (!foundDrug.toLowerCase().includes(mgVal)) {
      foundDrug = foundDrug + ` ${mgVal}mg`;
    }
  }

  // 2. Identify Duration (e.g. 3 days, 5 days, 10 days, a week)
  let foundDuration = "5 Days";
  const daysMatch = clean.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*day/);
  if (daysMatch) {
    const numWord = daysMatch[1];
    const mapping: { [key: string]: string } = {
      one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10"
    };
    const num = mapping[numWord] || numWord;
    foundDuration = `${num} Days`;
  } else {
    const numMatch = clean.match(/for\s*(\d+)/);
    if (numMatch) {
      foundDuration = `${numMatch[1]} Days`;
    }
  }

  // 3. Identify Frequency
  let foundDosage = "1-0-1 (BD)";
  if (clean.includes("twice") || clean.includes("bid") || clean.includes("bd") || clean.includes("morning and night") || clean.includes("morning and evening") || clean.includes("two times")) {
    foundDosage = "1-0-1 (BD)";
  } else if (clean.includes("thrice") || clean.includes("three times") || clean.includes("tid") || clean.includes("tds")) {
    foundDosage = "1-1-1 (TDS)";
  } else if (clean.includes("once") || clean.includes("daily") || clean.includes("od") || clean.includes("qd") || clean.includes("morning only") || clean.includes("every day")) {
    foundDosage = "1-0-0 (OD)";
  } else if (clean.includes("night") || clean.includes("bedtime") || clean.includes("hs") || clean.includes("before bed") || clean.includes("evening")) {
    foundDosage = "0-0-1 (HS)";
  }

  // 4. Identify Instructions
  let foundInstruction = "After Food";
  if (clean.includes("before food") || clean.includes("empty stomach") || clean.includes("ac") || clean.includes("before breakfast")) {
    foundInstruction = "Before Food (AC)";
  } else if (clean.includes("after food") || clean.includes("pc") || clean.includes("with food")) {
    foundInstruction = "After Food (PC)";
  } else if (clean.includes("at bedtime") || clean.includes("bedtime") || clean.includes("before bed")) {
    foundInstruction = "Before Bedtime";
  }

  return {
    id: "med-vocal-" + Math.floor(Math.random() * 100000),
    name: foundDrug,
    dosage: foundDosage,
    duration: foundDuration,
    instruction: foundInstruction,
    category: foundCategory
  };
}

interface DoctorAppProps {
  doctors: Doctor[];
  patients: Patient[];
  onUpdatePatientStatus: (patientId: string, status: Patient["status"]) => void;
  onModifyPatientMedications: (patientId: string, medications: Medication[]) => void;
  onAnnounceDelay: (minutes: number, customMessage?: string) => void;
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
  
  // Navigation Screens: 'consultation' | 'dashboard' | 'staff' | 'revenue' | 'reports'
  const [activeScreen, setActiveScreen] = useState<"consultation" | "dashboard" | "staff" | "revenue" | "reports">("consultation");
  const [dashboardSubTab, setDashboardSubTab] = useState<"overview" | "insights" | "patients" | "operations" | "growth">("overview");
  const [staffSubTab, setStaffSubTab] = useState<"actions" | "credentials">("actions");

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

  const isChamberEmpty = !patients.some(p => p.status === "in-chamber");
  const [isPagingStaff, setIsPagingStaff] = useState(false);
  const [pagingTargetPatient, setPagingTargetPatient] = useState<Patient | null>(null);

  const handleCallNextPatient = (specificPatient?: Patient) => {
    // Find next waiting patient
    const nextPat = specificPatient || patients.find(p => p.status === "waiting");
    if (!nextPat) {
      // If no waiting, mock a new walk-in patient arrival!
      setIsPagingStaff(true);
      setTimeout(() => {
        setIsPagingStaff(false);
        const mockNames = ["Ritu Sharma", "Vikram Malhotra", "Sneha Rao", "Aman Verma"];
        const mockReasons = ["Viral Throat Infection", "Migraine Treatment", "Acute Joint Pain", "Routine Checkup"];
        const randomName = mockNames[Math.floor(Math.random() * mockNames.length)];
        const randomReason = mockReasons[Math.floor(Math.random() * mockReasons.length)];
        
        const newRequest: StaffActivity = {
          id: "act-entry-" + Date.now(),
          timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          operatorName: "Sunil Gupta (Lobby Staff)",
          action: "Walk-in Patient Entry Request",
          details: `Admit Walk-in Patient: ${randomName} (Token #17) into the Doctor's Chamber. Patient has signed up at reception desk.`,
          approved: false,
        };
        setStaffActivities(prev => [...prev, newRequest]);
      }, 1500);
      return;
    }

    setIsPagingStaff(true);
    setPagingTargetPatient(nextPat);

    setTimeout(() => {
      setIsPagingStaff(false);
      setPagingTargetPatient(null);

      const newRequest: StaffActivity = {
        id: "act-entry-" + Date.now(),
        timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        operatorName: "Sunil Gupta (Lobby Staff)",
        action: "Walk-in Patient Entry Request",
        details: `Requesting acceptance to admit ${nextPat.name} (Token #${nextPat.tokenNumber}) into the Doctor's Chamber`,
        approved: false,
        patientId: nextPat.id,
      };
      setStaffActivities(prev => [...prev, newRequest]);
    }, 1500);
  };

  // Local drawing/writing state for Digital Prescription Pad Canvas
  const [isDrawingMode, setIsDrawingStyle] = useState<"pen" | "eraser">("pen");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [typedNotes, setTypedNotes] = useState("");
  const [activeDiagnosis, setActiveDiagnosis] = useState<string>("Viral Fever");

  // SHORTHAND & ADVANCED OCR DYNAMIC ENGINE STATES
  const [shorthandInput, setShorthandInput] = useState("");
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrSuccessToast, setOcrSuccessToast] = useState<string | null>(null);

  const [docDelayMinutes, setDocDelayMinutes] = useState<number>(30);
  const [docDelayReason, setDocDelayReason] = useState<string>("critical emergency case triage and ward rounds");
  const [showDocDelayModal, setShowDocDelayModal] = useState<boolean>(false);

  // VOICE SCRIBE ENGINE STATES & NLP PROCESSORS
  const [voiceIsRecording, setVoiceIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceScribeStatus, setVoiceScribeStatus] = useState<"idle" | "listening" | "processing" | "success">("idle");
  const [activeScribeTab, setActiveScribeTab] = useState<"shorthand" | "voice">("shorthand");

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

  // Handler to parse typed shorthand text and push to the live prescription list
  const handleShorthandParseAndAdd = () => {
    if (!shorthandInput.trim()) return;
    const parsed = parseSingleShorthandLine(shorthandInput);
    if (parsed) {
      setMedsList(prev => [...prev, parsed]);
      setShorthandInput("");
      setOcrSuccessToast(`AI Parsed: "${parsed.name}" [${parsed.dosage}, ${parsed.duration}] added!`);
      setTimeout(() => setOcrSuccessToast(null), 3500);
    }
  };

  // VOICE TRANSCRIBER & DYNAMIC SPEECH DICTATION METHODS
  const processVoiceTranscript = (transcript: string) => {
    setVoiceScribeStatus("processing");
    setTimeout(() => {
      const parsed = parseNaturalLanguageVoiceSpeech(transcript);
      if (parsed) {
        setMedsList(prev => {
          // Check if same ID or product name exists to prevent duplicates
          const exists = prev.some(item => item.name.toLowerCase() === parsed.name.toLowerCase());
          if (exists) return prev;
          return [...prev, parsed];
        });
        setVoiceScribeStatus("success");
        setOcrSuccessToast(`Voice Scribe Extracted: "${parsed.name}"!`);
        setTimeout(() => {
          setOcrSuccessToast(null);
          setVoiceScribeStatus("idle");
        }, 4000);
      } else {
        setVoiceScribeStatus("idle");
      }
    }, 1200);
  };

  // Simulates an oral command scenario requested by the user
  const handleSimulateVoiceInput = (phrase: string) => {
    setVoiceTranscript(phrase);
    setVoiceIsRecording(true);
    setVoiceScribeStatus("listening");
    
    setTimeout(() => {
      setVoiceIsRecording(false);
      processVoiceTranscript(phrase);
    }, 1500);
  };

  // Web Speech API Microphone Dictation Trigger
  const handleToggleVoiceRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // Direct high-fidelity simulated backup
      handleSimulateVoiceInput("On the basis of your health, I recommend paracetamol for 3 days 500 mg.");
      return;
    }

    if (voiceIsRecording) {
      setVoiceIsRecording(false);
      setVoiceScribeStatus("idle");
      return;
    }

    try {
      const recObj = new SpeechRecognition();
      recObj.continuous = false;
      recObj.interimResults = false;
      recObj.lang = "en-US";

      recObj.onstart = () => {
        setVoiceIsRecording(true);
        setVoiceScribeStatus("listening");
        setVoiceTranscript("Recording started... Speak clearly into your mic.");
      };

      recObj.onerror = (e: any) => {
        console.warn("Speech recognition error hook: ", e);
        setVoiceTranscript("Microphone restricted. Auto-handling simulated clinical dictation...");
        setTimeout(() => {
          handleSimulateVoiceInput("On the basis of your health, I recommend paracetamol for 3 days 500 mg.");
        }, 1200);
      };

      recObj.onend = () => {
        setVoiceIsRecording(false);
      };

      recObj.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setVoiceTranscript(transcript);
        processVoiceTranscript(transcript);
      };

      recObj.start();
    } catch (_err) {
      handleSimulateVoiceInput("On the basis of your health, I recommend paracetamol for 3 days 500 mg.");
    }
  };

  // Simulated handwriting drawer that paints medical cursive paths on the canvas
  const simulateHandwritingPreset = (type: "cough" | "acid" | "throat") => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear board first
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Style parameters
    ctx.beginPath();
    ctx.strokeStyle = "#004d30"; // Rich medical dark emerald ink
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Trace realistic wavy vectors mimicking fast cursive prescription scribbles
    if (type === "cough") {
      // Wavy line for Ambroxol Cough TDS 5d
      ctx.moveTo(80, 160);
      ctx.bezierCurveTo(120, 130, 150, 190, 190, 160);
      ctx.bezierCurveTo(220, 140, 240, 180, 270, 155);
      ctx.bezierCurveTo(290, 140, 310, 175, 340, 160);
      // Small loops for dosage
      ctx.moveTo(370, 155);
      ctx.lineTo(380, 145); ctx.lineTo(390, 165); ctx.lineTo(400, 150);
      // Underline flourish
      ctx.moveTo(80, 185);
      ctx.quadraticCurveTo(220, 180, 420, 190);

      // Wavy line for Cetirizine 10mg HS 5d
      ctx.moveTo(80, 250);
      ctx.bezierCurveTo(110, 230, 130, 270, 160, 245);
      ctx.bezierCurveTo(190, 225, 215, 265, 245, 240);
      ctx.bezierCurveTo(275, 220, 295, 260, 325, 235);
      // Loop
      ctx.moveTo(350, 240);
      ctx.lineTo(365, 225); ctx.lineTo(375, 250);
    } else if (type === "acid") {
      // Pantocid 40 AC 10d
      ctx.moveTo(90, 150);
      ctx.bezierCurveTo(140, 120, 170, 180, 210, 145);
      ctx.bezierCurveTo(240, 120, 270, 175, 310, 145);
      ctx.bezierCurveTo(340, 120, 360, 170, 395, 145);
      ctx.moveTo(415, 140);
      ctx.lineTo(430, 130); ctx.lineTo(440, 155);
      // Underline
      ctx.moveTo(90, 175);
      ctx.lineTo(440, 175);

      // Limcee 500 Chewable OD 15d
      ctx.moveTo(90, 240);
      ctx.bezierCurveTo(130, 215, 155, 265, 195, 235);
      ctx.bezierCurveTo(225, 210, 250, 260, 285, 235);
      ctx.bezierCurveTo(315, 215, 335, 255, 365, 235);
    } else {
      // Throat / Infection: Augmentin 625 Duo + PCM 650 BD 5d
      ctx.moveTo(100, 140);
      ctx.bezierCurveTo(150, 110, 190, 170, 230, 135);
      ctx.bezierCurveTo(270, 110, 310, 170, 350, 135);
      ctx.bezierCurveTo(390, 110, 420, 170, 460, 135);
      ctx.bezierCurveTo(490, 110, 520, 165, 550, 135);

      // Paracetamol 650mg
      ctx.moveTo(100, 230);
      ctx.bezierCurveTo(140, 210, 170, 260, 210, 225);
      ctx.bezierCurveTo(245, 200, 275, 255, 315, 225);
      ctx.bezierCurveTo(345, 200, 375, 250, 405, 225);
    }
    ctx.stroke();

    // Trigger glowing AI Scribe OCR scanning operation
    setOcrScanning(true);
    setTimeout(() => {
      setOcrScanning(false);
      
      let parsedMeds: Medication[] = [];
      if (type === "cough") {
        parsedMeds = [
          {
            id: "ocr-" + Date.now() + "-1",
            name: "Syp. Ambroxol Cough 5ml",
            dosage: "1-1-1 (TDS)",
            duration: "5 Days",
            instruction: "After Food (PC)",
            category: "Mucolytic"
          },
          {
            id: "ocr-" + Date.now() + "-2",
            name: "Tab. Cetirizine 10mg",
            dosage: "0-0-1 (HS)",
            duration: "5 Days",
            instruction: "Before Bedtime",
            category: "Antihistamine / Allergy"
          }
        ];
        setActiveDiagnosis("Acute Bronchial Cough & Respiratory Allergy");
        setOcrSuccessToast("Medikue Real-time Live OCR extracted Ambroxol & Cetirizine with 98.4% Accuracy.");
      } else if (type === "acid") {
        parsedMeds = [
          {
            id: "ocr-" + Date.now() + "-1",
            name: "Tab. Pantocid 40mg",
            dosage: "1-0-0 (OD)",
            duration: "10 Days",
            instruction: "Before Food (AC)",
            category: "Proton-pump Inhibitor"
          },
          {
            id: "ocr-" + Date.now() + "-2",
            name: "Tab. Limcee 500mg Chewable",
            dosage: "1-0-0 (OD)",
            duration: "15 Days",
            instruction: "After Food",
            category: "Vitamin C Supplement"
          }
        ];
        setActiveDiagnosis("GERD & Chronic Hyperacidity");
        setOcrSuccessToast("Medikue Real-time Live OCR extracted Pantocid & Vitamin C with 97.2% Accuracy.");
      } else {
        parsedMeds = [
          {
            id: "ocr-" + Date.now() + "-1",
            name: "Tab. Augmentin 625 DUO",
            dosage: "1-0-1 (BD)",
            duration: "5 Days",
            instruction: "After Food",
            category: "Penicillin Antibiotic"
          },
          {
            id: "ocr-" + Date.now() + "-2",
            name: "Tab. Paracetamol 650mg",
            dosage: "1-1-1 (TDS)",
            duration: "3 Days",
            instruction: "After Food (PC)",
            category: "Antipyretic / Analgesic"
          }
        ];
        setActiveDiagnosis("Acute Strep Throat & Viral Fever secondary");
        setOcrSuccessToast("Medikue Real-time Live OCR extracted Augmentin & Paracetamol with 99.1% Accuracy.");
      }

      setMedsList(parsedMeds);
      setTimeout(() => setOcrSuccessToast(null), 4500);
    }, 1300);
  };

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
              <span className="text-emerald-700 text-[9px] bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-500/15 font-extrabold select-none flex items-center gap-0.5" title="Medikue Verified Node">
                <span>Verified</span>
                <span>✓</span>
              </span>
            </div>
            <p className="text-[10px] text-[#5d5f5f] font-semibold tracking-wide uppercase">Dr. Arpit Sharma's Suite</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeScreen !== "dashboard" && (
            <button
              id="header-exit-to-panel"
              onClick={() => {
                setActiveScreen("dashboard");
                setDashboardSubTab("overview");
              }}
              className="bg-[#f2f4f2] text-xs font-semibold text-[#006c46] hover:bg-slate-100 border border-[#bccabf]/40 px-3.5 py-1.5 rounded-lg mr-2 leading-none cursor-pointer"
            >
              Exit to Panel
            </button>
          )}
          {/* Custom doctor delay broadcast trigger */}
          <button
            id="header-broadcast-delay"
            onClick={() => setShowDocDelayModal(true)}
            className="bg-[#ffdad6] hover:bg-rose-100 border border-rose-200 text-[#ba1a1a] text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-[#ba1a1a]">campaign</span>
            <span>Broadcast Delay ({docDelayMinutes}m)</span>
          </button>
        </div>
      </header>

      {/* Synchronized Practice Control Navigation Tabs */}
      <div className="bg-[#f0f4f1] border-b border-[#d8e0da] px-4 md:px-6 shrink-0">
        <div className="flex gap-2 overflow-x-auto py-2.5 no-scrollbar scroll-smooth">
          <button
            id="tab-consultation"
            onClick={() => setActiveScreen("consultation")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeScreen === "consultation"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">meeting_room</span>
            <span>1. Consultation Cabin</span>
          </button>

          <button
            id="tab-dashboard"
            onClick={() => {
              setActiveScreen("dashboard");
              setDashboardSubTab("overview");
            }}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeScreen === "dashboard"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">dashboard</span>
            <span>2. Dashboard</span>
          </button>

          <button
            id="tab-staff"
            onClick={() => setActiveScreen("staff")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeScreen === "staff"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">badge</span>
            <span>3. Staff Actions</span>
            {staffActivities.filter(a => !a.approved).length > 0 && (
              <span className="ml-1 bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full leading-none">
                {staffActivities.filter(a => !a.approved).length}
              </span>
            )}
          </button>

          <button
            id="tab-revenue"
            onClick={() => setActiveScreen("revenue")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeScreen === "revenue"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">payments</span>
            <span>4. Revenue Ledger</span>
          </button>

          <button
            id="tab-reports"
            onClick={() => setActiveScreen("reports")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeScreen === "reports"
                ? "bg-[#006c46] text-white border-[#006c46] shadow-xs"
                : "bg-white text-[#414943] border-[#bccabf]/40 hover:bg-[#ebf0ec]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">description</span>
            <span>5. Reports</span>
          </button>
        </div>
      </div>

      {/* Secondary Sub-navigation for Dashboard (Insights, Patients, Operations, Growth) */}
      {activeScreen === "dashboard" && (
        <div className="bg-[#fcfdfc] border-b border-[#bccabf]/30 px-4 md:px-6 py-2 shrink-0 flex gap-2 overflow-x-auto no-scrollbar select-none">
          <button
            id="subtab-overview"
            onClick={() => setDashboardSubTab("overview")}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
              dashboardSubTab === "overview"
                ? "bg-[#e8f5e9] text-[#006c46] border-[#006c46]/30 font-extrabold shadow-3xs"
                : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">query_stats</span>
            <span>Today's Snapshot</span>
          </button>

          <button
            id="subtab-insights"
            onClick={() => setDashboardSubTab("insights")}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
              dashboardSubTab === "insights"
                ? "bg-[#e8f5e9] text-[#006c46] border-[#006c46]/30 font-extrabold shadow-3xs"
                : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">psychology</span>
            <span>Practice Insights</span>
          </button>

          <button
            id="subtab-patients"
            onClick={() => setDashboardSubTab("patients")}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
              dashboardSubTab === "patients"
                ? "bg-[#e8f5e9] text-[#006c46] border-[#006c46]/30 font-extrabold shadow-3xs"
                : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">groups</span>
            <span>Patient Cohort</span>
          </button>

          <button
            id="subtab-operations"
            onClick={() => setDashboardSubTab("operations")}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
              dashboardSubTab === "operations"
                ? "bg-[#e8f5e9] text-[#006c46] border-[#006c46]/30 font-extrabold shadow-3xs"
                : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">engineering</span>
            <span>Wait-Time Operations</span>
          </button>

          <button
            id="subtab-growth"
            onClick={() => setDashboardSubTab("growth")}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
              dashboardSubTab === "growth"
                ? "bg-[#e8f5e9] text-[#006c46] border-[#006c46]/30 font-extrabold shadow-3xs"
                : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">trending_up</span>
            <span>Growth Metrics</span>
          </button>
        </div>
      )}

      {/* Main Container screen routing switcher */}
      <div className="flex-grow overflow-hidden flex flex-col">
        
        {/* OVERVIEW SCREEN (5-Second Clinic Command Center) */}
        {activeScreen === "dashboard" && dashboardSubTab === "overview" && (
          <div className="p-4 md:p-6 flex-grow overflow-y-auto space-y-8 pb-24 md:pb-6 select-none bg-[#fcfdfc]">
            {/* Header branding & subtitle */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#bccabf]/30 pb-4">
              <div>
                <h2 className="font-extrabold text-2xl text-[#191c1b] tracking-tight">Practice Dashboard</h2>
                <span className="text-xs text-[#5d5f5f] block mt-1">Universal Clinic Presence Program • Active Node: Bangalore South</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveScreen("consultation")}
                  className="bg-[#006c46] text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1.5 hover:bg-[#005234] transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">meeting_room</span>
                  <span>Enter Consultation Cabin</span>
                </button>
              </div>
            </div>

            {/* Section 1: Today's Snapshot */}
            <section className="space-y-4">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#006c46] text-[18px]">calendar_today</span>
                <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">Today's Snapshot</h3>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Patients Seen Today */}
                <div className="bg-white border border-[#bccabf]/40 rounded-xl p-4 shadow-xs relative overflow-hidden">
                  <span className="text-xs text-slate-500 font-semibold block">Patients Seen Today</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-3xl font-extrabold text-slate-800 font-mono">
                      {patients.filter(p => p.status === "completed").length}
                    </strong>
                    <span className="text-emerald-700 text-xs font-bold flex items-center">
                      ↑ 15% <span className="text-[10px] text-slate-400 font-normal ml-0.5">vs yesterday</span>
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 text-[#006c46]/10">
                    <span className="material-symbols-outlined text-3xl">group</span>
                  </div>
                </div>

                {/* 2. Revenue Today */}
                <div className="bg-white border border-[#bccabf]/40 rounded-xl p-4 shadow-xs relative overflow-hidden">
                  <span className="text-xs text-slate-500 font-semibold block">Revenue Today</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-3xl font-extrabold text-slate-800 font-mono">
                      ₹{((patients.filter(p => p.status === "completed").length) * 500).toLocaleString()}
                    </strong>
                    <span className="text-emerald-700 text-xs font-bold flex items-center">
                      ↑ 12% <span className="text-[10px] text-slate-400 font-normal ml-0.5">vs yesterday</span>
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 text-[#006c46]/10">
                    <span className="material-symbols-outlined text-3xl">payments</span>
                  </div>
                </div>

                {/* 3. Appointment Utilization % */}
                <div className="bg-white border border-[#bccabf]/40 rounded-xl p-4 shadow-xs relative overflow-hidden">
                  <span className="text-xs text-slate-500 font-semibold block">Appointment Utilization</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-3xl font-extrabold text-slate-800 font-mono">92%</strong>
                    <span className="text-emerald-700 text-xs font-bold flex items-center">
                      ↑ 4% <span className="text-[10px] text-slate-400 font-normal ml-0.5">vs yesterday</span>
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 text-[#006c46]/10">
                    <span className="material-symbols-outlined text-3xl">event_available</span>
                  </div>
                </div>

                {/* 4. Patient Satisfaction Score */}
                <div className="bg-white border border-[#bccabf]/40 rounded-xl p-4 shadow-xs relative overflow-hidden">
                  <span className="text-xs text-slate-500 font-semibold block">Patient Satisfaction Score</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-3xl font-extrabold text-slate-800 font-mono">4.9<span className="text-xs text-slate-400">/5</span></strong>
                    <span className="text-emerald-700 text-xs font-bold flex items-center">
                      ↑ 2% <span className="text-[10px] text-slate-400 font-normal ml-0.5">vs yesterday</span>
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 text-[#006c46]/10">
                    <span className="material-symbols-outlined text-3xl">star</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Needs Attention (Highest Priority) */}
            <section className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5 text-rose-700">
                  <span className="material-symbols-outlined text-[18px] animate-pulse font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                  <h3 className="font-extrabold text-sm uppercase tracking-wider">Needs Attention (Highest Priority)</h3>
                </div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">4 Alerts Active</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Alert 1 */}
                <div className="bg-white border-l-4 border-amber-500 border-y border-r border-[#bccabf]/40 rounded-r-xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <strong className="text-slate-800 text-sm block font-bold">8 Follow-up Patients due this week</strong>
                    <p className="text-xs text-slate-500 leading-normal">
                      <span className="font-semibold text-slate-700">Impact:</span> Gaps in multi-course recovery plans could cause secondary symptom relapses.
                    </p>
                  </div>
                  <div className="flex gap-2 items-center text-[11px] mt-1">
                    <span className="font-bold text-slate-400">Suggested Action:</span>
                    <button
                      onClick={() => alert("WhatsApp SMS Follow-Up Notifications scheduled successfully for the 8 patient cohorts.")}
                      className="ml-auto bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold px-3 py-1 rounded border border-amber-200 transition-all cursor-pointer"
                    >
                      Trigger Reminder SMS
                    </button>
                  </div>
                </div>

                {/* Alert 2 */}
                <div className="bg-white border-l-4 border-rose-500 border-y border-r border-[#bccabf]/40 rounded-r-xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <strong className="text-slate-800 text-sm block font-bold">3 Pending patient collections at desk</strong>
                    <p className="text-xs text-slate-500 leading-normal">
                      <span className="font-semibold text-slate-700">Impact:</span> Outstanding ₹1,500 un-reconciled billing cashflow at cash counter.
                    </p>
                  </div>
                  <div className="flex gap-2 items-center text-[11px] mt-1">
                    <span className="font-bold text-slate-400">Suggested Action:</span>
                    <button
                      onClick={() => setActiveScreen("revenue")}
                      className="ml-auto bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-1 rounded border border-rose-100 transition-all cursor-pointer"
                    >
                      Authorize Collection Request
                    </button>
                  </div>
                </div>

                {/* Alert 3 */}
                <div className="bg-white border-l-4 border-blue-500 border-y border-r border-[#bccabf]/40 rounded-r-xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <strong className="text-slate-800 text-sm block font-bold">Lobby Wait duration elevated marginally</strong>
                    <p className="text-xs text-slate-500 leading-normal">
                      <span className="font-semibold text-slate-700">Impact:</span> Average wait SLAs peaked at 18 minutes. Crowding in primary reception hall.
                    </p>
                  </div>
                  <div className="flex gap-2 items-center text-[11px] mt-1">
                    <span className="font-bold text-slate-400">Suggested Action:</span>
                    <button
                      onClick={() => setShowDocDelayModal(true)}
                      className="ml-auto bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded border border-blue-200 transition-all cursor-pointer"
                    >
                      Broadcast Custom delay
                    </button>
                  </div>
                </div>

                {/* Alert 4 */}
                <div className="bg-white border-l-4 border-[#006c46] border-y border-r border-[#bccabf]/40 rounded-r-xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <strong className="text-slate-800 text-sm block font-bold">High-risk pediatric patient in live queue</strong>
                    <p className="text-xs text-slate-500 leading-normal">
                      <span className="font-semibold text-slate-700">Impact:</span> Patient PT-8821 requires priority escalation based on initial nurse triage notes.
                    </p>
                  </div>
                  <div className="flex gap-2 items-center text-[11px] mt-1">
                    <span className="font-bold text-slate-400">Suggested Action:</span>
                    <button
                      onClick={() => {
                        onUpdatePatientStatus("pat-2", "in-chamber");
                        setActiveScreen("consultation");
                      }}
                      className="ml-auto bg-emerald-50 hover:bg-emerald-100 text-[#006c46] font-bold px-3 py-1 rounded border border-emerald-200 transition-all cursor-pointer"
                    >
                      Escort to Consultation Pad
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Grid for Insights and Practice health */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Section 3: AI Practice Insights */}
              <section className="bg-white border border-[#bccabf]/45 rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <span className="material-symbols-outlined text-[#006c46] text-[20px]">psychology</span>
                  <h3 className="font-bold text-sm text-[#191c1b]">AI Practice Insights</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex gap-2.5 items-start text-xs leading-relaxed text-slate-600 bg-emerald-50/40 p-3 rounded-lg border border-emerald-500/10">
                    <span className="text-base shrink-0">💡</span>
                    <p>You registered <span className="font-bold text-slate-800">+12% new patient sign-ups</span> compared to last week, primarily concentrated around viral symptoms and general check-up cohorts.</p>
                  </div>
                  <div className="flex gap-2.5 items-start text-xs leading-relaxed text-slate-600 bg-purple-50/40 p-3 rounded-lg border border-purple-500/10">
                    <span className="text-base shrink-0">⏰</span>
                    <p>Evening slots (5:00 PM to 7:30 PM) reached <span className="font-bold text-slate-800">98% booking utilization</span>. Consider instructing assistants to offer quick triage check-ins during this peak queue block.</p>
                  </div>
                  <div className="flex gap-2.5 items-start text-xs leading-relaxed text-slate-600 bg-amber-50/40 p-3 rounded-lg border border-amber-500/10">
                    <span className="text-base shrink-0">📈</span>
                    <p>Medication adherence compliance index increased <span className="font-bold text-slate-800">+5.4% month-over-month</span> following execution of digitized prescription print outputs via reception node.</p>
                  </div>
                </div>
              </section>

              {/* Section 4: Quick Growth Indicator */}
              <section className="bg-white border border-[#bccabf]/45 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[#006c46] text-[20px]">query_stats</span>
                      <h3 className="font-bold text-sm text-[#191c1b]">Practice Growth Indicator</h3>
                    </div>
                    <span className="text-[10px] uppercase font-bold text-[#00341f] bg-[#e6efea] px-2 py-0.5 rounded">High Growth Node</span>
                  </div>

                  <div className="flex items-center gap-4 py-4">
                    <div className="h-16 w-16 rounded-full bg-[#e8f5e9] border border-[#006c46]/20 flex flex-col items-center justify-center shrink-0">
                      <span className="text-2xl font-black text-[#006c46] font-mono">87</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest -mt-1">Index</span>
                    </div>
                    <div>
                      <strong className="text-lg text-slate-800 font-bold block">Practice Health Score: 87/100</strong>
                      <p className="text-xs text-slate-500 leading-normal mt-1">Weighted metric evaluated objectively across patient registration increases, daily retention rates, lobby wait efficiencies, and patient feedback ratings.</p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#f2f4f2]/60 rounded-xl p-3 border border-[#bccabf]/20 text-[11px] text-slate-500">
                  <span className="font-bold text-slate-600 block mb-0.5">Performance Trend Insight</span>
                  "Steady user acquisition growth combined with sub-12 minute wait duration metrics secures your node at #4 rank in local sector."
                </div>
              </section>

            </div>

          </div>
        )}

        {/* INSIGHTS TABS */}
        {activeScreen === "dashboard" && dashboardSubTab === "insights" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <h3 className="font-extrabold text-xl text-[#006c46] border-b border-[#bccabf]/30 pb-3 flex items-center gap-2 select-none">
              <span className="material-symbols-outlined">psychology</span>
              Clinical Insights Dashboard
            </h3>

            {/* Disease trends */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl space-y-3">
                <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block">Seasonal Disease Distribution</strong>
                <div className="space-y-2.5 text-xs text-slate-600 font-medium">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Viral Influenza (Flu / Cough)</span> <span className="font-mono">42% Case Share</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-teal-600 h-full rounded-full" style={{ width: "42%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Acute Gastroenteritis / Acidity</span> <span className="font-mono">24% Case Share</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-600 h-full rounded-full" style={{ width: "24%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Pediatric Bronchial Allergic Swellings</span> <span className="font-mono">18% Case Share</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full rounded-full" style={{ width: "18%" }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Medication and Follow-up trend */}
              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block mb-3">AI Diagnostic Scribe Recommendations</strong>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    "Incoming cold waves are expected to increase pediatric respiratory symptoms by 15% next fortnight in South Bangalore pin codes. Pre-emptive notification with viral hydration guidance to registered parents is highly recommended."
                  </p>
                </div>
                <div className="bg-[#f0fcf5] border border-emerald-500/10 p-3 rounded-lg text-emerald-800 text-xs font-semibold mt-4">
                  🎯 Patient compliance tracking rating: 94.2% medication list execution accuracy.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PATIENTS TAB */}
        {activeScreen === "dashboard" && dashboardSubTab === "patients" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <h3 className="font-extrabold text-xl text-[#006c46] border-b border-[#bccabf]/30 pb-3 flex items-center gap-2 select-none">
              <span className="material-symbols-outlined">groups</span>
              Patient Cohort &amp; Demographic Command
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl space-y-4">
                <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block">New vs Returning Patient Split</strong>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>New Consults this week</span>
                    <span className="text-[#006c46]">64% (218 Patients)</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Returning chronic patient loop</span>
                    <span className="text-indigo-600">36% (122 Patients)</span>
                  </div>
                  <div className="h-4 w-full rounded-full bg-indigo-100 flex overflow-hidden">
                    <div className="bg-[#006c46] h-full" style={{ width: "64%" }}></div>
                    <div className="bg-indigo-600 h-full" style={{ width: "36%" }}></div>
                  </div>
                </div>
              </div>

              {/* Age cohort brackets */}
              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl space-y-3">
                <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block">Age Demographics</strong>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[#f0fdfa] p-2.5 rounded-lg border border-teal-100">
                    <span className="text-xl font-bold font-mono text-teal-800 block">28%</span>
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">0-18 Yrs</span>
                  </div>
                  <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-100">
                    <span className="text-xl font-bold font-mono text-amber-800 block">52%</span>
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">19-50 Yrs</span>
                  </div>
                  <div className="bg-[#fef2f2] p-2.5 rounded-lg border border-rose-100">
                    <span className="text-xl font-bold font-mono text-rose-800 block">20%</span>
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">51+ Yrs</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REVENUE TAB */}
        {activeScreen === "revenue" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <h3 className="font-extrabold text-xl text-[#006c46] border-b border-[#bccabf]/30 pb-3 flex items-center gap-2 select-none">
              <span className="material-symbols-outlined">payments</span>
              Consolidated Practice Billing Ledger
            </h3>

            {/* Simulated Practice Stat Cards without SaaS fee */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-[#bccabf]/40 rounded-2xl p-5 shadow-xs relative overflow-hidden">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Clinic Collections</span>
                <strong className="text-3xl text-slate-800 font-mono block mt-1">₹{(revenue + 8000).toLocaleString()}</strong>
                <span className="text-[11px] text-slate-500 block mt-1">₹8,000 Cash Sync + ₹{revenue.toLocaleString()} UPI Instant settlements</span>
                <div className="absolute top-2 right-2 text-emerald-400 opacity-15">
                  <span className="material-symbols-outlined text-4xl">account_balance_wallet</span>
                </div>
              </div>

              <div className="bg-white border border-[#bccabf]/40 rounded-2xl p-5 shadow-xs relative overflow-hidden">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Today's Completed Cases</span>
                <strong className="text-3xl text-slate-800 font-mono block mt-1">
                  {patients.filter(p => p.status === "completed").length} Patients
                </strong>
                <span className="text-[11px] text-[#006c46] font-semibold block mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#006c46] inline-block animate-pulse" />
                  Average consultation wait time: ~12 Mins
                </span>
                <div className="absolute top-2 right-2 text-[#006c46]/10">
                  <span className="material-symbols-outlined text-4xl">check_circle</span>
                </div>
              </div>
            </div>

            {/* Outstanding Patients Ledger list */}
            <div className="bg-white border border-[#bccabf]/40 rounded-2xl p-5 space-y-4 shadow-xs">
              <h4 className="font-bold text-sm text-[#191c1b] pb-2 border-b border-slate-100 flex items-center justify-between">
                <span className="flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[#006c46] text-[18px]">receipt_long</span>
                   outstanding checkout collections (Today's check-ins)
                </span>
                <button
                  onClick={() => alert("Batch notification alerts sent to front-desk tablets.")}
                  className="text-[11px] font-bold text-[#006c46] hover:underline"
                >
                  Ping Front Desk
                </button>
              </h4>

              <div className="space-y-2 font-mono text-xs">
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                  <span>TOKEN #104 - Rahul Deshmukh <span className="text-slate-400 uppercase text-[10px] ml-1 font-sans font-bold">(In Cabin)</span></span>
                  <strong className="text-amber-700">₹500 Pending Checkout</strong>
                </div>
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                  <span>TOKEN #105 - Anita Patil <span className="text-slate-400 uppercase text-[10px] ml-1 font-sans font-bold">(Checked-in Triage)</span></span>
                  <strong className="text-amber-700">₹500 Pending Checkout</strong>
                </div>
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                  <span>TOKEN #109 - Amit Mehra <span className="text-slate-400 uppercase text-[10px] ml-1 font-sans font-bold">(Completed Checkup)</span></span>
                  <strong className="text-red-600">₹500 Pending Collection</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* OPERATIONS TAB */}
        {activeScreen === "dashboard" && dashboardSubTab === "operations" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <h3 className="font-extrabold text-xl text-[#006c46] border-b border-[#bccabf]/30 pb-3 flex items-center gap-2 select-none">
              <span className="material-symbols-outlined">engineering</span>
              Clinical Operational Wait-Time SLAs
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
              <div className="bg-white border border-[#bccabf]/40 p-4 rounded-xl shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Avg Lobby Waiting Duration</span>
                <strong className="text-2xl text-slate-800 font-mono block">11.5 mins</strong>
                <span className="text-[10px] text-emerald-700 font-bold bg-[#e8f5e9] px-1.5 py-0.5 rounded mt-2 inline-block">SLA Compliant (&lt;15m)</span>
              </div>

              <div className="bg-white border border-[#bccabf]/40 p-4 rounded-xl shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold block mb-1">Consultation Dwell Session</span>
                <strong className="text-2xl text-slate-800 font-mono block">7.4 mins</strong>
                <span className="text-[10px] text-[#006c46] font-bold bg-slate-50 px-1.5 py-0.5 rounded mt-2 inline-block">Highly efficient pacing</span>
              </div>

              <div className="bg-white border border-[#bccabf]/40 p-4 rounded-xl shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold block mb-1">Check-in Registry speed</span>
                <strong className="text-2xl text-slate-800 font-mono block">52 seconds</strong>
                <span className="text-[10px] text-[#006c46] font-semibold bg-slate-50 px-1.5 py-0.5 rounded mt-2 inline-block">Reception desk pace</span>
              </div>

              <div className="bg-white border border-[#bccabf]/40 p-4 rounded-xl shadow-xs">
                <span className="text-[10px] text-slate-400 font-bold block mb-1">Nurse Triage Vitals speed</span>
                <strong className="text-2xl text-slate-800 font-mono block">1.1 minutes</strong>
                <span className="text-[10px] text-[#006c46] font-semibold bg-slate-50 px-1.5 py-0.5 rounded mt-2 inline-block">Helper staff pace</span>
              </div>
            </div>

            {/* Peak hours tracking visualization */}
            <div className="bg-white border border-[#bccabf]/40 px-5 py-4 rounded-2xl space-y-4 shadow-xs">
              <h4 className="font-bold text-sm text-[#191c1b] pb-2 border-b border-slate-100 flex items-center gap-1.5 select-none">
                <span className="material-symbols-outlined text-[#006c46] text-[18px]">clinical_notes</span>
                Lobby Wait Peak Hours Track &amp; Rush Forecasts
              </h4>
              <div className="flex items-end justify-between h-24 px-4 pt-4 gap-3 text-[10px] font-mono text-slate-400 select-none">
                <div className="flex-grow flex flex-col items-center gap-1">
                  <div className="w-full bg-[#bccabf]/50 rounded-t min-h-[10px] h-[30%]"></div>
                  <span>9AM - 11AM</span>
                </div>
                <div className="flex-grow flex flex-col items-center gap-1">
                  <div className="w-full bg-[#006c46] rounded-t min-h-[10px] h-[90%]"></div>
                  <span className="text-[#006c46] font-bold">11AM - 1PM</span>
                </div>
                <div className="flex-grow flex flex-col items-center gap-1">
                  <div className="w-full bg-[#bccabf]/50 rounded-t min-h-[10px] h-[45%]"></div>
                  <span>1PM - 4PM</span>
                </div>
                <div className="flex-grow flex flex-col items-center gap-1">
                  <div className="w-full bg-[#006c46]/80 rounded-t min-h-[10px] h-[85%]"></div>
                  <span>4PM - 7:30PM</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GROWTH TAB */}
        {activeScreen === "dashboard" && dashboardSubTab === "growth" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6">
            <h3 className="font-extrabold text-xl text-[#006c46] border-b border-[#bccabf]/30 pb-3 flex items-center gap-2 select-none">
              <span className="material-symbols-outlined">trending_up</span>
              Practice Growth &amp; Municipal Benchmarking
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl space-y-3">
                <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block">Acquisition Channels distribution</strong>
                <div className="space-y-2 text-xs font-semibold">
                  <div className="flex justify-between">
                    <span>Signs, Signboards &amp; Walk-ins (45%)</span>
                    <span>1,029 Patients</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Google Maps, Searches &amp; QR stickers (35%)</span>
                    <span>816 Patients</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pharmacy partner referrals (20%)</span>
                    <span>458 Patients</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#bccabf]/40 p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <strong className="font-bold text-xs text-slate-400 uppercase tracking-wider block mb-2">Municipal Ranking Position</strong>
                  <p className="text-xs text-slate-600 leading-normal font-semibold">
                    "Registered node sits proudly ranked #4 general clinical practice in Bangalore South S1. Low dwell latency and high feedback scores place your center in the premium bracket."
                  </p>
                </div>
                <div className="text-[11px] font-bold text-[#006c46] bg-emerald-50 px-2 py-1.5 rounded mt-2">
                  📈 Registered active family households: 1,420 (+8.2% registered last 30d).
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {activeScreen === "reports" && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto w-full flex-grow overflow-y-auto space-y-6 pb-24 md:pb-6 animate-fadeIn">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#bccabf]/30 pb-4 select-none">
              <div>
                <h3 className="font-extrabold text-xl text-[#006c46] flex items-center gap-2">
                  <span className="material-symbols-outlined">description</span>
                  Exportable Reports &amp; Historic Record Log
                </h3>
                <p className="text-xs text-slate-500 mt-1">Acquire EMR spreadsheets, daily billing CSV summary logs, and review detailed patient history timelines in single consolidated report view.</p>
              </div>
            </div>

            {/* Simulated Report Download Engine */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => alert("Acquiring EMR Patient Consultation Record Summary for today... Saved as daily_consultations_sharma.csv")}
                className="bg-white border border-[#bccabf]/40 hover:border-[#006c46] rounded-xl p-4 text-center cursor-pointer flex flex-col items-center gap-1 shadow-xs transition-all active:scale-95 text-slate-700"
              >
                <span className="material-symbols-outlined text-[#006c46] text-3xl">download_for_offline</span>
                <strong className="text-xs font-bold mt-1">Daily Patient CSV Summary</strong>
                <span className="text-[9px] text-slate-400">Consultation records &amp; EMR tags</span>
              </button>

              <button
                onClick={() => alert("Exporting EMR Diagnosis Record PDF... Prepared EMR_Consolidated_Sharma.pdf")}
                className="bg-white border border-[#bccabf]/40 hover:border-[#006c46] rounded-xl p-4 text-center cursor-pointer flex flex-col items-center gap-1 shadow-xs transition-all active:scale-95 text-slate-700"
              >
                <span className="material-symbols-outlined text-[#006c46] text-3xl">picture_as_pdf</span>
                <strong className="text-xs font-bold mt-1">Clinical Prescription PDF</strong>
                <span className="text-[9px] text-slate-400">Consolidated diagnostic print sheets</span>
              </button>

              <button
                onClick={() => alert("Generating Practice Financial Audit Spreadsheet... Saved Bangalore_South_S1_Ledger.xlsx")}
                className="bg-white border border-[#bccabf]/40 hover:border-[#006c46] rounded-xl p-4 text-center cursor-pointer flex flex-col items-center gap-1 shadow-xs transition-all active:scale-95 text-slate-700"
              >
                <span className="material-symbols-outlined text-[#006c46] text-3xl">table_chart</span>
                <strong className="text-xs font-bold mt-1">Financial Billing Spreadsheet</strong>
                <span className="text-[9px] text-slate-400">UPI, Cash &amp; Triage receipt ledgers</span>
              </button>
            </div>

            {/* Visit Timeline chronologically (reclaimed from history screen) */}
            <div className="space-y-4 pt-4">
              <div className="flex items-center gap-1.5 pb-2 border-b border-[#bccabf]/30 select-none">
                <span className="material-symbols-outlined text-[#006c46]" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
                <h4 className="font-bold text-sm tracking-tight text-[#191c1b]">Clinical Records Archive Timeline</h4>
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
                        Most Recent Action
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

        {/* PRESCRIPTION CONSULTATION SCREEN - VACANT CABIN STATE */}
        {activeScreen === "consultation" && isChamberEmpty && (
          <div className="flex-grow flex flex-col p-6 items-center justify-center bg-[#f7faf8] overflow-y-auto select-none space-y-6 w-full h-full min-h-0">
            <div className="max-w-2xl w-full bg-white border border-[#bccabf]/30 rounded-3xl shadow-lg p-8 text-center space-y-6 relative overflow-hidden">
              
              {/* Decorative background circle */}
              <div className="absolute -top-12 -right-12 w-40 h-40 bg-emerald-50 rounded-full blur-2xl opacity-70 pointer-events-none" />
              <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-slate-100 rounded-full blur-2xl opacity-70 pointer-events-none" />

              {/* Main Pulsing Status */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 bg-[#e6efea] text-[#006c46] text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-wider animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-[#006c46] inline-block" />
                  <span>Chamber Status: Vacant &amp; Ready</span>
                </div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">Physician's Private Cabin</h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  There is currently no patient inside your consultation cabin. Review the lobby counter queue and notify staff to page the next waiting patient.
                </p>
              </div>

              {/* Queue status numbers */}
              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto py-3">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl text-center">
                  <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider">Patients in Waiting Line</span>
                  <strong className="text-2xl font-black text-[#006c46] block mt-1">{patients.filter(p => p.status === "waiting").length} Patients</strong>
                </div>
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl text-center">
                  <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider">Completed Consultations</span>
                  <strong className="text-2xl font-black text-slate-700 block mt-1">{patients.filter(p => p.status === "completed").length} Done</strong>
                </div>
              </div>

              {/* Call Next Patient Trigger Button */}
              <div className="pt-2">
                {isPagingStaff ? (
                  <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl flex flex-col items-center justify-center space-y-3 max-w-md mx-auto">
                    <div className="w-8 h-8 rounded-full border-4 border-[#006c46] border-t-transparent animate-spin" />
                    <div className="text-center">
                      <p className="text-xs font-extrabold text-[#006c46]">Paging Sunil Gupta (Lobby Desk)</p>
                      <p className="text-[10px] text-emerald-800 mt-1">
                        {pagingTargetPatient 
                          ? `Staff is calling Token #${pagingTargetPatient.tokenNumber} (${pagingTargetPatient.name}) from waiting area...`
                          : "Staff is dispatching lobby assistant and preparing next walk-in entry request..."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    id="btn-doctor-call-next"
                    onClick={() => handleCallNextPatient()}
                    className="inline-flex items-center gap-2 bg-[#006c46] hover:bg-[#005234] text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer active:scale-95 animate-bounce"
                  >
                    <span className="material-symbols-outlined text-lg leading-none" style={{ fontVariationSettings: "'FILL' 1" }}>campaign</span>
                    <span>Call Next Waiting Patient</span>
                  </button>
                )}
              </div>

              {/* Queue Priority Line Visualizer */}
              {patients.filter(p => p.status === "waiting").length > 0 && (
                <div className="border-t border-[#bccabf]/20 pt-6 space-y-3 text-left">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Next Patients in Waiting line</span>
                    <span className="text-[10px] text-slate-400 font-bold">Lobby Live Queue Board</span>
                  </div>

                  <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {patients.filter(p => p.status === "waiting").slice(0, 3).map((p) => (
                      <div key={p.id} className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex items-center justify-between gap-4 hover:border-[#bccabf]/30 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-bold bg-[#bccabf]/20 text-slate-700 px-2.5 py-1 rounded-lg">
                            #{p.tokenNumber}
                          </span>
                          <div>
                            <strong className="text-slate-800 text-xs font-bold">{p.name}</strong>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Age: {p.age} • Gender: {p.gender} • Reason: <span className="italic">"{p.reason || "General Checkup"}"</span>
                            </p>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => handleCallNextPatient(p)}
                          disabled={isPagingStaff}
                          className="bg-emerald-50 hover:bg-[#006c46] hover:text-white text-[#006c46] text-[10px] font-black px-3.5 py-1.5 rounded-lg border border-emerald-100 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                        >
                          <span className="material-symbols-outlined text-[13px]">play_arrow</span>
                          <span>Call Focus</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* PRESCRIPTION CONSULTATION SCREEN WITH DRAWING CANVAS */}
        {activeScreen === "consultation" && !isChamberEmpty && activePatientVal && (
          <div className="flex-grow flex flex-col lg:flex-row overflow-hidden relative">
            
            {/* Custom Embedded CSS for Laser Scanning Animations */}
            <style>{`
              @keyframes scan-laser {
                0% { top: 0%; }
                50% { top: 100%; }
                100% { top: 0%; }
              }
              .animate-scan-laser {
                animation: scan-laser 2.2s ease-in-out infinite;
              }
            `}</style>

            {/* Toast feedback message */}
            {ocrSuccessToast && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-[#006c46] text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg border border-[#24a872]/40 flex items-center gap-2 animate-bounce">
                <span className="material-symbols-outlined text-[16px]">celebrate</span>
                <span>{ocrSuccessToast}</span>
              </div>
            )}

            {/* Left Column: Drawing Canvas & Rapid Shorthand Input (65% width) */}
            <div className="flex-1 bg-white border-b lg:border-b-0 lg:border-r border-[#bccabf]/30 flex flex-col overflow-y-auto relative min-h-0">
              
              {/* Presets and Controls header */}
              <div className="p-3 bg-slate-50 border-b border-[#bccabf]/20 shrink-0 flex flex-wrap gap-2 items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#006c46] text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>draw</span>
                  <span className="text-xs font-bold text-[#191c1b] uppercase tracking-wide">Doctor's Fast Whiteboard</span>
                </div>

                {/* Simulated Quick Scribe Presets */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-extrabold text-[#5d5f5f] tracking-wider select-none">Whiteboard Presets:</span>
                  <div className="flex gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => simulateHandwritingPreset("cough")}
                      className="px-2 py-1 text-[10px] font-bold bg-[#f0fdfa] text-[#006c46] border border-[#24a872]/20 hover:bg-[#24a872]/10 rounded-md transition-all cursor-pointer"
                      title="Load messy handwritten cough script"
                    >
                      🗣️ Cough &amp; Cold Script
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateHandwritingPreset("acid")}
                      className="px-2 py-1 text-[10px] font-bold bg-[#fbcfe8] text-[#9d174d] border border-pink-200 hover:bg-pink-105 rounded-md transition-all cursor-pointer"
                      title="Load messy handwritten gastric script"
                    >
                      🔥 Acidity &amp; Gas Script
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateHandwritingPreset("throat")}
                      className="px-2 py-1 text-[10px] font-bold bg-[#fef3c7] text-[#92400e] border border-amber-200 hover:bg-amber-105 rounded-md transition-all cursor-pointer"
                      title="Load messy handwritten strep throat script"
                    >
                      🤒 Throat Infection
                    </button>
                  </div>
                </div>

                {/* Eraser and Clear Tools */}
                <div className="flex bg-[#eceeec] border border-[#bccabf]/60 rounded-full p-0.5 gap-0.5 items-center">
                  <button
                    type="button"
                    onClick={() => setIsDrawingStyle("pen")}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                      isDrawingMode === "pen"
                        ? "bg-[#006c46] text-white shadow-xs"
                        : "text-[#3d4a41] hover:bg-slate-200"
                    }`}
                    title="Clinical Pencil Tool"
                  >
                    <span className="material-symbols-outlined text-[14px]">edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDrawingStyle("eraser")}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                      isDrawingMode === "eraser"
                        ? "bg-[#ba1a1a] text-white shadow-xs"
                        : "text-[#3d4a41] hover:bg-slate-200"
                    }`}
                    title="Pad Eraser Tool"
                  >
                    <span className="material-symbols-outlined text-[14px]">ink_eraser</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearDrawingCanvas}
                    className="w-7 h-7 rounded-full text-[#3d4a41] hover:bg-slate-200 flex items-center justify-center transition-all"
                    title="Wipe canvas whiteboard clean"
                  >
                    <span className="material-symbols-outlined text-[14px]">delete</span>
                  </button>
                </div>
              </div>

              {/* Whiteboard Drawing Canvas Area */}
              <div className="relative border-b border-[#bccabf]/20 bg-[#fafdfb] notepad-lines flex items-center justify-center h-[320px] shrink-0 select-none overflow-hidden">
                
                {/* Glowing OCR Scanning Animation overlay */}
                {ocrScanning && (
                  <div className="absolute inset-0 bg-[#004d30]/10 z-40 flex flex-col items-center justify-center backdrop-blur-[1px] transition-all duration-300">
                    {/* Horizontal moving red laser line */}
                    <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-md shadow-red-500/80 animate-scan-laser"></div>
                    <div className="bg-white/95 border border-[#24a872]/40 rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 animate-pulse text-center">
                      <span className="flex h-3 w-3 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#006c46]">Medikue Smart OCR OCR Engine Running...</p>
                        <p className="text-[10px] text-slate-500 font-semibold leading-none mt-1">Interpreting fast/messy physician handwriting...</p>
                      </div>
                    </div>
                  </div>
                )}

                <canvas
                  ref={canvasRef}
                  width={755}
                  height={320}
                  onMouseDown={startDraw}
                  onMouseMove={draw}
                  onMouseUp={stopDraw}
                  onMouseLeave={stopDraw}
                  onTouchStart={startDraw}
                  onTouchMove={draw}
                  onTouchEnd={stopDraw}
                  className="absolute inset-0 w-full h-full block z-10 touch-none cursor-crosshair"
                />

                {/* Cursive helper watermark background */}
                <div className="absolute inset-0 p-6 opacity-25 select-none pointer-events-none z-0">
                  <div className="border-l-2 border-red-200 h-full absolute left-12 top-0"></div>
                  <div className="ml-16 mt-6 space-y-1">
                    <p className="font-hindi text-xl text-[#006c46] font-bold">डॉ. अर्पित शर्मा - डिजिटल प्रिस्क्रिप्शन पैड</p>
                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Fast Scribe Canvas (Scribble with mouse or click a Preset above)</p>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE SCRIBE SWITCHER: SHORTHAND / DYNAMIC VOICE */}
              <div className="border-t border-[#bccabf]/35 flex flex-col flex-grow bg-[#fafdfb]">
                
                {/* Elegant Segmented Tab Controls */}
                <div className="flex border-b border-[#bccabf]/30 bg-slate-100 shrink-0 select-none p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveScribeTab("shorthand")}
                    className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 rounded-lg transition-all cursor-pointer ${
                      activeScribeTab === "shorthand"
                        ? "bg-[#006c46] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-800 hover:bg-slate-200"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">keyboard</span>
                    <span>Shorthand Keyboard Scribe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveScribeTab("voice")}
                    className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 rounded-lg transition-all cursor-pointer ${
                      activeScribeTab === "voice"
                        ? "bg-[#006c46] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-800 hover:bg-slate-200"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px] text-rose-500 animate-pulse">mic</span>
                    <span className="flex items-center gap-1">
                      Ambient Voice Scribe
                      <span className="bg-[#ba1a1a] text-white text-[7.5px] px-1 py-0.5 rounded-sm font-bold uppercase tracking-wider animate-bounce select-none">New AI</span>
                    </span>
                  </button>
                </div>

                {/* TAB CONTENT PANELS */}
                <div className="p-4 flex-grow space-y-4">
                  
                  {activeScribeTab === "shorthand" ? (
                    <div className="space-y-4">
                      {/* SHORTHAND PANEL */}
                      <div className="flex justify-between items-center bg-emerald-700/5 p-2 rounded-lg border border-emerald-700/10">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[#006c46] text-sm font-semibold">offline_bolt</span>
                          <span className="text-[11px] font-bold text-[#006c46] uppercase tracking-wider">Scribe Shorthand Live Parser</span>
                        </div>
                        <span className="text-[9px] text-slate-500 font-semibold italic">Translates fast clinical notes on the fly</span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-mono font-bold select-none">Rx &gt;</span>
                            <input
                              type="text"
                              value={shorthandInput}
                              onChange={(e) => setShorthandInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  handleShorthandParseAndAdd();
                                }
                              }}
                              placeholder="Type abbreviation fast, e.g.: pcm 650 1-0-1 3d pc"
                              className="w-full bg-white border border-[#bccabf] focus:border-[#006c46] focus:ring-1 focus:ring-[#006c46]/20 rounded-xl h-11 pl-12 pr-4 text-xs font-medium outline-none transition-all shadow-xs"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleShorthandParseAndAdd}
                            title="Instantly parse and insert medicine"
                            className="bg-[#006c46] hover:bg-[#0f766e] text-white w-12 h-11 rounded-xl flex items-center justify-center shadow-xs transition-colors active:scale-95 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[20px] font-extrabold">keyboard_arrow_right</span>
                          </button>
                        </div>

                        {/* Interactive Suggestions */}
                        <div className="space-y-1">
                          <span className="text-[9px] text-[#5d5f5f] font-extrabold uppercase tracking-wide">Doctor Shorthand Quick Tags (Click to test):</span>
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => setShorthandInput("pcm 650 bd 5d after food")}
                              className="text-[10px] bg-white border border-[#bccabf]/40 hover:border-[#006c46] text-slate-700 px-2.5 py-1 rounded-lg transition-all font-mono cursor-pointer"
                            >
                              pcm 650 bd 5d after food
                            </button>
                            <button
                              type="button"
                              onClick={() => setShorthandInput("amox 500 tds 7d pc")}
                              className="text-[10px] bg-white border border-[#bccabf]/40 hover:border-[#006c46] text-slate-700 px-2.5 py-1 rounded-lg transition-all font-mono cursor-pointer"
                            >
                              amox 500 tds 7d pc
                            </button>
                            <button
                              type="button"
                              onClick={() => setShorthandInput("panto 40 od 10d ac empty stomach")}
                              className="text-[10px] bg-white border border-[#bccabf]/40 hover:border-[#006c46] text-slate-700 px-2.5 py-1 rounded-lg transition-all font-mono cursor-pointer"
                            >
                              panto 40 od 10d ac
                            </button>
                            <button
                              type="button"
                              onClick={() => setShorthandInput("cough syrup 1-1-1 3 days")}
                              className="text-[10px] bg-white border border-[#bccabf]/40 hover:border-[#006c46] text-slate-700 px-2.5 py-1 rounded-lg transition-all font-mono cursor-pointer"
                            >
                              cough syrup 1-1-1 3d
                            </button>
                          </div>
                        </div>
                      </div>

                      {shorthandInput.trim() && (
                        <div className="bg-white border border-emerald-400/50 rounded-xl p-3 shadow-xs space-y-2 animate-pulse">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wide flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 block"></span>
                              AI Scribe Live Interpreter
                            </span>
                            <span className="text-[9px] text-[#24a872] font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-500/10">Confident (98%)</span>
                          </div>

                          {(() => {
                            const lp = parseSingleShorthandLine(shorthandInput);
                            if (!lp) return null;
                            return (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs leading-normal">
                                <div className="bg-[#f0fdfa] p-2 rounded-lg border border-teal-100">
                                  <span className="block text-[8px] font-extrabold uppercase tracking-wider text-slate-400">Derived Product</span>
                                  <span className="font-bold text-[#006c46]">{lp.name}</span>
                                </div>
                                <div className="bg-[#fef3c7] p-2 rounded-lg border border-amber-100">
                                  <span className="block text-[8px] font-extrabold uppercase tracking-wider text-slate-400">Frequency (Dosage)</span>
                                  <span className="font-bold text-amber-800 font-mono">{lp.dosage}</span>
                                </div>
                                <div className="bg-[#fce7f3] p-2 rounded-lg border border-pink-100">
                                  <span className="block text-[8px] font-extrabold uppercase tracking-wider text-slate-400">Duration (Days)</span>
                                  <span className="font-bold text-pink-800">{lp.duration}</span>
                                </div>
                                <div className="bg-slate-100 p-2 rounded-lg border border-slate-200">
                                  <span className="block text-[8px] font-extrabold uppercase tracking-wider text-slate-400">Directions</span>
                                  <span className="font-bold text-slate-700">{lp.instruction}</span>
                                </div>
                              </div>
                            );
                          })()}
                          <p className="text-[9px] text-slate-400 font-semibold text-right">Press Enter key or click the arrow button to push values directly into the list!</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4 animate-fadeIn">
                      {/* AMBIENT VOICE DICTATION & TRANSLATION PANEL */}
                      <div className="flex justify-between items-center bg-red-700/5 p-2 rounded-lg border border-red-700/10">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[#ba1a1a] text-sm font-semibold animate-pulse">mic</span>
                          <span className="text-[11px] font-bold text-[#ba1a1a] uppercase tracking-wider">Medikue Real-time Voice Scribe</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                          <span className="text-[9px] text-slate-500 font-bold uppercase">Ready</span>
                        </div>
                      </div>

                      {/* Microphone Pulsing Interaction Widget */}
                      <div className="bg-slate-50 hover:bg-slate-100/50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 transition-all">
                        <button
                          type="button"
                          onClick={handleToggleVoiceRecording}
                          className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 ${
                            voiceIsRecording
                              ? "bg-red-600 text-white shadow-lg shadow-red-500/50 scale-105 animate-pulse"
                              : "bg-gradient-to-tr from-emerald-600 to-[#006c46] text-white hover:shadow-md hover:scale-105"
                          }`}
                          title="Click to speak (starts mic dictation)"
                        >
                          <span className="material-symbols-outlined text-[28px] font-black">
                            {voiceIsRecording ? "stop" : "mic"}
                          </span>
                        </button>

                        <div className="flex-1 text-center sm:text-left space-y-1">
                          <h4 className="text-xs font-bold text-slate-800">
                            {voiceIsRecording ? "🔴 Clinician Dictation Listening..." : "Dictate Prescription Oral Advice"}
                          </h4>
                          <p className="text-[10px] text-slate-500 font-medium leading-normal">
                            {voiceIsRecording
                              ? "Doctors, say: 'I recommend Paracetamol 500mg for three days after food twice daily.'"
                              : "Click the pulsing microphone button to dictate naturally. Or click any clinical spoken scenario below to instantly extract of clinical text !"}
                          </p>

                          {/* Interactive waveform simulation when recording */}
                          {voiceIsRecording && (
                            <div className="flex gap-0.5 justify-center sm:justify-start pt-1.5 items-end h-5 select-none animate-pulse">
                              {[0.3, 0.8, 0.5, 0.9, 0.4, 0.7, 0.95, 0.45, 0.6, 0.85, 0.35, 0.65].map((val, idx) => (
                                <span
                                  key={idx}
                                  className="w-1 bg-[#ba1a1a] rounded-full inline-block"
                                  style={{
                                    height: `${val * 100}%`
                                  }}
                                ></span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* VOICE TRANSCRIPTION OUTPUT SCREEN */}
                      <div className="bg-white border border-[#bccabf]/30 rounded-xl p-3 space-y-2">
                        <span className="text-[9px] uppercase font-extrabold tracking-wider text-slate-400 block">Physician Vocal Transcript log:</span>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/50 min-h-[44px] text-xs font-semibold leading-relaxed text-[#191c1b] italic">
                          {voiceTranscript ? (
                            <p className="flex items-start gap-1.5">
                              <span className="material-symbols-outlined text-[16px] text-emerald-600 shrink-0">record_voice_over</span>
                              <span>"{voiceTranscript}"</span>
                            </p>
                          ) : (
                            <span className="text-slate-400">"No voice input or preset triggered yet. Speak with microphone or tap preset scenarios below..."</span>
                          )}
                        </div>
                        {voiceScribeStatus !== "idle" && (
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-[9px] font-black text-[#5d5f5f] flex items-center gap-1 uppercase select-none">
                              Status:
                              <span className={`px-1.5 py-0.5 rounded-xs font-bold ${
                                voiceScribeStatus === "listening" ? "bg-red-100 text-red-700 animate-pulse" :
                                voiceScribeStatus === "processing" ? "bg-amber-100 text-amber-700 animate-pulse" : "bg-emerald-100 text-emerald-700"
                              }`}>
                                {voiceScribeStatus.toUpperCase()}
                              </span>
                            </span>
                            {voiceScribeStatus === "processing" && (
                              <div className="flex items-center gap-1 text-[9px] font-semibold text-[#006c46]">
                                <span className="inline-block w-2.5 h-2.5 border-2 border-[#006c46] border-t-transparent rounded-full animate-spin"></span>
                                Parsing vocal medications context...
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* DYNAMIC CLINICAL SCENARIOS */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[9px] text-[#5d5f5f] font-extrabold uppercase tracking-wide flex items-center gap-1 select-none">
                          <span className="material-symbols-outlined text-[12px] font-extrabold">play_circle</span>
                          Click to Simulate Doctor Speaking (Dynamic Voice Simulation):
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleSimulateVoiceInput("on the basis of your health I recommend paracetamol for 3 days 500 mg")}
                            className="text-left bg-[#f0fdfa] hover:bg-[#24a872]/10 border border-[#24a872]/20 hover:border-emerald-600 rounded-xl p-2.5 transition-all text-[11px] font-medium text-slate-700 flex flex-col justify-between cursor-pointer group"
                            title="Test requested paracetamol dictation scenario"
                          >
                            <span className="font-bold text-[#006c46] text-[10px] uppercase block mb-1 flex justify-between items-center">
                              💊 Paracetamol Scenario
                              <span className="text-[8px] bg-[#006c46]/10 px-1 py-0.5 rounded font-black uppercase text-[#006c46] group-hover:bg-[#006c46] group-hover:text-white transition-colors">Test User Req</span>
                            </span>
                            <span className="italic leading-normal text-slate-600">"on the basis of your health I recommend paracetamol for 3 days 500 mg"</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSimulateVoiceInput("please take amoxicillin twice a day for seven days after food")}
                            className="text-left bg-purple-50 hover:bg-purple-100/50 border border-purple-200 hover:border-purple-600 rounded-xl p-2.5 transition-all text-[11px] font-medium text-slate-700 flex flex-col justify-between cursor-pointer group"
                            title="Test amoxicillin double dosage"
                          >
                            <span className="font-bold text-purple-800 text-[10px] uppercase block mb-1 flex justify-between items-center">
                              🦠 Bronchial Antibiotic
                              <span className="text-[8px] bg-purple-100 px-1 py-0.5 rounded font-black uppercase text-purple-700">TDS / 7d</span>
                            </span>
                            <span className="italic leading-normal text-slate-600">"please take amoxicillin twice a day for seven days after food"</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSimulateVoiceInput("take pantocid empty stomach before breakfast for ten days")}
                            className="text-left bg-amber-50 hover:bg-amber-100/50 border border-amber-200 hover:border-amber-600 rounded-xl p-2.5 transition-all text-[11px] font-medium text-slate-700 flex flex-col justify-between cursor-pointer group"
                          >
                            <span className="font-bold text-amber-800 text-[10px] uppercase block mb-1 flex justify-between items-center">
                              🔥 Gastro-Acidity Script
                              <span className="text-[8px] bg-amber-100 px-1 py-0.5 rounded font-black uppercase text-amber-700">OD / 10d</span>
                            </span>
                            <span className="italic leading-normal text-slate-600">"take pantocid empty stomach before breakfast for ten days"</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSimulateVoiceInput("daily i advise taking cetirizine before bed for five days")}
                            className="text-left bg-pink-50 hover:bg-pink-100/50 border border-pink-200 hover:border-pink-600 rounded-xl p-2.5 transition-all text-[11px] font-medium text-slate-700 flex flex-col justify-between cursor-pointer group"
                          >
                            <span className="font-bold text-pink-800 text-[10px] uppercase block mb-1 flex justify-between items-center">
                              🤧 Allergy Relief Scribe
                              <span className="text-[8px] bg-pink-100 px-1 py-0.5 rounded font-black uppercase text-pink-700">HS / 5d</span>
                            </span>
                            <span className="italic leading-normal text-slate-600">"daily i advise taking cetirizine before bed for five days"</span>
                          </button>
                        </div>
                      </div>

                      {/* SPEECH LIVE DERIVED EXTRACT CARD MOCKUP */}
                      {voiceScribeStatus === "success" && (
                        <div className="bg-emerald-600 text-white rounded-xl p-3 shadow-md animate-bounce flex items-center justify-between border border-[#24a872]/40">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px]">gpp_good</span>
                            <div>
                              <p className="text-xs font-bold leading-none">Extraction Complete</p>
                              <p className="text-[9px] text-emerald-100 mt-1 leading-none font-medium">Automatic Medication synced with primary board</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold bg-white text-emerald-800 px-2.5 py-1 rounded-full border border-teal-200 select-none shadow-xs">Auto-Wrote Rx</span>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>

            </div>

            {/* Right Column: AI Extraction Board (35% width, editable & deletable panel) */}
            <div className="w-full lg:w-[380px] bg-[#f7faf8] border-t lg:border-t-0 lg:border-l border-[#bccabf]/30 flex flex-col h-[500px] lg:h-full shrink-0 shadow-md">
              
              <div className="p-3 bg-[#eceeec] border-b border-[#bccabf]/30 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#006c46] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#006c46]"></span>
                  </span>
                  <span className="text-xs font-extrabold text-[#006c46] uppercase tracking-wide">AI Extracting Board (Live Edit)</span>
                </div>
                <span className="text-[10px] text-slate-500 font-bold bg-white px-2 py-0.5 rounded-full border border-slate-200">
                  {medsList.length} prescribed
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* Diagnosis input search chips */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-[#5d5f5f] uppercase tracking-wider">Diagnosis Context</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Type diagnosis, e.g., Viral Fever"
                      value={activeDiagnosis}
                      onChange={(e) => setActiveDiagnosis(e.target.value)}
                      className="w-full bg-white border border-[#bccabf] rounded-lg h-10 px-3 text-xs font-medium outline-none focus:border-[#006c46]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeDiagnosis ? (
                      <span className="bg-[#f0fdfa] border border-[#24a872]/20 text-[#006c46] leading-none text-xs font-semibold px-2.5 py-1.5 rounded-full flex items-center gap-1 shadow-xs">
                        <span>{activeDiagnosis}</span>
                        <button type="button" onClick={() => setActiveDiagnosis("")} className="text-slate-400 hover:text-slate-600 block cursor-pointer">
                          <span className="material-symbols-outlined text-[12px] align-middle font-bold">close</span>
                        </button>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 italic">No diagnosis assigned. Type in field.</span>
                    )}
                  </div>
                </div>

                {/* Prescribed Medications Editor */}
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between items-center pb-1">
                    <label className="text-[10px] font-extrabold text-[#5d5f5f] uppercase tracking-wider block">Prescribed Medicines</label>
                    <button
                      type="button"
                      onClick={handleAddNewMedication}
                      className="text-xs text-[#006c46] font-bold flex items-center gap-0.5 hover:underline cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">add</span>
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {medsList.length === 0 ? (
                      <div className="text-center py-6 border-2 border-dashed border-[#bccabf]/40 rounded-xl bg-white/50">
                        <span className="material-symbols-outlined text-slate-300 text-3xl">medical_services</span>
                        <p className="text-xs text-[#5d5f5f] font-semibold mt-1">Prescription is empty.</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Use scribble presets, type fast shorthand, or click add.</p>
                      </div>
                    ) : (
                      medsList.map((m) => (
                        <div
                          key={m.id}
                          className="bg-white border hover:border-emerald-500/40 border-[#bccabf]/30 rounded-xl p-3 shadow-xs space-y-2 relative transition-all"
                        >
                          {/* Medicine Header info */}
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1">
                              <input
                                type="text"
                                value={m.name}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, name: val } : item));
                                }}
                                className="text-xs font-bold text-[#191c1b] border-none bg-transparent hover:bg-slate-50 focus:bg-white outline-none p-1 rounded focus:ring-1 focus:ring-[#006c46] w-full"
                              />
                              <p className="text-[9px] text-[#006c46] font-bold tracking-wide uppercase px-1 mt-0.5">{m.category || "Clinical Medicine"}</p>
                            </div>
                            
                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteMedication(m.id)}
                              title="Delete this medicine from prescription card"
                              className="bg-slate-50 hover:bg-rose-50 text-[#8c9c90] hover:text-[#ba1a1a] p-1.5 rounded-lg transition-colors border border-transparent hover:border-rose-200 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                            </button>
                          </div>

                          {/* Editable: Frequency, Duration, and Instructions rows */}
                          <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100">
                            
                            {/* Frequency / Dosage Row */}
                            <div>
                              <div className="flex justify-between items-center mb-0.5">
                                <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400">Times to use / Dosage</span>
                                <span className="text-[8px] text-emerald-700 font-bold bg-emerald-50 px-1 rounded">How many times</span>
                              </div>
                              <input
                                type="text"
                                value={m.dosage}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, dosage: val } : item));
                                }}
                                className="w-full bg-[#f2f4f2] rounded border border-[#bccabf]/20 text-[10px] px-2 py-1 font-semibold outline-none focus:border-[#006c46] focus:bg-white"
                              />
                              {/* Dosage Quick Pills */}
                              <div className="flex gap-1 flex-wrap mt-1">
                                {["1-0-1 (BD)", "1-1-1 (TDS)", "1-0-0 (OD)", "0-0-1 (HS)"].map((dp) => (
                                  <button
                                    key={dp}
                                    type="button"
                                    onClick={() => setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, dosage: dp } : item))}
                                    className={`text-[8px] px-1 rounded-sm border cursor-pointer ${m.dosage === dp ? "bg-[#006c46] text-white border-[#006c46]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}
                                  >
                                    {dp}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Duration & Instructions Row */}
                            <div className="grid grid-cols-2 gap-2 mt-1">
                              <div>
                                <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400 mb-0.5">Days / Duration</span>
                                <input
                                  type="text"
                                  value={m.duration}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, duration: val } : item));
                                  }}
                                  className="w-full bg-[#f2f4f2] text-center rounded border border-[#bccabf]/20 text-[10px] py-1 font-semibold outline-none focus:border-[#006c46] focus:bg-white"
                                />
                                {/* Duration Quick Pills */}
                                <div className="flex gap-1 flex-wrap mt-1 justify-center">
                                  {["3 Days", "5 Days", "7 Days", "10 Days"].map((dur) => (
                                    <button
                                      key={dur}
                                      type="button"
                                      onClick={() => setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, duration: dur } : item))}
                                      className="text-[7.5px] px-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded cursor-pointer"
                                    >
                                      {dur}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <span className="block text-[8px] uppercase tracking-wider font-extrabold text-slate-400 mb-0.5">Directions</span>
                                <input
                                  type="text"
                                  value={m.instruction}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, instruction: val } : item));
                                  }}
                                  className="w-full bg-[#f2f4f2] text-center rounded border border-[#bccabf]/20 text-[10px] py-1 font-semibold outline-none focus:border-[#006c46] focus:bg-white"
                                />
                                {/* Instruction Quick Pills */}
                                <div className="flex gap-1 flex-wrap mt-1 justify-center">
                                  {["After Food", "Before Food", "At Bedtime"].map((inst) => (
                                    <button
                                      key={inst}
                                      type="button"
                                      onClick={() => setMedsList(prev => prev.map(item => item.id === m.id ? { ...item, instruction: inst } : item))}
                                      className="text-[7.5px] px-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded cursor-pointer"
                                    >
                                      {inst}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                          </div>
                        </div>
                      ))
                    )}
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
                    placeholder="Enter detailed clinical observation advice..."
                    className="w-full bg-white rounded-lg border border-[#bccabf] focus:border-[#006c46] p-2 text-xs outline-none resize-none shadow-xs text-xs font-semibold"
                  />
                </div>

              </div>

              {/* Bottom complete button actions block */}
              <div className="p-3 bg-white border-t border-[#bccabf]/30 flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setTypedNotes("Prescribed standard clinical recovery course plan advice.");
                    setActiveDiagnosis("Diagnosed Checkup Routine");
                  }}
                  className="flex-1 bg-[#f2f4f2] hover:bg-[#eceeec] border border-[#bccabf]/50 py-2.5 rounded-lg text-xs font-semibold active:scale-95 cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handlePrescribeSaveComplete}
                  className="flex-[2] bg-[#006c46] hover:bg-[#0f766e] text-white py-2.5 rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>gpp_good</span>
                  <span>Save &amp; Complete</span>
                </button>
              </div>

            </div>

          </div>
        )}



        {/* CLINICAL STAFF MANAGEMENT SCREEN */}
        {activeScreen === "staff" && staffSubTab === "credentials" && (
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

            {/* Inner Sub-navigation for Staff (Actions vs. Credentials) */}
            <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-fit gap-1 select-none">
              <button
                id="staff-subtab-actions"
                onClick={() => setStaffSubTab("actions")}
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  staffSubTab === "actions"
                    ? "bg-white text-[#006c46] shadow-2xs font-extrabold"
                    : "text-slate-500 hover:text-[#006c46] hover:bg-white/50"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">assignment_turned_in</span>
                <span>Staff Action Audit Logs</span>
                {staffActivities.filter(a => !a.approved).length > 0 && (
                  <span className="bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full leading-none scale-90">
                    {staffActivities.filter(a => !a.approved).length}
                  </span>
                )}
              </button>

              <button
                id="staff-subtab-credentials"
                onClick={() => setStaffSubTab("credentials")}
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  staffSubTab === "credentials"
                    ? "bg-white text-[#006c46] shadow-2xs font-extrabold"
                    : "text-slate-500 hover:text-[#006c46] hover:bg-white/50"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">lock_open</span>
                <span>Credentials &amp; Onboarding</span>
              </button>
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
        {activeScreen === "staff" && staffSubTab === "actions" && (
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

            {/* Inner Sub-navigation for Staff (Actions vs. Credentials) */}
            <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-fit gap-1 select-none">
              <button
                id="staff-subtab-actions-alt"
                onClick={() => setStaffSubTab("actions")}
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  staffSubTab === "actions"
                    ? "bg-white text-[#006c46] shadow-2xs font-extrabold"
                    : "text-slate-500 hover:text-[#006c46] hover:bg-white/50"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">assignment_turned_in</span>
                <span>Staff Action Audit Logs</span>
                {staffActivities.filter(a => !a.approved).length > 0 && (
                  <span className="bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full leading-none scale-90">
                    {staffActivities.filter(a => !a.approved).length}
                  </span>
                )}
              </button>

              <button
                id="staff-subtab-credentials-alt"
                onClick={() => setStaffSubTab("credentials")}
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  staffSubTab === "credentials"
                    ? "bg-white text-[#006c46] shadow-2xs font-extrabold"
                    : "text-slate-500 hover:text-[#006c46] hover:bg-white/50"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">lock_open</span>
                <span>Credentials &amp; Onboarding</span>
              </button>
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

        {/* Custom Doctor Delay Broadcaster Modal with explanation */}
        {showDocDelayModal && (
          <div className="fixed inset-0 z-50 bg-[#2d3130]/60 backdrop-blur-xs flex items-center justify-center p-4 text-slate-700">
            <div className="w-full max-w-md bg-white border border-[#ba1a1a]/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              
              <div className="px-4 py-3 bg-rose-50 border-b border-rose-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#ba1a1a] text-xl">campaign</span>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#93000a]">Broadcast Physician Delay Alert</h3>
                    <p className="text-[10px] text-rose-800">Updates patient wait schedules & waiting room board</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDocDelayModal(false)}
                  className="p-1 hover:bg-rose-100 rounded-full transition-colors text-[#ba1a1a] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Delay minutes input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600" htmlFor="doctor-delay-minutes-input">
                    Delay Duration (Minutes)
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-delay-minutes-input"
                      type="number"
                      required
                      min={1}
                      max={180}
                      value={docDelayMinutes}
                      onChange={(e) => setDocDelayMinutes(parseInt(e.target.value) || 30)}
                      className="w-full pl-3 pr-12 h-10 bg-slate-50 border border-slate-300 rounded-lg font-bold text-sm outline-none focus:border-[#ba1a1a]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">mins</span>
                  </div>
                </div>

                {/* Delay explanation input */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600" htmlFor="doctor-delay-reason-input">
                    Detailed Explanation (Why is there a delay?)
                  </label>
                  <textarea
                    id="doctor-delay-reason-input"
                    required
                    rows={3}
                    placeholder="Provide a reason (e.g. Doctor is finishing a complex diagnostic review)"
                    value={docDelayReason}
                    onChange={(e) => setDocDelayReason(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#ba1a1a] resize-none"
                  />
                </div>

                {/* Preset Suggestions for easy click */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">Quick templates:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "emergency patient stabilization",
                      "ward counseling rounds extension",
                      "complex diagnostic case review",
                      "transit delay",
                      "extra study with complicated pediatric case"
                    ].map(template => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => setDocDelayReason(template)}
                        className={`text-[10px] px-2 py-1 rounded-md border transition-all cursor-pointer ${
                          docDelayReason === template 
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
                    "Physician Alert: Under active scheduling updates, Dr. Sharma's workspace reports a consultation delay backlog of +{docDelayMinutes} minutes due to {docDelayReason}."
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDocDelayModal(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold h-10 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAnnounceDelay(
                        docDelayMinutes,
                        `Physician Alert: Under active scheduling updates, Dr. Sharma's workspace reports a consultation delay backlog of +${docDelayMinutes} minutes due to ${docDelayReason}.`
                      );
                      setShowDocDelayModal(false);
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

        {/* Walk-in Entry approval popup (DOCTOR POP_UP REQ SPEC) */}
        {(() => {
          const pendingWalkIns = staffActivities.filter(
            a => !a.approved && (a.action === "Walk-in Patient Entry Request" || a.action === "Register Walk-in Patient")
          );
          if (pendingWalkIns.length === 0) return null;
          const act = pendingWalkIns[0];

          // Parse patient info
          let patientName = "Walk-in Patient Waiting";
          let patientDetails = "Lobby registration completed. Ready for treatment.";
          let associatedPatient = patients.find(p => p.id === act.patientId) || patients.find(p => p.status === "waiting");

          if (act.patientId) {
            const tempPat = patients.find(p => p.id === act.patientId);
            if (tempPat) {
              associatedPatient = tempPat;
            }
          }

          if (associatedPatient) {
            patientName = `${associatedPatient.name} (Token #${associatedPatient.tokenNumber})`;
            patientDetails = `Age: ${associatedPatient.age} • Gender: ${associatedPatient.gender} • Symptoms: ${associatedPatient.reason || "General Checkup"}`;
          } else {
            // fallback parsing
            if (act.details.includes("Ritu Sharma")) {
              patientName = "Ritu Sharma (Token #15)";
              patientDetails = "Age: 27 • Gender: Female • Symptoms: Fever & Migraine";
            } else {
              // Extract from details
              const cleanDetails = act.details
                .replace("Register Walk-in Patient", "")
                .replace("Admit ", "")
                .replace(" to Doctor's Chamber?", "")
                .replace("Requesting acceptance to admit ", "")
                .replace(" into the Doctor's Chamber", "");
              patientName = cleanDetails;
            }
          }

          return (
            <div className="fixed inset-0 z-50 bg-[#2d3130]/65 backdrop-blur-md flex items-center justify-center p-4 text-slate-700">
              <div className="w-full max-w-md bg-white border border-[#24a872]/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
                
                <div className="px-4 py-3 bg-gradient-to-r from-[#006c46] to-[#005234] text-white flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-white text-xl animate-pulse">login</span>
                    <div>
                      <h3 className="font-extrabold text-sm tracking-tight">Walk-In Patient Entry Approval</h3>
                      <p className="text-[10px] text-emerald-100 font-semibold uppercase tracking-wider">Reception Counter Request</p>
                    </div>
                  </div>
                  <span className="bg-emerald-500/30 text-white font-black text-[10px] px-2.5 py-0.5 rounded-full">
                    Action Required
                  </span>
                </div>

                <div className="p-5 space-y-4">
                  <div className="text-center bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#006c46] flex items-center justify-center mx-auto shadow-inner">
                      <span className="material-symbols-outlined text-2xl">person</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Patient Ready at Door</span>
                      <h4 className="font-extrabold text-lg text-slate-900 leading-tight">
                        {patientName}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 font-medium">
                        {patientDetails}
                      </p>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl text-xs flex gap-2.5 items-start">
                    <span className="material-symbols-outlined text-amber-600 shrink-0 text-lg">info</span>
                    <p className="text-amber-950 leading-normal">
                      Receptionist <strong>{act.operatorName || "Sunil Gupta"}</strong> is asking to send this patient in. Granting entry will mark patient as <strong>"In-Chamber"</strong>.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      // Simply defer / mark approved to dismiss request
                      setStaffActivities(prev => prev.map(item => item.id === act.id ? { ...item, approved: true } : item));
                    }}
                    className="px-4 py-2 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Hold / Defer
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      // 1. Mark approved
                      setStaffActivities(prev => prev.map(item => item.id === act.id ? { ...item, approved: true } : item));
                      
                      // 2. Actually update patient status to in-chamber!
                      if (associatedPatient) {
                        onUpdatePatientStatus(associatedPatient.id, "in-chamber");
                        setOcrSuccessToast(`Admitted ${associatedPatient.name} to Chamber!`);
                        setTimeout(() => setOcrSuccessToast(null), 3000);
                      } else {
                        // Fallback fallback
                        const waitingPat = patients.find(p => p.status === "waiting");
                        if (waitingPat) {
                          onUpdatePatientStatus(waitingPat.id, "in-chamber");
                          setOcrSuccessToast(`Admitted ${waitingPat.name} to Chamber!`);
                          setTimeout(() => setOcrSuccessToast(null), 3000);
                        }
                      }
                      setActiveScreen("consultation");
                    }}
                    className="px-5 py-2.5 bg-[#006c46] hover:bg-[#005234] text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1.5 transition-all cursor-pointer relative z-10"
                  >
                    <span className="material-symbols-outlined text-[15px]">done</span>
                    <span>Accept &amp; Admit</span>
                  </button>
                </div>

              </div>
            </div>
          );
        })()}

      </div>

    </div>
  );
}
