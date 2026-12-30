"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Star,
  Clock,
  Film,
  CheckCircle2,
  Globe,
  Building2,
  User,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";

interface Editor {
  id: string;
  name: string;
  editor_type: string;
  specialty: string;
  languages: string;
  base_rate_inr: number;
  rating: number;
  delivery_hours: number;
  verified: boolean;
  availability_status?: "open" | "working" | "busy";
  active_projects_count?: number;
  estimated_free_in_hours?: number;
}

const FALLBACK_EDITORS: Editor[] = [
  {
    id: "1",
    name: "Karthik Raja",
    editor_type: "Freelancer",
    specialty: "Reels & Fast Hooks",
    languages: "Tamil, English",
    base_rate_inr: 500,
    rating: 4.9,
    delivery_hours: 48,
    verified: true,
    availability_status: "open",
    active_projects_count: 0,
    estimated_free_in_hours: 0,
  },
  {
    id: "2",
    name: "FrameCraft Studio",
    editor_type: "Agency",
    specialty: "YouTube & Podcasts",
    languages: "English, Tamil, Hindi",
    base_rate_inr: 1200,
    rating: 4.8,
    delivery_hours: 48,
    verified: true,
    availability_status: "working",
    active_projects_count: 2,
    estimated_free_in_hours: 6,
  },
  {
    id: "3",
    name: "Priya Menon",
    editor_type: "Freelancer",
    specialty: "Ads & Motion Graphics",
    languages: "English, Malayalam",
    base_rate_inr: 1500,
    rating: 4.9,
    delivery_hours: 72,
    verified: true,
    availability_status: "busy",
    active_projects_count: 5,
    estimated_free_in_hours: 24,
  },
];

export default function CutMatchHome() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [editors, setEditors] = useState<Editor[]>(FALLBACK_EDITORS);
  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("All");

  useEffect(() => {
    async function checkUserAndLoad() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      setCheckingAuth(false);

      const { data, error } = await supabase.from("editors").select("*");
      if (!error && data && data.length > 0) {
        setEditors(data as Editor[]);
      }
    }
    checkUserAndLoad();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("cutmatch_role");
    router.replace("/login");
  };

  const filteredEditors = editors.filter((editor) => {
    const matchesType =
      selectedFilter === "All" || editor.editor_type === selectedFilter;
    const status = editor.availability_status || "open";
    const matchesAvailability =
      availabilityFilter === "All" ||
      (availabilityFilter === "Open" && status === "open") ||
      (availabilityFilter === "Working" && status === "working") ||
      (availabilityFilter === "Busy" && status === "busy");
    return matchesType && matchesAvailability;
  });

  const toggleEditorStatus = async (editorId: string) => {
    const nextStatusMap: Record<
      string,
      { status: "open" | "working" | "busy"; eta: number; count: number }
    > = {
      open: { status: "working", eta: 6, count: 1 },
      working: { status: "busy", eta: 24, count: 4 },
      busy: { status: "open", eta: 0, count: 0 },
    };

    const current = editors.find((e) => e.id === editorId);
    const currentStatus = current?.availability_status || "open";
    const next = nextStatusMap[currentStatus];

    setEditors((prev) =>
      prev.map((ed) =>
        ed.id === editorId
          ? {
              ...ed,
              availability_status: next.status,
              estimated_free_in_hours: next.eta,
              active_projects_count: next.count,
            }
          : ed
      )
    );

    await supabase
      .from("editors")
      .update({
        availability_status: next.status,
        estimated_free_in_hours: next.eta,
        active_projects_count: next.count,
      })
      .eq("id", editorId);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm font-medium text-slate-500">
        Loading CutMatch...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <Film className="h-5 w-5 text-slate-900" />
            CutMatch
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Escrow Protected
            </span>
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Dashboard
            </Link>
            <Link
              href="/order"
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              Start Order
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Verified Video Editors, Real-Time Availability
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Starts at <strong>₹500</strong> for basic edits. See who is{" "}
            <strong className="text-emerald-700">Open to Work</strong> or currently{" "}
            <strong className="text-amber-700">In Progress</strong> with live queue wait times before you order.
          </p>
        </section>

        {/* Filters */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["All", "Freelancer", "Agency"].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedFilter(type)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    selectedFilter === type
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {type === "Agency" ? (
                    <Building2 className="h-3.5 w-3.5" />
                  ) : type === "Freelancer" ? (
                    <User className="h-3.5 w-3.5" />
                  ) : null}
                  {type}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { key: "All", label: "All Status" },
                { key: "Open", label: "🟢 Open to Work" },
                { key: "Working", label: "🟡 In Progress" },
                { key: "Busy", label: "🔴 Busy (Bulk)" },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => setAvailabilityFilter(st.key)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    availabilityFilter === st.key
                      ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Editor Cards */}
          <div className="grid gap-5 md:grid-cols-3">
            {filteredEditors.map((editor) => {
              const status = editor.availability_status || "open";
              const activeCount = editor.active_projects_count || 0;
              const freeInHrs = editor.estimated_free_in_hours || 0;

              return (
                <div
                  key={editor.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                          {editor.name}
                          {editor.verified && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {editor.editor_type} · {editor.specialty}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {editor.rating}
                      </span>
                    </div>

                    {/* Live Availability Status Badge */}
                    <div className="flex flex-wrap items-center gap-2">
                      {status === "open" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Open to Work · Starts Now
                        </span>
                      ) : status === "working" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 border border-amber-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          In Progress ({activeCount}) · Free in ~{freeInHrs || 6} hrs
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 border border-rose-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          Busy (Bulk) · Next slot in ~{freeInHrs || 24} hrs
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleEditorStatus(editor.id)}
                        className="text-[10px] font-semibold text-slate-400 underline hover:text-slate-700"
                      >
                        Switch
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                        {editor.languages}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {editor.delivery_hours}h delivery
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-[11px] text-slate-500">Starts at</p>
                      <p className="text-lg font-bold text-slate-900">
                        ₹{editor.base_rate_inr}
                        <span className="text-xs font-normal text-slate-500">
                          {" "}
                          / video
                        </span>
                      </p>
                    </div>
                    <Link
                      href={`/order?editor=${encodeURIComponent(editor.name)}&status=${status}&eta=${freeInHrs}`}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      Start Order
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}