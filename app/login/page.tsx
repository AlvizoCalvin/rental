"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Demo credentials check
    if (email === "admin" && password === "admin123") {
      router.push("/dashboard");
      return;
    }

    // Fallback to Supabase auth for real users
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client not initialized.");
      setLoading(false);
      return;
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      setError("Invalid credentials. Use admin / admin123");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="min-h-screen flex font-body bg-white overflow-hidden">
      {/* Left Pane: Branding & Hero Image */}
      <div className="hidden lg:flex w-[55%] relative flex-col justify-between p-12 text-white">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="/login-bg.png"
            alt="Luxury Car Background"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a1e5e]/80 via-[#06113b]/60 to-transparent"></div>
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#0a23a0] shadow-xl">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              directions_car
            </span>
          </div>
          <span className="font-headline font-extrabold text-2xl tracking-tight">The Executive Fleet</span>
        </div>

        {/* Hero Text */}
        <div className="relative z-10 max-w-xl">
          <h1 className="font-headline text-6xl font-extrabold leading-[1.1] mb-6 tracking-tight">
            The Architectural Fleet Management Portal.
          </h1>
          <p className="text-xl text-blue-100/80 font-medium leading-relaxed max-w-lg">
            Effortless control over your logistics and premium car rental services. Sophisticated data management meets editorial design.
          </p>
        </div>

        {/* Trust Batch */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex -space-x-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-10 h-10 rounded-full border-2 border-[#0a1e5e] overflow-hidden bg-gray-200 shadow-lg">
                <img src={`https://i.pravatar.cc/100?u=${i + 10}`} alt="User" />
              </div>
            ))}
          </div>
          <p className="text-sm font-semibold text-blue-100/60">
            Trusted by 200+ fleet managers globally
          </p>
        </div>
      </div>

      {/* Right Pane: Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-[#fdfdff] relative">
        <div className="w-full max-w-[400px]">
          {/* Header */}
          <div className="mb-8">
            <h2 className="font-headline text-3xl font-bold text-[#1f2937] mb-2 tracking-tight">
              Admin Portal
            </h2>
            <p className="text-[#6b7280] text-sm font-normal">
              Sign in to manage your premium fleet operations.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="text-xs font-semibold text-[#4b5563] block mb-1.5 px-0.5">
                User
              </label>
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1d4ed8] transition-colors text-[18px]">
                  mail
                </span>
                <input
                  type="text"
                  placeholder="admin"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#f3f4f6] hover:bg-[#e5e7eb] border-2 border-transparent focus:bg-white focus:border-[#1d4ed8]/30 rounded-lg py-3 pl-11 pr-4 focus:ring-4 focus:ring-[#1d4ed8]/10 outline-none transition-all font-normal text-sm text-[#111827] placeholder:text-[#9ca3af]"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5 px-0.5">
                <label className="text-xs font-semibold text-[#4b5563]">
                  Password
                </label>
                <button type="button" className="text-xs font-semibold text-[#1d3eba] hover:text-[#1e3a8a] transition-colors tracking-tight">
                  Forgot password?
                </button>
              </div>
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1d4ed8] transition-colors text-[18px]">
                  lock
                </span>
                <input
                  type="password"
                  placeholder="admin123"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#f3f4f6] hover:bg-[#e5e7eb] border-2 border-transparent focus:bg-white focus:border-[#1d4ed8]/30 rounded-lg py-3 pl-11 pr-4 focus:ring-4 focus:ring-[#1d4ed8]/10 outline-none transition-all font-normal text-sm text-[#111827] placeholder:text-[#9ca3af] tracking-widest"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-0.5 mt-5 border-b border-transparent pb-1">
              <input
                type="checkbox"
                id="remember"
                className="w-3.5 h-3.5 rounded-sm border-gray-300 text-[#1d4ed8] focus:ring-[#1d4ed8]/20"
              />
              <label htmlFor="remember" className="text-[13px] text-[#4b5563]">
                Keep me signed in for 30 days
              </label>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-1 mt-4">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <p className="text-xs font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#1d3eba] hover:bg-[#1e3a8a] text-white font-medium flex items-center justify-center gap-2 py-3 rounded-lg shadow-sm hover:shadow transition-all active:scale-[0.98] disabled:opacity-70 text-sm tracking-wide"
            >
              {loading ? "Signing In..." : "Secure Access"}
              {!loading && <span className="material-symbols-outlined text-[16px]">arrow_forward</span>}
            </button>
          </form>

          {/* Footer Info */}
          <div className="mt-12 pt-8 text-center space-y-4">
            <p className="text-xs text-[#6b7280]">
              Restricted Access. Authorized personnel only.
            </p>
            <div className="flex justify-center gap-4 text-xs text-[#9ca3af]">
              <a href="#" className="hover:text-gray-900 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-gray-900 transition-colors">Security Standards</a>
              <a href="#" className="hover:text-gray-900 transition-colors">Contact Support</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
