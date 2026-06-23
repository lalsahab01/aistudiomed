import React, { useState } from "react";
import { googleSignIn } from "../firebase";
import { useClinic } from "../context/ClinicContext";
import MediKueLogo from "./MediKueLogo";

interface LoginScreenProps {
  onLoginSuccess: (role: string) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const { enterSandbox } = useClinic();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        // Successful live login
        // On success, our context automatically sets user & clinic state
        onLoginSuccess("check-db");
      }
    } catch (err: any) {
      console.error("Sign in error:", err);
      setError(err.message || "Failed to sign in with Google. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxLaunch = () => {
    sessionStorage.setItem("medikue_sandbox_mode", "true");
    enterSandbox();
    onLoginSuccess("superadmin"); // Sandbox defaults to SuperAdmin view so the user can see everything!
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-[#f4f7f5] text-[#1e293b] font-sans p-6 relative overflow-hidden">
      {/* Background ambient accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#34d399]/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#006c46]/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Main card */}
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-8 shadow-xl relative z-10 transition-all duration-300 hover:shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <MediKueLogo size="lg" className="mb-4" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-2">
            Medikue+
          </h1>
          <p className="text-sm text-slate-500 font-medium max-w-xs mt-1">
            Clinic Queue Management & Hospital Operations Operating System
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-55/80 border border-red-200/50 text-red-600 text-xs flex items-center gap-2.5 font-medium">
            <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Live Google Sign-In Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl shadow transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed text-sm active:scale-[0.98]"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            <span>{loading ? "Authenticating..." : "Sign in with Google"}</span>
          </button>

          <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200/80"></div>
            </div>
            <span className="relative bg-white px-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              or test instantly
            </span>
          </div>

          {/* Sandbox Launch Button */}
          <button
            onClick={handleSandboxLaunch}
            className="w-full flex items-center justify-center gap-2 bg-[#006c46] hover:bg-[#005234] text-white font-semibold py-3 px-4 rounded-xl shadow-sm transition-all duration-150 text-sm active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">science</span>
            <span>Launch Live Demo Sandbox</span>
          </button>
        </div>

        <div className="mt-8 text-center text-xs text-slate-400 font-medium">
          <p>Locked securely with Zero-Trust Multi-Clinic Encrypt.</p>
          <p className="mt-1">Production URL mapping supports active router paths.</p>
        </div>
      </div>

      {/* Production footer */}
      <div className="mt-8 text-center text-[11px] text-slate-400/80 font-semibold z-10">
        &copy; 2026 Medikue+ OS Inc. All rights reserved. Registered under PMF v2.5.
      </div>
    </div>
  );
}
