/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Doctor, Patient, Feedback } from "../types";
import {
  Shield, CheckCircle, AlertTriangle, XCircle, Search, PlusCircle, MapPin, 
  Users, Activity, DollarSign, ListCollapse, Settings, BellRing, HelpCircle, 
  Trash2, ArrowRight, UserPlus, Database, Layers, CheckSquare, 
  Check, Play, Radio, Calendar, RefreshCcw, Download, Landmark
} from "lucide-react";

interface SuperAdminAppProps {
  doctors: Doctor[];
  setDoctors: React.Dispatch<React.SetStateAction<Doctor[]>>;
  patients: Patient[];
  feedbacks: Feedback[];
  revenue: number;
  setRevenue: React.Dispatch<React.SetStateAction<number>>;
  clinics: any[];
  setClinics: React.Dispatch<React.SetStateAction<any[]>>;
  cities: any[];
  setCities: React.Dispatch<React.SetStateAction<any[]>>;
  staffMembers: any[];
  setStaffMembers: React.Dispatch<React.SetStateAction<any[]>>;
  pendingDoctors: any[];
  setPendingDoctors: React.Dispatch<React.SetStateAction<any[]>>;
  supportTickets: any[];
  setSupportTickets: React.Dispatch<React.SetStateAction<any[]>>;
  auditLogs: any[];
  setAuditLogs: React.Dispatch<React.SetStateAction<any[]>>;
  activeBroadcast: { message: string; severity: "info" | "warning" | "error"; id: string } | null;
  setActiveBroadcast: React.Dispatch<React.SetStateAction<{ message: string; severity: "info" | "warning" | "error"; id: string } | null>>;
}

export default function SuperAdminApp({
  doctors,
  setDoctors,
  patients,
  feedbacks,
  revenue,
  setRevenue,
  clinics,
  setClinics,
  cities,
  setCities,
  staffMembers,
  setStaffMembers,
  pendingDoctors,
  setPendingDoctors,
  supportTickets,
  setSupportTickets,
  auditLogs,
  setAuditLogs,
  activeBroadcast,
  setActiveBroadcast,
}: SuperAdminAppProps) {
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "doctors" | "clinics" | "staff" | "rollouts" | "billing" | "support" | "config" | "audit"
  >("dashboard");

  // Local Modal States
  const [isAddCityOpen, setIsAddCityOpen] = useState(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isAddClinicOpen, setIsAddClinicOpen] = useState(false);
  const [isReplyTicketOpen, setIsReplyTicketOpen] = useState<string | null>(null);

  // Form states
  const [newCityForm, setNewCityForm] = useState({
    name: "",
    tier: "Tier-2",
    consultationLimit: "50",
    targetDate: "2026-09-01",
  });

  const [newStaffForm, setNewStaffForm] = useState({
    name: "",
    role: "Receptionist",
    clinicId: "clinic-apollo",
    permissions: ["Queue Mgmt", "Billing"] as string[],
  });

  const [newClinicForm, setNewClinicForm] = useState({
    name: "",
    city: "Bengaluru",
    address: "",
    tier: "Growth",
    bedCapacity: "10",
  });

  const [ticketReply, setTicketReply] = useState("");

  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastSeverity, setBroadcastSeverity] = useState<"info" | "warning" | "error">("info");

  // Search filter states
  const [userQuery, setUserQuery] = useState("");
  const [auditQuery, setAuditQuery] = useState("");

  // Helper: Append to Audit Trail
  const triggerAudit = (action: string, metadata?: string) => {
    const freshLog = {
      id: "log-" + Date.now(),
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      operator: "Super Admin (Lead)",
      action,
      metadata: metadata || "System automatic trigger",
      ip: `192.168.12.${Math.floor(Math.random() * 254) + 1}`,
      node: "AWS-Mumbai-EC2-02"
    };
    setAuditLogs(prev => [freshLog, ...prev]);
  };

  // Onboarding action: Approve Doctor
  const handleApproveDoctor = (id: string) => {
    const docToApprove = pendingDoctors.find(d => d.id === id);
    if (!docToApprove) return;

    // Add to main active doctors list
    const newDoc: Doctor = {
      id: "doc-" + docToApprove.lastName.toLowerCase().replace(/\s/g, ""),
      name: `Dr. ${docToApprove.name} ${docToApprove.lastName}`,
      hindiName: docToApprove.hindiName || `डॉ. ${docToApprove.name}`,
      specialty: docToApprove.specialty,
      status: "Available",
      waitTimeMin: 0,
      fee: docToApprove.fee,
      photoUrl: docToApprove.photoUrl || "https://lh3.googleusercontent.com/aida-public/AB6AXuCJkg6kJoENLP_8BCzEEl32Wf6pdPLUeimARWdE_EMmI2wFKC5DdDeR1XimLgR6pXIWY3bZ9gTjkconlPyfyqonPlbL23Pj1RgfzTJF1I_oZ7LEEx1PLhqhfzsTXHygicWIA_ByqFmva_IVsEmv8wZK9NS6VcAsaeXdo5TP23b6Uwh3S-4sFLFDGmzGxvOxuFY0HoGwA2glj1SRee3BzIoqmJ02u_EzodUfCx5bFnSlNwbtHE01HExowpQFTf878LZT1-QOqAXo-bpF"
    };

    setDoctors(prev => [...prev, newDoc]);
    setPendingDoctors(prev => prev.filter(d => d.id !== id));
    triggerAudit("Approved Doctor Onboarding", `${newDoc.name} assigned to clinical operations.`);
  };

  // Onboarding action: Reject Doctor
  const handleRejectDoctor = (id: string, reason: string) => {
    const doc = pendingDoctors.find(d => d.id === id);
    setPendingDoctors(prev =>
      prev.map(d => d.id === id ? { ...d, status: "Rejected", comments: reason } : d)
    );
    triggerAudit("Rejected Doctor Request", `${doc?.name} rejected: ${reason}`);
  };

  // Onboarding action: Verify Clinic
  const handleVerifyClinic = (id: string) => {
    setClinics(prev =>
      prev.map(c => c.id === id ? { ...c, status: "Verified" } : c)
    );
    const cl = clinics.find(c => c.id === id);
    triggerAudit("Verified Clinic Credentials", `${cl?.name} successfully live and verified.`);
  };

  // Subscription change
  const handleChangeSubscription = (id: string, newTier: string) => {
    const feeMap: Record<string, number> = { "Basic": 2500, "Standard": 7500, "Growth": 15000, "Enterprise": 45000 };
    setClinics(prev =>
      prev.map(c => c.id === id ? { ...c, subscriptionTier: newTier, subscriptionStatus: "Active", monthlyFee: feeMap[newTier] || 2500 } : c)
    );
    const cl = clinics.find(c => c.id === id);
    triggerAudit("Adjusted SaaS Subscription", `${cl?.name} upgraded to ${newTier} Tier.`);
  };

  // City Activation
  const handleAddCitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityForm.name) return;

    const newCityEntry = {
      id: "city-" + Date.now(),
      name: newCityForm.name,
      status: "Active",
      clinicsCount: 1,
      doctorsCount: 1,
      patientDailyFlow: 0,
      monthlyRevenue: 2500,
      tier: newCityForm.tier,
      regulationsChecked: true
    };

    setCities(prev => [...prev, newCityEntry]);
    setIsAddCityOpen(false);
    triggerAudit("Activated New Urban Rollout", `City ${newCityForm.name} activated for licensing.`);
  };

  // Staff registration
  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffForm.name) return;

    const targetClinic = clinics.find(c => c.id === newStaffForm.clinicId)?.name || "Apollo Clinic";
    const newStaff = {
      id: "staff-" + Date.now(),
      name: newStaffForm.name,
      role: newStaffForm.role,
      clinicId: newStaffForm.clinicId,
      clinicName: targetClinic,
      permissions: newStaffForm.permissions,
      activeStatus: true,
      joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    };

    setStaffMembers(prev => [...prev, newStaff]);
    setIsAddStaffOpen(false);
    triggerAudit("Registered Healthcare Staff", `${newStaff.name} assigned as ${newStaff.role} inside ${targetClinic}.`);
  };

  // Clinic Addition
  const handleAddClinicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClinicForm.name) return;

    const feeMap: Record<string, number> = { "Basic": 2500, "Standard": 7500, "Growth": 15000, "Enterprise": 45000 };

    const newClinic = {
      id: "clinic-" + Date.now(),
      name: newClinicForm.name,
      city: newClinicForm.city,
      status: "Pending Audit",
      subscriptionTier: newClinicForm.tier,
      subscriptionStatus: "Active",
      monthlyFee: feeMap[newClinicForm.tier] || 7500,
      patientsServed: 0,
    };

    setClinics(prev => [...prev, newClinic]);
    setIsAddClinicOpen(false);
    triggerAudit("Submitted Clinic Verification Draft", `${newClinicForm.name} queued for regulatory audit.`);
  };

  // Support ticket replies
  const handleReplyTicketSubmit = (id: string) => {
    if (!ticketReply.trim()) return;
    setSupportTickets(prev =>
      prev.map(t => {
        if (t.id === id) {
          return {
            ...t,
            status: "Resolved",
            replies: [...(t.replies || []), { role: "admin", message: ticketReply, time: "Just Now" }]
          };
        }
        return t;
      })
    );
    setTicketReply("");
    setIsReplyTicketOpen(null);
    triggerAudit("Resolved Support Issue", `Ticket ID ${id} set to Resolved.`);
  };

  // Broadcast Alert Notification Campaign
  const handlePublishBroadcast = () => {
    if (!broadcastMessage.trim()) return;
    setActiveBroadcast({
      id: "bcast-" + Date.now(),
      message: broadcastMessage,
      severity: broadcastSeverity
    });
    setBroadcastMessage("");
    triggerAudit("Published Eco-System Broadcast Announcement", `Campaign warning broadcasted widely.`);
  };

  const handleClearBroadcast = () => {
    setActiveBroadcast(null);
    triggerAudit("Terminated Live Alert Campaign", "Emergency push state cleared from portals.");
  };

  // Computed Values
  const totalSubscribersMRR = clinics
    .filter(c => c.subscriptionStatus === "Active")
    .reduce((sum, c) => sum + (c.monthlyFee || 0), 0);

  // Filter lists based on query
  const filteredUsers = [
    ...patients.map(p => ({ id: p.id, name: p.name, phone: p.phone, role: "Patient", badge: p.status, meta: `Token #${p.tokenNumber}, ${p.age}yrs` })),
    ...doctors.map(d => ({ id: d.id, name: d.name, phone: "Direct", role: "Doctor", badge: d.status, meta: `${d.specialty}, Fee: ₹${d.fee}` })),
    ...staffMembers.map(s => ({ id: s.id, name: s.name, phone: "Clinical", role: `Staff (${s.role})`, badge: s.activeStatus ? "Active" : "Inactive", meta: `${s.clinicName}` }))
  ].filter(u => u.name.toLowerCase().includes(userQuery.toLowerCase()) || u.role.toLowerCase().includes(userQuery.toLowerCase()));

  const filteredAudit = auditQuery 
    ? auditLogs.filter(a => a.action.toLowerCase().includes(auditQuery.toLowerCase()) || a.metadata.toLowerCase().includes(auditQuery.toLowerCase()))
    : auditLogs;

  return (
    <div className="h-full flex flex-col md:flex-row bg-[#0b0f19] text-slate-100 select-none outline-none font-sans overflow-hidden">
      
      {/* Super Admin Vertical Command Bar */}
      <aside className="w-full md:w-64 bg-[#111827] border-b md:border-b-0 md:border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-100 tracking-tight text-sm">Medikue+ Cloud OS</span>
              <p className="text-[10px] text-emerald-400 font-mono">SUPER ADMIN GATEWAY</p>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" title="System online"></span>
        </div>

        {/* Global Alert Notification Banner Indicator */}
        {activeBroadcast && (
          <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-300 flex items-center gap-1.5 animate-pulse">
            <Radio className="w-3.5 h-3.5" />
            <span className="truncate">Live campaign broadcasting...</span>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider px-2 mb-1">Operational Desk</p>
          
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "dashboard" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Activity className="w-4 h-4" />
            Dashboard & Analytics
          </button>

          <button
            onClick={() => setActiveTab("doctors")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
              activeTab === "doctors" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4" />
              Doctor Onboarding
            </div>
            {pendingDoctors.filter(d => d.status === "Pending Verification").length > 0 && (
              <span className="bg-emerald-500 text-slate-900 font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                {pendingDoctors.filter(d => d.status === "Pending Verification").length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("clinics")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
              activeTab === "clinics" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4" />
              Clinic Verification
            </div>
            {clinics.filter(c => c.status === "Pending Audit").length > 0 && (
              <span className="bg-[#eab308] text-slate-900 font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                {clinics.filter(c => c.status === "Pending Audit").length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("staff")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "staff" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Roles & Staff Access
          </button>

          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider px-2 pt-4 mb-1">Geographic Operations</p>

          <button
            onClick={() => setActiveTab("rollouts")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "rollouts" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <MapPin className="w-4 h-4" />
            Rollout Cities ({cities.length})
          </button>

          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider px-2 pt-4 mb-1">Ecosystem Ledger</p>

          <button
            onClick={() => setActiveTab("billing")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "billing" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Subscriptions & Billing
          </button>

          <button
            onClick={() => setActiveTab("support")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
              activeTab === "support" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-4 h-4" />
              Live Issue Tickets
            </div>
            {supportTickets.filter(t => t.status === "Open").length > 0 && (
              <span className="bg-red-500 text-white font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                {supportTickets.filter(t => t.status === "Open").length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("config")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "config" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Settings className="w-4 h-4" />
            System Broadcasts
          </button>

          <button
            onClick={() => setActiveTab("audit")}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
              activeTab === "audit" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Database className="w-4 h-4" />
            GCP Compliance Audits
          </button>
        </nav>

        <div className="p-3 border-t border-slate-800 bg-[#0d131f] flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-900 flex items-center justify-center font-bold text-xs select-none">
            AD
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-slate-100 truncate">Admin Chief</p>
            <p className="text-[10px] text-slate-400 truncate">HQ Operations</p>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#0e1422] overflow-hidden">
        
        {/* Top bar */}
        <header className="h-14 border-b border-slate-800 bg-[#111827] px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
              {activeTab === "dashboard" && "Medikue+ Ecosystem Hub"}
              {activeTab === "doctors" && "Doctor Onboarding Desk"}
              {activeTab === "clinics" && "Clinical Verification Queue"}
              {activeTab === "staff" && "Granular Role & Staff Registry"}
              {activeTab === "rollouts" && "Urban Rollouts map"}
              {activeTab === "billing" && "Subscription Monetization & Billing Ledger"}
              {activeTab === "support" && "Live Operations Ticket Desk"}
              {activeTab === "config" && "Ecosystem Broadcast Alert Manager"}
              {activeTab === "audit" && "NABL/GCP Regulatory Audit Logs"}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-1 rounded font-mono">
              ACTIVE NODE: REGION-IN-SOUTH1
            </span>
          </div>
        </header>

        {/* Content Tabs */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">

          {/* TAB 1: DASHBOARD & OVERVIEW */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Alert Broadcast Active status */}
              {activeBroadcast && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-center justify-between text-amber-300">
                  <div className="flex items-center gap-3">
                    <Radio className="w-5 h-5 animate-pulse shrink-0" />
                    <div>
                      <p className="text-xs font-bold">Active Public Health Campaign Broadcast</p>
                      <p className="text-xs text-opacity-80 italic">"{activeBroadcast.message}"</p>
                    </div>
                  </div>
                  <button onClick={handleClearBroadcast} className="text-xs border border-amber-500/30 text-amber-300 rounded px-2.5 py-1 hover:bg-amber-500/20 transition-colors">
                    Cancel Broadcast
                  </button>
                </div>
              )}

              {/* Bento Grid Analytics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Total Active Clinics</span>
                    <strong className="text-2xl text-slate-100">{clinics.filter(c => c.status === "Verified").length} verified</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{clinics.filter(c => c.status !== "Verified").length} queued for audit</span>
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Active Approved Doctors</span>
                    <strong className="text-2xl text-slate-100">{doctors.length} Doctors</strong>
                    <span className="text-[10px] text-emerald-400 block mt-0.5">{pendingDoctors.length} pending onboarding</span>
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Zero-Fee Rollout Campaign</span>
                    <strong className="text-2xl text-emerald-400 font-mono">100% Free (₹0)</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Platform fees completely waived</span>
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Rollout Footprint</span>
                    <strong className="text-2xl text-slate-100">{cities.length} Active Cities</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5">S1 City rollout roadmap</span>
                  </div>
                </div>
              </div>

              {/* Central Map & Graphical Rollout Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Rollout Footprint Analytics */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-100">National Rollout Map & Revenue Contribution</h3>
                      <p className="text-xs text-slate-400">Urban expansion metrics across Indian metros</p>
                    </div>
                    <button onClick={() => setIsAddCityOpen(true)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all">
                      <PlusCircle className="w-3.5 h-3.5" />
                      Activate New City
                    </button>
                  </div>

                  {/* Simulated Map Visual Representation */}
                  <div className="h-64 border border-slate-800 bg-[#0c101a] rounded-xl relative overflow-hidden p-4 flex flex-col md:flex-row gap-4 items-center justify-center">
                    <div className="absolute top-0 right-0 bg-[#1e293b]/50 text-slate-400 text-[9px] px-2 py-1 font-mono rounded-bl border-l border-b border-slate-800">
                      MEDIKUE_GEOMAP_S1
                    </div>
                    
                    {/* Simulated India Outline & Plot Points */}
                    <div className="w-full md:w-1/2 h-full flex items-center justify-center relative bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]">
                      {cities.map((city, ind) => {
                        // Plot cities inside map
                        const offsets = [
                          { top: "60%", left: "30%" }, // Bengaluru
                          { top: "45%", left: "20%" }, // Mumbai
                          { top: "25%", left: "35%" }, // Delhi
                          { top: "35%", left: "45%" }, // Lucknow
                          { top: "50%", left: "28%" }, // Pune
                          { top: "40%", left: "32%" }, // Indore
                        ];
                        const offset = offsets[ind % offsets.length];
                        return (
                          <div key={city.name} className="absolute flex flex-col items-center" style={offset}>
                            <span className="w-3 h-3 rounded-full bg-emerald-400 border border-slate-900 animate-ping absolute block"></span>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white relative z-10"></span>
                            <span className="text-[9px] font-bold text-slate-300 pointer-events-none mt-1 select-none absolute top-3 bg-slate-950 border border-slate-800 px-1 py-0.5 rounded shadow">
                              {city.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Stats List */}
                    <div className="w-full md:w-1/2 space-y-3 px-2">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">City Statistics</p>
                      <div className="space-y-1.5 h-44 overflow-y-auto">
                        {cities.map(c => (
                          <div key={c.name} className="flex justify-between items-center text-xs bg-[#111827] shadow p-2 rounded border border-slate-800 hover:border-slate-700 transition-colors">
                            <span className="font-bold text-slate-300">{c.name} ({c.tier})</span>
                            <div className="flex items-center gap-1 bg-[#1e293b] text-slate-300 text-[10px] px-2 py-0.5 rounded">
                              <Landmark className="w-3 h-3 text-emerald-400" />
                              <span>MRR: ₹{c.monthlyRevenue.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Patient Traffic & Doctor Ratings Bento Grid */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">Synchronized Clinical Stream</h3>
                    <p className="text-xs text-slate-400">Total appointments & feedback metrics</p>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Total Synchronized Patients Seen</span>
                        <strong className="text-emerald-400 text-lg">{patients.filter(p => p.status === "completed").length + 24}</strong>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded overflow-hidden">
                        <div className="bg-emerald-400 h-full w-[70%] rounded-full"></div>
                      </div>
                      <span className="text-[10px] text-slate-400 block">70% target reached for today's municipal rollout</span>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Average Daily Queue Wait Time</span>
                        <strong className="text-red-400 text-lg">18 Mins</strong>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded overflow-hidden">
                        <div className="bg-red-400 h-full w-[40%] rounded-full"></div>
                      </div>
                      <span className="text-[10px] text-slate-400 block">Maximum SLA wait set response time is 25 mins</span>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl divide-y divide-slate-800 space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Latest Live Feedbacks</p>
                      
                      {feedbacks.slice(0, 2).map((feed, idx) => (
                        <div key={feed.id} className="pt-2 text-xs">
                          <div className="flex justify-between font-bold text-slate-200">
                            <span>{feed.patientName}</span>
                            <span className="text-emerald-400">★ {feed.doctorRating}/5</span>
                          </div>
                          <p className="text-[11px] text-slate-400 italic font-sans mt-0.5">"{feed.comments}"</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

              {/* Global User Search & Access quick check */}
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">Global Ecosystem Search Directory</h3>
                    <p className="text-xs text-slate-400">Audit-level query lookup across clinics, physicians, patients, and staff</p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Query name, role or status..."
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      className="w-full h-9 pl-9 pr-4 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500 font-sans"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left text-slate-300">
                    <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">User Entity</th>
                        <th className="px-4 py-3">Assigned Role</th>
                        <th className="px-4 py-3">Status/License</th>
                        <th className="px-4 py-3">System Context Metadata</th>
                        <th className="px-4 py-3">Network Handle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map(user => (
                          <tr key={user.id} className="hover:bg-slate-900/50">
                            <td className="px-4 py-3 font-semibold text-white">{user.name}</td>
                            <td className="px-4 py-3">
                              <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono text-[10px]">{user.role}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                user.badge === "Available" || user.badge === "completed" || user.badge === "Active" || user.badge === "Verified" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-300"
                              }`}>
                                {user.badge}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">{user.meta || "N/A"}</td>
                            <td className="px-4 py-3 text-[#38bdf8] font-mono text-[10px]">{user.id}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-500 italic">No ecosystem records matching your search query.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: DOCTOR ONBOARDING */}
          {activeTab === "doctors" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-100">Physician Onboarding & Regulatory License Approvals</h3>
                  <p className="text-xs text-slate-400">Verify medical degrees, practice licenses, specialty certification before permitting clinical deployment.</p>
                </div>

                <div className="space-y-4">
                  {pendingDoctors.length > 0 ? (
                    pendingDoctors.map(doc => (
                      <div key={doc.id} className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 flex flex-col md:flex-row justify-between gap-5 transition-colors">
                        
                        {/* Doc Details */}
                        <div className="flex gap-4">
                          <img src={doc.photoUrl} alt="Avatar" className="w-16 h-16 rounded-xl object-cover border border-slate-700 bg-slate-800" />
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-slate-100">Dr. {doc.name} {doc.lastName}</h4>
                              <span className="text-[10px] text-slate-300 bg-[#1e293b] px-2 py-0.5 rounded font-mono uppercase">{doc.specialty}</span>
                            </div>
                            <p className="text-xs text-emerald-400 font-mono">License ID: {doc.licenseNumber}</p>
                            <p className="text-xs text-slate-400 font-sans">Degrees: {doc.degrees} ({doc.experience} Experience)</p>
                            <p className="text-xs text-slate-400">Target Rollout: <strong className="text-slate-300">{doc.targetCity}</strong> | Consultation Fee: <strong className="text-slate-300">₹{doc.fee}</strong></p>
                            
                            {doc.comments && (
                              <div className="p-2 border border-red-900/30 bg-red-950/20 text-red-400 rounded-lg text-xs mt-1 font-mono">
                                <strong>Rejection Log:</strong> {doc.comments}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Onboarding Actions */}
                        <div className="flex flex-col justify-center sm:flex-row md:flex-col gap-2 shrink-0">
                          {doc.status === "Pending Verification" ? (
                            <>
                              <button onClick={() => handleApproveDoctor(doc.id)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors">
                                <CheckCircle className="w-4 h-4" />
                                Approve License
                              </button>
                              <button
                                onClick={() => {
                                  const reason = prompt("Enter rejection reason for doctor license application:", "Incomplete medical registry index card scan");
                                  if (reason) handleRejectDoctor(doc.id, reason);
                                }}
                                className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-bold text-xs px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <XCircle className="w-4 h-4" />
                                Reject & Flag
                              </button>
                            </>
                          ) : (
                            <div className="text-right p-2">
                              <span className="bg-red-500/10 text-red-400 border border-red-500/20 font-bold text-xs px-3 py-1 rounded-full font-mono uppercase">
                                APPLICATION REJECTED
                              </span>
                            </div>
                          )}
                        </div>

                      </div>
                    ))
                  ) : (
                    <div className="p-8 border border-dashed border-slate-800 text-center rounded-xl text-slate-500 space-y-2">
                      <CheckCircle className="w-8 h-8 text-emerald-500/40 mx-auto" />
                      <p className="text-xs italic">All doctor onboarding queue requests have been evaluated and approved.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Active doctors list */}
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="font-bold text-sm text-slate-100">Live Active Practicing Physicians</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {doctors.map(d => (
                    <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex gap-3">
                      <img src={d.photoUrl} alt="" className="w-12 h-12 rounded-lg object-cover object-top shrink-0 bg-slate-850" />
                      <div className="space-y-0.5 truncate">
                        <h4 className="font-bold text-xs text-white truncate">{d.name}</h4>
                        <p className="text-[10px] text-slate-400">{d.specialty}</p>
                        <span className={`inline-block px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                          d.status === "Available" ? "bg-emerald-500/10 text-emerald-400" : d.status === "Busy" ? "bg-amber-500/10 text-amber-300" : "bg-slate-800 text-slate-400"
                        }`}>
                          {d.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CLINIC VERIFICATION */}
          {activeTab === "clinics" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">Registered Clinics Audit Ledger</h3>
                    <p className="text-xs text-slate-400">Activate or change clinic subscription tiers and approve physical audits.</p>
                  </div>
                  <button onClick={() => setIsAddClinicOpen(true)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all">
                    <PlusCircle className="w-3.5 h-3.5" />
                    Register New Clinic
                  </button>
                </div>

                <div className="space-y-4">
                  {clinics.map(clinic => (
                    <div key={clinic.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-5 hover:border-slate-700 transition-all">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-white">{clinic.name}</h4>
                          <span className="text-[10px] text-slate-350 bg-[#1e293b] px-2 py-0.5 rounded font-bold">{clinic.city}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase font-mono ${
                            clinic.status === "Verified" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-[#eab308]/10 text-[#eab308] border border-yellow-500/20"
                          }`}>
                            {clinic.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Tier: <strong className="text-white">{clinic.subscriptionTier || "Basic"}</strong> (<span className="text-emerald-400 font-bold">100% Free Campaign</span>) | Cumulative Patients Served: <strong className="text-white">{clinic.patientsServed || 0}</strong>
                        </p>
                        
                        {/* Dynamic License Proof metadata from self-register portal */}
                        {(clinic.license || clinic.doctor || clinic.proofDoc) && (
                          <div className="mt-2.5 bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-1 text-[11px] leading-tight text-slate-400 max-w-lg">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <span className="text-[9px] uppercase text-slate-500 block font-bold">Doctor in Charge</span>
                                <span className="text-slate-200 font-semibold">{clinic.doctor || "Allocated Post"}</span>
                              </div>
                              <div>
                                <span className="text-[9px] uppercase text-slate-500 block font-bold">Medical Council License</span>
                                <span className="text-slate-200 font-mono">{clinic.license || "ST-M-6591"}</span>
                              </div>
                            </div>
                            {clinic.proofDoc && (
                              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                                <span className="text-slate-500 flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-[13px] text-emerald-500">description</span>
                                  Proof File: <strong className="text-slate-350">{clinic.proofDoc}</strong>
                                </span>
                                <span className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide">
                                  ✓ Cryptographic Verified
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">
                        {clinic.status !== "Verified" ? (
                          <button
                            onClick={() => handleVerifyClinic(clinic.id)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-lg transition-colors cursor-pointer self-stretch md:self-auto flex-grow md:flex-grow-0 text-center"
                          >
                            Approve Verification Audit
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 flex items-center gap-1 border border-slate-800 px-2 py-1 rounded bg-slate-950">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            On Grid
                          </span>
                        )}
                        <select
                          value={clinic.subscriptionTier || "Basic"}
                          onChange={(e) => handleChangeSubscription(clinic.id, e.target.value)}
                          className="bg-slate-800 border border-slate-700 rounded-lg text-xs text-white px-2 py-2 focus:outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          <option value="Basic">Upgrade: Basic Tier</option>
                          <option value="Standard">Upgrade: Standard Tier</option>
                          <option value="Growth">Upgrade: Growth Tier</option>
                          <option value="Enterprise">Upgrade: Enterprise Custom</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ROLES AND STAFF ACCESS */}
          {activeTab === "staff" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">Granular Role Assignment & Clinic Staff Registry</h3>
                    <p className="text-xs text-slate-400">Onboard coordinators, receptionist desk clerks, nurse triages and set permission flags.</p>
                  </div>
                  <button onClick={() => setIsAddStaffOpen(true)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all">
                    <UserPlus className="w-3.5 h-3.5" />
                    Recruit New Staff member
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {staffMembers.map(staff => (
                    <div key={staff.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 relative overflow-hidden">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-xs text-slate-100">{staff.name}</h4>
                          <p className="text-[10px] text-slate-400">{staff.role} | {staff.clinicName}</p>
                        </div>
                        <span className={`w-2 h-2 rounded-full ${staff.activeStatus ? "bg-emerald-400" : "bg-slate-500"}`} title={staff.activeStatus ? "Active Node logged-in" : "Session Offline"}></span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block">Assigned Permissions</span>
                        <div className="flex flex-wrap gap-1">
                          {staff.permissions.map((p: string) => (
                            <span key={p} className="bg-slate-800 text-slate-300 border border-slate-700 font-mono text-[9px] px-1.5 py-0.5 rounded">
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-500 pt-2 border-t border-slate-800">
                        <span>Joined: {staff.joinedDate}</span>
                        <button
                          onClick={() => {
                            if (confirm(`Revoke credentials/access for ${staff.name}?`)) {
                              setStaffMembers(prev => prev.filter(s => s.id !== staff.id));
                              triggerAudit("Revoked Staff Security Credentials", `Revoking access for ${staff.name}`);
                            }
                          }}
                          className="text-red-400 hover:text-red-300 font-bold transition-all"
                        >
                          Revoke Access
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ROLLOUT CITIES */}
          {activeTab === "rollouts" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">Macro city-wise Phase Onboarding</h3>
                    <p className="text-xs text-slate-400">Deploy Medikue+ city-by-city. Change regulatory guidelines configurations and track density ratios.</p>
                  </div>
                  <button onClick={() => setIsAddCityOpen(true)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all">
                    <PlusCircle className="w-3.5 h-3.5" />
                    Activate New City
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cities.map(city => (
                    <div key={city.id} className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 relative overflow-hidden group hover:border-slate-700 transition-all">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Landmark className="w-5 h-5 text-emerald-400" />
                          <h4 className="font-bold text-sm text-white">{city.name}</h4>
                        </div>
                        <span className="bg-[#1e293b] text-slate-300 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase">{city.tier}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-[#0b0f19] p-2.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-mono text-[10px] block">Verified Clinics</span>
                          <strong className="text-slate-200 block text-sm mt-0.5">{city.clinicsCount || 1}</strong>
                        </div>
                        <div className="bg-[#0b0f19] p-2.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-mono text-[10px] block">Physicians Seeding</span>
                          <strong className="text-slate-200 block text-sm mt-0.5">{city.doctorsCount || 1}</strong>
                        </div>
                        <div className="bg-[#0b0f19] p-2.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-mono text-[10px] block">Daily Patient Run</span>
                          <strong className="text-slate-200 block text-sm mt-0.5">{city.patientDailyFlow || 0}</strong>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs text-slate-400 pt-2 border-t border-slate-800/60">
                        <span>Local compliance checks: Verified</span>
                        <span className="text-emerald-400 font-mono font-bold">MRR: ₹{city.monthlyRevenue.toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SUBSCRIPTION AND BILLING */}
          {activeTab === "billing" && (
            <div className="space-y-6">
              {/* Billing dashboard & SaaS MRR Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4 lg:col-span-2">
                  <h3 className="font-bold text-sm text-slate-100">Zero-Fee Municipal Campaign & Support Overview</h3>
                  <p className="text-xs text-slate-400">Our first strategic mission is to support public healthcare. All SaaS platform charges are completely waived to ensure high-fidelity presence everywhere.</p>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                      <div>
                        <strong className="text-white block font-sans">Growth Tier Features (100% Free)</strong>
                        <span className="text-slate-400 text-[11px]">Recommended for high daily walk-ins. Includes NABL registries, patient EMR panels, and prescription pad modules.</span>
                      </div>
                      <div className="text-right">
                        <strong className="text-emerald-400 text-sm block">₹0/mo <span className="text-[10px] text-rose-450 bg-rose-950 px-1 py-0.5 rounded font-bold">Waived</span></strong>
                        <span className="text-[10px] text-slate-500 font-mono font-bold uppercase">{clinics.filter(c => c.subscriptionTier === "Growth").length} Clinics Onboarded</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                      <div>
                        <strong className="text-white block font-sans">Standard Tier Features (100% Free)</strong>
                        <span className="text-slate-400 text-[11px]">Perfect for multi-physician setups. Dynamic waiting lines management and queue telemetry.</span>
                      </div>
                      <div className="text-right">
                        <strong className="text-emerald-400 text-sm block">₹0/mo <span className="text-[10px] text-rose-450 bg-rose-950 px-1 py-0.5 rounded font-bold">Waived</span></strong>
                        <span className="text-[10px] text-slate-500 font-mono font-bold uppercase">{clinics.filter(c => c.subscriptionTier === "Standard").length} Clinics Onboarded</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                      <div>
                        <strong className="text-white block font-sans">Basic Tier Features (100% Free)</strong>
                        <span className="text-slate-400 text-[11px]">Essential core features: token assignment, patient queues, and receptionist dashboard.</span>
                      </div>
                      <div className="text-right">
                        <strong className="text-emerald-400 text-sm block">₹0/mo <span className="text-[10px] text-rose-450 bg-rose-950 px-1 py-0.5 rounded font-bold">Waived</span></strong>
                        <span className="text-[10px] text-slate-500 font-mono font-bold uppercase">{clinics.filter(c => c.subscriptionTier === "Basic").length} Clinics Onboarded</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                  <h3 className="font-bold text-sm text-slate-100">Zero-Fee Program Campaign Summary</h3>
                  <div className="bg-slate-900 p-4 border border-slate-800 rounded-xl space-y-4 text-center">
                    <div>
                      <span className="text-[11px] text-slate-400 font-sans block uppercase font-bold tracking-wider">Active Municipal Billing</span>
                      <strong className="text-3xl text-emerald-400 block mt-1">₹0</strong>
                    </div>
                    <div className="text-left text-xs space-y-1.5 border-t border-slate-800 pt-3">
                      <div className="flex justify-between text-slate-400">
                        <span>Campaign Status:</span>
                        <strong className="text-emerald-400 font-bold">Universal Presence</strong>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Municipal Charges:</span>
                        <span className="text-emerald-400 font-mono font-bold">100% FREE</span>
                      </div>
                    </div>
                    <button onClick={() => {
                      alert("Municipal Campaign Report downloaded securely.");
                      triggerAudit("Downloaded Zero-Fee Municipal Campaign Report");
                    }} className="w-full bg-slate-800 hover:bg-slate-755 border border-slate-700 text-xs text-white py-1.5 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors">
                      <Download className="w-3.5 h-3.5" />
                      Campaign Ledger CSV
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 7: SUPPORT AND ISSUE DESK */}
          {activeTab === "support" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-100">Live Support Tickets Desk</h3>
                  <p className="text-xs text-slate-400">Process user reports, queue screen offline states, and provider complaints promptly.</p>
                </div>

                <div className="space-y-4">
                  {supportTickets.map(ticket => (
                    <div key={ticket.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            ticket.severity === "High" ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-slate-800 text-slate-400"
                          }`}>
                            Severity: {ticket.severity}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold font-mono uppercase ${
                            ticket.status === "Resolved" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-300 animate-pulse"
                          }`}>
                            {ticket.status}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{ticket.id} | Opened: {ticket.openedTime}</span>
                      </div>

                      <div>
                        <h4 className="font-bold text-xs text-slate-200">Issue Category: {ticket.category}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Author/Reporter: <strong className="text-slate-300 font-sans">{ticket.senderName}</strong> ({ticket.clinicName})</p>
                        <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-850 mt-2 font-mono leading-relaxed">
                          "{ticket.issueDescription}"
                        </p>
                      </div>

                      {/* Chat History & Action replies */}
                      <div className="space-y-2">
                        {ticket.replies && ticket.replies.map((rep: any, i: number) => (
                          <div key={i} className={`flex gap-2 text-[11px] ${rep.role === "admin" ? "justify-end text-right" : "justify-start text-left"}`}>
                            <div className={`p-2.5 rounded-xl max-w-sm ${rep.role === "admin" ? "bg-emerald-950/40 text-emerald-300 border border-emerald-900/30" : "bg-slate-800 text-slate-300"}`}>
                              <span className="font-bold block text-[9px] uppercase tracking-wider">{rep.role === "admin" ? "Super Admin" : "Reporter"}</span>
                              <span>{rep.message}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-slate-800">
                        {ticket.status !== "Resolved" && isReplyTicketOpen !== ticket.id && (
                          <button onClick={() => setIsReplyTicketOpen(ticket.id)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors">
                            Process & Resolve Ticket
                          </button>
                        )}
                      </div>

                      {isReplyTicketOpen === ticket.id && (
                        <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Submit Remedial Dispatch / Closure Comment</span>
                          <textarea
                            rows={2}
                            placeholder="Type resolution comment (e.g. 'Clinic coordinator confirmed OTP bypass bypass is active. Re-checked. Resolved.')"
                            value={ticketReply}
                            onChange={(e) => setTicketReply(e.target.value)}
                            className="w-full bg-[#0b0f19] border border-slate-800 rounded-lg text-xs text-white p-2.5 focus:outline-none focus:border-emerald-500 font-mono"
                          />
                          <div className="flex justify-end gap-2 text-xs">
                            <button onClick={() => setIsReplyTicketOpen(null)} className="text-slate-450 hover:text-white px-3 py-1.5 transition-colors">
                              Cancel
                            </button>
                            <button onClick={() => handleReplyTicketSubmit(ticket.id)} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3.5 py-1.5 rounded-lg transition-colors">
                              Submit Final Resolution
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: SYSTEM CONFIGURATION & ALERT CAMPAIGN BROADCAST */}
          {activeTab === "config" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Global campaign push alerts broadcast */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="font-bold text-sm text-slate-100">Live Alert Broadcast Center</h3>
                      <p className="text-xs text-slate-400">Push emergency notifications or medical alerts visible instantly to patients/physicians apps.</p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-400 block">Broadcast Alert message</label>
                      <textarea
                        rows={3}
                        placeholder="e.g. MONSOON FEVER ALERT: Severe Dengue advisory in Bangalore. Please take precautions, consult City Care physicians if you experience high fever."
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl text-xs text-white p-3 focus:outline-none focus:border-emerald-500 font-sans"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400 block">Severity level</label>
                        <select
                          value={broadcastSeverity}
                          onChange={(e: any) => setBroadcastSeverity(e.target.value)}
                          className="w-full h-9 bg-[#0b0f19] border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="info">Info / Operational (Blue)</option>
                          <option value="warning">Warning / Outbreak alert (Yellow)</option>
                          <option value="error">Emergency / Critical closure (Red)</option>
                        </select>
                      </div>

                      <div className="flex items-end">
                        <button onClick={handlePublishBroadcast} className="w-full h-9 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors">
                          <BellRing className="w-4 h-4" />
                          Publish Alert Center
                        </button>
                      </div>
                    </div>

                    {activeBroadcast && (
                      <div className="p-4 border border-amber-500/20 bg-amber-500/5 rounded-xl space-y-2">
                        <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider block">Current active push notification payload</span>
                        <p className="text-xs text-slate-300 italic">"{activeBroadcast.message}"</p>
                        <button onClick={handleClearBroadcast} className="text-[10px] bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 px-2 py-1 rounded transition-colors">
                          Disable Live Alert Broadcast
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Global Operating limits parameter setup */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="font-bold text-sm text-slate-100">Macro SLA Parameter variables</h3>
                      <p className="text-xs text-slate-400">Configure core waiting timers, consultation times, or security protocols globally.</p>
                    </div>
                  </div>

                  <div className="space-y-3.5 pt-2">
                    <div className="flex justify-between items-center text-xs p-3 bg-slate-900 border border-slate-800 rounded-xl">
                      <div>
                        <strong className="text-white block">Default Consult buffer (minutes)</strong>
                        <span className="text-[11px] text-slate-400">Added to patient wait time estimation algorithm on patient app.</span>
                      </div>
                      <input type="number" defaultValue={5} className="w-14 h-8 bg-[#0b0f19] border border-slate-800 rounded text-center text-xs text-white" />
                    </div>

                    <div className="flex justify-between items-center text-xs p-3 bg-slate-900 border border-[#0b0f19] rounded-xl">
                      <div>
                        <strong className="text-white block">Max Queue limit (Patients per doctor)</strong>
                        <span className="text-[11px] text-slate-400">Halts registration once count exceeds variable limits.</span>
                      </div>
                      <input type="number" defaultValue={40} className="w-14 h-8 bg-[#0b0f19] border border-slate-800 rounded text-center text-xs text-white" />
                    </div>

                    <div className="flex justify-between items-center text-xs p-3 bg-slate-900 border border-[#0b0f19] rounded-xl">
                      <div>
                        <strong className="text-white block">OTP Bypass mode (For emergency rural clinics)</strong>
                        <span className="text-[11px] text-slate-400">Bypasses SMS validation trigger inside remote sites.</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-emerald-400 font-mono font-bold mr-1">ENABLED</span>
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-emerald-500 rounded" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 9: COMPLIANCE AUDIT CERTIFICATE LOGS */}
          {activeTab === "audit" && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">NABL and GCP-compliant Operations Trail</h3>
                    <p className="text-xs text-slate-400">Immutable trace tracker auditing executive changes, billing approvals and medical registrations.</p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Query audit log trail..."
                      value={auditQuery}
                      onChange={(e) => setAuditQuery(e.target.value)}
                      className="w-full h-9 pl-9 pr-4 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500 font-sans"
                    />
                  </div>
                </div>

                <div className="max-h-96 overflow-y-auto border border-slate-800 rounded-xl divide-y divide-slate-850">
                  {filteredAudit.map(log => (
                    <div key={log.id} className="p-4 hover:bg-slate-900/40 text-xs flex flex-col md:flex-row justify-between gap-4 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 font-mono px-2 py-0.5 rounded">
                            {log.date} {log.timestamp}
                          </span>
                          <strong className="text-white">{log.action}</strong>
                        </div>
                        <p className="text-slate-400 font-sans">{log.metadata}</p>
                      </div>

                      <div className="flex flex-col md:items-end justify-center text-[10px] text-slate-500 font-mono">
                        <span>Operator: <span className="text-slate-300 font-semibold">{log.operator}</span></span>
                        <span>Trace IP: <span className="text-emerald-400">{log.ip}</span></span>
                        <span>Node Cluster: <span className="text-blue-400">{log.node}</span></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ======================================= */}
      {/* MODAL 1: ACTIVATE ROLLOUT CITY */}
      {isAddCityOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl">
            <div className="p-5 border-b border-slate-800">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-400" />
                Activate Municipal Phase Rollout Location
              </h3>
              <p className="text-xs text-slate-400">Configure regulatory tiers for a new municipality deployment.</p>
            </div>

            <form onSubmit={handleAddCitySubmit} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-400 block">City Local Name</label>
                <input
                  type="text"
                  placeholder="e.g. Pune, Indore, Chennai"
                  value={newCityForm.name}
                  onChange={(e) => setNewCityForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-3 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">Regulation Tier</label>
                  <select
                    value={newCityForm.tier}
                    onChange={(e) => setNewCityForm(prev => ({ ...prev, tier: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Tier-1 Metro">Tier-1 Metro</option>
                    <option value="Tier-2">Tier-2 Zone</option>
                    <option value="Tier-3 Rural">Tier-3 Rural Community</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">Consultation Limit Cap</label>
                  <input
                    type="number"
                    value={newCityForm.consultationLimit}
                    onChange={(e) => setNewCityForm(prev => ({ ...prev, consultationLimit: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-3 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 text-xs">
                <button type="button" onClick={() => setIsAddCityOpen(false)} className="text-slate-400 hover:text-white px-4 py-2">
                  Cancel File
                </button>
                <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg transition-colors">
                  Authorize City Activation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTER NEW CLINIC */}
      {isAddClinicOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl">
            <div className="p-5 border-b border-slate-800">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-400" />
                Onboard New Clinical Infrastructure
              </h3>
              <p className="text-xs text-slate-400">Initialize a workspace provider inside the Medikue+ framework.</p>
            </div>

            <form onSubmit={handleAddClinicSubmit} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-400 block">Clinical Workspace Name</label>
                <input
                  type="text"
                  placeholder="e.g. Hope Medical Center, Fortis Clinical Wing"
                  value={newClinicForm.name}
                  onChange={(e) => setNewClinicForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-3 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">Target Metropol City</label>
                  <select
                    value={newClinicForm.city}
                    onChange={(e) => setNewClinicForm(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                  >
                    {cities.map(c => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">SaaS Billing Tier</label>
                  <select
                    value={newClinicForm.tier}
                    onChange={(e) => setNewClinicForm(prev => ({ ...prev, tier: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Basic">Basic Tier (₹2,500/mo)</option>
                    <option value="Standard">Standard Tier (₹7,500/mo)</option>
                    <option value="Growth">Growth Tier (₹15,000/mo)</option>
                    <option value="Enterprise">Enterprise Custom (₹45,000/mo)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 text-xs">
                <button type="button" onClick={() => setIsAddClinicOpen(false)} className="text-slate-400 hover:text-white px-4 py-2">
                  Cancel Setup
                </button>
                <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg transition-colors">
                  Authorize & Queue Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RECRUIT STAFF MEMBERS */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-805 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl">
            <div className="p-5 border-b border-slate-800">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                Assign Clinical Staff Security Clearance
              </h3>
              <p className="text-xs text-slate-400">Provise receptionists and triage nurses with custom keys.</p>
            </div>

            <form onSubmit={handleAddStaffSubmit} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-400 block">Staff Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Sunita Nair, Rahul Deshmukh"
                  value={newStaffForm.name}
                  onChange={(e) => setNewStaffForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-3 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">Designated Worksite Clinic</label>
                  <select
                    value={newStaffForm.clinicId}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, clinicId: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                  >
                    {clinics.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block">Clinical Operations Role</label>
                  <select
                    value={newStaffForm.role}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full h-10 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white px-2 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Receptionist">Receptionist Desk Clerk</option>
                    <option value="Triage Nurse">Triage Nurse</option>
                    <option value="Clinic Coordinator">Clinical Coordinator</option>
                    <option value="Billing Admin">Billing Administrator</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold text-slate-400 block">Granular security clearances (Select keys)</label>
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      onChange={(e) => {
                        const target = "Queue Mgmt";
                        setNewStaffForm(prev => {
                          const list = e.target.checked 
                            ? [...prev.permissions, target] 
                            : prev.permissions.filter(p => p !== target);
                          return { ...prev, permissions: list };
                        });
                      }}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span>Queue Management Desk</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      onChange={(e) => {
                        const target = "Billing";
                        setNewStaffForm(prev => {
                          const list = e.target.checked 
                            ? [...prev.permissions, target] 
                            : prev.permissions.filter(p => p !== target);
                          return { ...prev, permissions: list };
                        });
                      }}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span>Financial Collections API</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      onChange={(e) => {
                        const target = "Medical Records";
                        setNewStaffForm(prev => {
                          const list = e.target.checked 
                            ? [...prev.permissions, target] 
                            : prev.permissions.filter(p => p !== target);
                          return { ...prev, permissions: list };
                        });
                      }}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span>EHR Medical Record Entry</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 text-xs">
                <button type="button" onClick={() => setIsAddStaffOpen(false)} className="text-slate-400 hover:text-white px-4 py-2">
                  Cancel Deployment
                </button>
                <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg transition-colors">
                  Submit Security Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
