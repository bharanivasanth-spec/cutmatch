"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Film, User, Clapperboard, Mail, Lock, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [isSignup, setIsSignup] = useState(true);
  const [role, setRole] = useState<"client" | "editor">("client");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;

        if (data.user) {
          await supabase.from("profiles").upsert({
            id: data.user.id,
            email,
            full_name: fullName,
            role,
          });
          localStorage.setItem("cutmatch_role", role);
          router.push(role === "editor" ? "/dashboard" : "/");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;

        if (data.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

          const userRole = profile?.role || "client";
          localStorage.setItem("cutmatch_role", userRole);
          router.push(userRole === "editor" ? "/dashboard" : "/");
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-5 text-slate-900">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 font-bold text-xl tracking-tight">
            <Film className="h-6 w-6 text-slate-900" />
            CutMatch
          </div>
          <p className="text-sm text-slate-500">
            {isSignup ? "Create your account to get started" : "Welcome back! Sign in to continue"}
          </p>
        </div>

        {/* Toggle Signup / Login */}
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setIsSignup(true)}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              isSignup ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => setIsSignup(false)}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              !isSignup ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Login
          </button>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignup && (
            <>
              {/* Role Selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Neenga yaaru? (Select your role)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("client")}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                      role === "client"
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <User className="h-5 w-5" />
                    <span className="text-xs font-bold">Client</span>
                    <span className="text-[10px] opacity-80">Need video editing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("editor")}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                      role === "editor"
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Clapperboard className="h-5 w-5" />
                    <span className="text-xs font-bold">Editor / Agency</span>
                    <span className="text-[10px] opacity-80">Want editing work</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Eg. Karthik Raja"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60"
          >
            {loading ? "Please wait..." : isSignup ? "Create Account" : "Login"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}