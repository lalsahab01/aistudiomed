/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface RoleSelectorProps {
  currentRole: "patient" | "staff" | "doctor" | "superadmin" | "register-clinic";
  onChangeRole: (role: "patient" | "staff" | "doctor" | "superadmin" | "register-clinic") => void;
  onResetState: () => void;
  onSimulateTick: () => void;
  waitingCount: number;
  revenue: number;
  onOpenGoogleHub: () => void;
}

export default function RoleSelector({
  currentRole,
  onChangeRole,
  onResetState,
  onSimulateTick,
  waitingCount,
  revenue,
  onOpenGoogleHub
}: RoleSelectorProps) {
  return (
    <div className="bg-[#1e293b] text-white px-4 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2 text-sm z-50 shrink-0 border-b border-slate-700">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[#34d399] select-none">local_hospital</span>
        <span className="font-bold tracking-tight text-white font-sans text-base">Medikue+ Live Demo Panel</span>
        <span className="bg-slate-750 text-slate-300 text-[11px] px-2.5 py-0.5 rounded-full font-mono font-bold border border-slate-700">
          Synced State Engine
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-slate-400 text-xs hidden lg:inline">Active Canvas View:</span>
        <div className="inline-flex bg-slate-800 rounded-lg p-1 border border-slate-700">
          <button
            onClick={() => onChangeRole("patient")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              currentRole === "patient"
                ? "bg-[#006c46] text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">person</span>
            Patient App
          </button>
          <button
            onClick={() => onChangeRole("staff")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              currentRole === "staff"
                ? "bg-[#006c46] text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">desk</span>
            Clinic Staff
          </button>
          <button
            onClick={() => onChangeRole("doctor")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              currentRole === "doctor"
                ? "bg-[#006c46] text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">stethoscope</span>
            Doctor App
          </button>
          <button
            onClick={() => onChangeRole("superadmin")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              currentRole === "superadmin"
                ? "bg-emerald-600 border border-emerald-500 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">shield</span>
            Super Admin
          </button>
          <button
            onClick={() => onChangeRole("register-clinic")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
              currentRole === "register-clinic"
                ? "bg-amber-600 border border-amber-500 text-white shadow-sm animate-pulse"
                : "text-amber-400 hover:text-amber-300"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">add_business</span>
            Self-Register Clinic
          </button>
        </div>

        <div className="h-6 w-px bg-slate-700 mx-1 hidden md:block"></div>

        <div className="flex items-center gap-3">
          <div className="text-xs font-medium text-slate-300 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Queue: <strong className="text-white">{waitingCount}</strong>
          </div>
          <div className="text-xs font-medium text-slate-300">
            Revenue: <strong className="text-emerald-400">₹{revenue.toLocaleString()}</strong>
          </div>

          <button
            onClick={onSimulateTick}
            title="Simulate random live updates / walk-in patients joining"
            className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs px-2.5 py-1 rounded flex items-center gap-1 transition-colors text-slate-300 active:scale-95"
          >
            <span className="material-symbols-outlined text-[14px] animate-spin">autorenew</span>
            Add Patient Tick
          </button>

          <button
            onClick={onOpenGoogleHub}
            className="bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 text-xs px-2.5 py-1 rounded flex items-center gap-1.5 transition-all text-white font-bold cursor-pointer active:scale-95 shadow-sm"
            title="Google Workspace Sheet, Calendar, Drive & Contacts Integrations"
          >
            <span className="material-symbols-outlined text-[14px]">sync</span>
            <span>Google Sync</span>
          </button>
          
          <button
            onClick={onResetState}
            title="Reset system simulated queues to initial specs"
            className="hover:bg-red-900/40 text-red-400 border border-red-900/60 text-xs px-2 py-1 rounded transition-colors active:scale-95"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
