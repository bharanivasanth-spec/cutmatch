"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  Film,
  CheckCircle2,
  Calculator,
  Lock,
  Sparkles,
  AlertTriangle,
  ImagePlus,
  Layers,
  Wand2,
  Mic,
  Square,
  Trash2,
  ShieldAlert,
  FolderOpen,
} from "lucide-react";
import { scanMessageForBypass } from "../../lib/antiBypass";

const VIDEO_CATEGORIES = [
  { id: "Reels", label: "Instagram Reels", rate: 500, desc: "Basic vertical edit" },
  { id: "Shorts", label: "YouTube Shorts", rate: 500, desc: "Fast cuts & punchy hooks" },
  { id: "PhotoReel", label: "Photo Montage / Slideshow", rate: 500, desc: "Smooth transitions from photos" },
  { id: "YouTube", label: "YouTube Long-Form", rate: 1200, desc: "Storytelling & B-roll" },
  { id: "Ads", label: "Brand / Product Ads", rate: 1500, desc: "Conversion-focused ad cuts" },
  { id: "Podcast", label: "Podcast / Interview", rate: 1800, desc: "Multi-cam sync & audio clean" },
  { id: "Event", label: "Event / Wedding Highlight", rate: 2000, desc: "Cinematic color & music sync" },
  { id: "Motion", label: "Full Explainer Video", rate: 2200, desc: "Animation-first explainer" },
];

const GRAPHICS_TIERS = [
  {
    id: "basic",
    label: "Basic Edit Only",
    fee: 0,
    desc: "Clean cuts, simple transitions & BGM sync",
  },
  {
    id: "standard",
    label: "Standard Graphics",
    fee: 300,
    desc: "Text callouts, lower thirds, zooms & simple overlays",
  },
  {
    id: "highend",
    label: "High-End Graphics & Motion",
    fee: 800,
    desc: "Custom motion graphics, tracking, 3D/animated elements",
  },
] as const;

const DURATION_PRESETS = [
  { label: "30 sec", value: 0.5 },
  { label: "1 min", value: 1 },
  { label: "2 min", value: 2 },
  { label: "5 min", value: 5 },
  { label: "10 min", value: 10 },
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "60 min", value: 60 },
];

function OrderPageContent() {
  const searchParams = useSearchParams();
  const selectedEditorName = searchParams.get("editor");
  const editorStatus = searchParams.get("status");
  const editorEta = Number(searchParams.get("eta") || 0);

  const [category, setCategory] = useState("Reels");
  const [duration, setDuration] = useState(0.5);
  const [quantity, setQuantity] = useState(1);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [graphicsTier, setGraphicsTier] = useState<"basic" | "standard" | "highend">("basic");
  const [cutType, setCutType] = useState<"rough" | "raw">("rough");
  const [deliverySpeed, setDeliverySpeed] = useState<"standard" | "rush">("standard");
  const [staggeredDelivery, setStaggeredDelivery] = useState(false);
  const [captions, setCaptions] = useState<"none" | "basic" | "kinetic">("none");
  const [draftTier, setDraftTier] = useState<1 | 2 | 3>(1);
  const [colorAudio, setColorAudio] = useState(false);
  const [footageType, setFootageType] = useState<"video" | "photo" | "mixed">("video");
  const [footageLink, setFootageLink] = useState("");
  const [refPhotoNames, setRefPhotoNames] = useState<string[]>([]);
  const [refNotes, setRefNotes] = useState("");

  // Voice Note & Security State
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  // Mandatory 5 Disclaimers Checklist
  const [agreeRights, setAgreeRights] = useState(false);
  const [agreeEscrow, setAgreeEscrow] = useState(false);
  const [agreeNoBypass, setAgreeNoBypass] = useState(false);
  const [agreeScope, setAgreeScope] = useState(false);
  const [agreeDriveStructure, setAgreeDriveStructure] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const selectedCat = VIDEO_CATEGORIES.find((c) => c.id === category) || VIDEO_CATEGORIES[0];
  const selectedGraphics =
    GRAPHICS_TIERS.find((g) => g.id === graphicsTier) || GRAPHICS_TIERS[0];

  const durationMultiplier = duration <= 1 ? 1 : duration;
  const perVideoBase = Math.round(selectedCat.rate * durationMultiplier);

  const rawFootageFee = cutType === "raw" ? 350 : 0;
  const captionFee = captions === "kinetic" ? 350 : captions === "basic" ? 150 : 0;
  const draftFee = draftTier === 3 ? 500 : draftTier === 2 ? 250 : 0;
  const colorAudioFee = colorAudio ? 300 : 0;
  const rushFee = deliverySpeed === "rush" ? 500 : 0;

  const perVideoAddOns =
    selectedGraphics.fee + rawFootageFee + captionFee + draftFee + colorAudioFee;
  const totalAmount = (perVideoBase + perVideoAddOns) * quantity + rushFee;
  const advanceAmount = Math.round(totalAmount * 0.4);
  const finalAmount = totalAmount - advanceAmount;

  const allDisclaimersAccepted =
    agreeRights &&
    agreeEscrow &&
    agreeNoBypass &&
    agreeScope &&
    agreeDriveStructure;

  const formatDurationLabel = (val: number) =>
    val < 1 ? `${Math.round(val * 60)} sec` : `${val} min`;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const names = Array.from(e.target.files).map((f) => f.name);
    setRefPhotoNames(names);
  };

  const handleNotesChange = (val: string) => {
    setRefNotes(val);
    const scan = scanMessageForBypass(val);
    setSecurityWarning(scan.isBlocked ? scan.reason : null);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch {
      alert("Microphone permission kudukka mudiyala. Browser settings check pannunga.");
    }
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    setIsRecording(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allDisclaimersAccepted) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to CutMatch
          </Link>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Starts at ₹500 · Escrow Protected
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        {submitted ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-10 text-center shadow-sm space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Order Draft Locked & Ready!
            </h1>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              <strong>
                {quantity}× {selectedCat.label}
              </strong>{" "}
              ({formatDurationLabel(duration)}, {selectedGraphics.label},{" "}
              {cutType === "raw" ? "Raw Footage" : "Rough Cut"}) · Total:{" "}
              <strong>₹{totalAmount}</strong> · Advance Escrow:{" "}
              <strong>₹{advanceAmount}</strong> (40%).
            </p>
            {selectedEditorName && (
              <p className="text-xs text-slate-500">
                Assigned Editor: <strong>{selectedEditorName}</strong>
                {editorStatus && editorStatus !== "open"
                  ? ` (Queue ETA: ~${editorEta || (editorStatus === "busy" ? 24 : 6)} hrs)`
                  : " (Starts Now)"}
              </p>
            )}
            <p className="text-xs text-slate-500">
              Drive folder checklist, 5 disclaimers{audioUrl ? ", and voice brief" : ""} verified.
            </p>
            <div className="pt-3 flex justify-center gap-3">
              <button
                onClick={() => setSubmitted(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Order
              </button>
              <Link
                href="/"
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Go Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-8"
            >
              <div className="space-y-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                    <Film className="h-6 w-6 text-slate-700" />
                    Create Editing Order
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Basic Instagram edits start at ₹500. Customize duration (30 sec to 60+ min), graphics level, rough/raw footage, Drive folder assets, and voice brief.
                  </p>
                </div>

                {/* Live Busy Editor Wait-Time Alert */}
                {selectedEditorName && editorStatus && editorStatus !== "open" && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {selectedEditorName} is currently{" "}
                        {editorStatus === "busy"
                          ? "handling a Bulk Order"
                          : "Working on another edit"}
                      </p>
                      <p className="mt-0.5 text-amber-800">
                        Your order will join their queue and start in approximately{" "}
                        <strong>
                          {editorEta || (editorStatus === "busy" ? 24 : 6)} hours
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                )}

                {selectedEditorName && (!editorStatus || editorStatus === "open") && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    {selectedEditorName} is Open to Work — your edit can start immediately.
                  </div>
                )}
              </div>

              {/* 1. Categories Grid */}
              <div className="space-y-3">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                  <Layers className="h-4 w-4" />
                  1. Video Category
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
                  {VIDEO_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        category === cat.id
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      <p className="text-xs font-bold">{cat.label}</p>
                      <p
                        className={`text-[10px] mt-0.5 ${
                          category === cat.id ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        From ₹{cat.rate}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Graphics & Edit Complexity */}
              <div className="space-y-3">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                  <Wand2 className="h-4 w-4" />
                  2. Edit & Graphics Level
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {GRAPHICS_TIERS.map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setGraphicsTier(tier.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        graphicsTier === tier.id
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      <p className="text-xs font-bold">{tier.label}</p>
                      <p
                        className={`text-xs font-semibold mt-1 ${
                          graphicsTier === tier.id ? "text-amber-300" : "text-emerald-700"
                        }`}
                      >
                        {tier.fee === 0 ? "Included" : `+₹${tier.fee} / video`}
                      </p>
                      <p
                        className={`text-[10px] mt-1 leading-snug ${
                          graphicsTier === tier.id ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {tier.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Footage Type (Rough vs Raw) & Delivery */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    3. Footage Type (Rough vs Raw Pricing)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCutType("rough")}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        cutType === "rough"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold">Rough Cut</p>
                      <p
                        className={`text-[10px] ${
                          cutType === "rough" ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        Selected clips (+₹0)
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCutType("raw")}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        cutType === "raw"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold">Raw Footage</p>
                      <p
                        className={`text-[10px] ${
                          cutType === "raw" ? "text-amber-300" : "text-amber-700"
                        }`}
                      >
                        Editor sorts (+₹350)
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Delivery Speed
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliverySpeed("standard")}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        deliverySpeed === "standard"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold">Standard</p>
                      <p
                        className={`text-[10px] ${
                          deliverySpeed === "standard" ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        48 hrs (+₹0)
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliverySpeed("rush")}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        deliverySpeed === "rush"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold">Rush Delivery</p>
                      <p
                        className={`text-[10px] ${
                          deliverySpeed === "rush" ? "text-amber-300" : "text-amber-700"
                        }`}
                      >
                        24 hrs (+₹500)
                      </p>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Media Type, Aspect Ratio & Qty */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Input Media Type
                  </label>
                  <select
                    value={footageType}
                    onChange={(e) =>
                      setFootageType(e.target.value as "video" | "photo" | "mixed")
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    <option value="video">Video Footage Only</option>
                    <option value="photo">Photos Only (Montage)</option>
                    <option value="mixed">Mixed (Photos + Videos)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Aspect Ratio
                  </label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    <option value="9:16">9:16 (Reels / Shorts)</option>
                    <option value="16:9">16:9 (YouTube / Landscape)</option>
                    <option value="1:1">1:1 (Square Post)</option>
                    <option value="4:5">4:5 (Instagram Feed)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Quantity (Videos)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* 5. Custom Duration (30 sec to 60+ min) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Final Duration per video:{" "}
                    <span className="text-slate-900 font-bold">
                      {formatDurationLabel(duration)}
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      Custom (min):
                    </span>
                    <input
                      type="number"
                      min={0.5}
                      max={180}
                      step={0.5}
                      value={duration}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (v >= 0.5 && v <= 180) setDuration(v);
                      }}
                      className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setDuration(preset.value)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        duration === preset.value
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0.5}
                  max={60}
                  step={0.5}
                  value={Math.min(duration, 60)}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>

              {quantity > 1 && (
                <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Staggered Delivery (Deliver 1 video at a time for review)
                  </span>
                  <input
                    type="checkbox"
                    checked={staggeredDelivery}
                    onChange={(e) => setStaggeredDelivery(e.target.checked)}
                    className="h-4 w-4 accent-slate-900"
                  />
                </label>
              )}

              {/* 6. Captions, Revisions & Color/SFX */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Subtitles / Captions
                  </label>
                  <select
                    value={captions}
                    onChange={(e) =>
                      setCaptions(e.target.value as "none" | "basic" | "kinetic")
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    <option value="none">No Captions (₹0)</option>
                    <option value="basic">Basic Subtitles (+₹150)</option>
                    <option value="kinetic">Kinetic / Hook Style (+₹350)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Revision Drafts
                  </label>
                  <select
                    value={draftTier}
                    onChange={(e) => setDraftTier(Number(e.target.value) as 1 | 2 | 3)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    <option value={1}>1 Draft Included (₹0)</option>
                    <option value={2}>2 Revision Drafts (+₹250)</option>
                    <option value={3}>3 Revision Drafts (+₹500)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer hover:bg-slate-100/70 transition">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  Add Color Grading & Sound Design (SFX)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">+₹300/video</span>
                  <input
                    type="checkbox"
                    checked={colorAudio}
                    onChange={(e) => setColorAudio(e.target.checked)}
                    className="h-4 w-4 accent-slate-900"
                  />
                </div>
              </label>

              {/* 7. Footage Drive Link, Folder Example, Photos, Notes & Voice Note */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Raw Footage / Photo Folder Link (Google Drive / Frame.io)
                  </label>
                  <input
                    type="url"
                    required
                    value={footageLink}
                    onChange={(e) => setFootageLink(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  />

                  <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-slate-700 space-y-2">
                    <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                      <FolderOpen className="h-4 w-4 text-indigo-700" />
                      Recommended Google Drive Folder Structure (Example):
                    </p>
                    <pre className="rounded-lg bg-white/80 p-2.5 text-[11px] font-mono text-slate-800 border border-indigo-100 overflow-x-auto leading-relaxed">
{`Project_Name/
├── 01_Raw_Footage/       (Videos & Photos)
├── 02_Script_and_Notes/  (Doc / PDF script & timestamps)
├── 03_Brand_Assets/      (Logo, Fonts, Color codes)
├── 04_References/        (Sample reels / style links)
└── 05_Music_and_SFX/     (Optional BGM / Voiceover)`}
                    </pre>
                    <p className="text-[11px] text-indigo-800">
                      Share setting: Make sure Drive access is set to{" "}
                      <strong>&quot;Anyone with the link → Viewer&quot;</strong>.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Upload Reference Photos / Thumbnails (Optional)
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 cursor-pointer hover:bg-slate-100 transition">
                    <ImagePlus className="h-4 w-4 text-slate-500" />
                    <span>
                      {refPhotoNames.length > 0
                        ? `Selected: ${refPhotoNames.join(", ")}`
                        : "Click to select reference photos (JPG, PNG)"}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Style Notes / Reference Link (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={refNotes}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    placeholder="E.g., Tanglish subtitles, fast hook pacing, minimal transitions..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                  />
                  {securityWarning && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      Security Alert: {securityWarning} — External contact details are blocked.
                    </div>
                  )}

                  {/* Voice Note Recorder */}
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Mic className="h-4 w-4 text-slate-700" />
                        Voice Note Brief for Editor (Optional)
                      </span>
                      {!isRecording ? (
                        <button
                          type="button"
                          onClick={startRecording}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                        >
                          <Mic className="h-3.5 w-3.5" /> Record
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white animate-pulse"
                        >
                          <Square className="h-3.5 w-3.5" /> Stop
                        </button>
                      )}
                    </div>
                    {audioUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <audio controls src={audioUrl} className="h-8 flex-1" />
                        <button
                          type="button"
                          onClick={() => setAudioUrl(null)}
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 8. Mandatory 5 Disclaimers */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wide">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Mandatory Order Disclaimers
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeRights}
                    onChange={(e) => setAgreeRights(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <span>
                    I confirm I own or have permission to use all uploaded photos, videos, logos, and music references.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeEscrow}
                    onChange={(e) => setAgreeEscrow(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <span>
                    I understand the 40% advance is held in escrow and the remaining 60% is released only upon approving the final watermark-free video.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeNoBypass}
                    onChange={(e) => setAgreeNoBypass(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <span>
                    I will not share phone numbers, UPI IDs, WhatsApp, or external payment links inside order chat (3-strike anti-bypass policy).
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeScope}
                    onChange={(e) => setAgreeScope(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <span>
                    I understand extra revisions beyond the selected draft tier or major script changes may incur additional charges.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeDriveStructure}
                    onChange={(e) => setAgreeDriveStructure(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <span>
                    I confirm my Google Drive link is organized into proper folders (Raw Footage, Script, Brand Assets, References) and access is set to{" "}
                    <strong>&quot;Anyone with the link can view&quot;</strong>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={!allDisclaimersAccepted}
                className={`w-full rounded-xl py-3.5 text-sm font-semibold transition ${
                  allDisclaimersAccepted
                    ? "bg-slate-900 text-white hover:bg-slate-800"
                    : "bg-slate-200 text-slate-500 cursor-not-allowed"
                }`}
              >
                {allDisclaimersAccepted
                  ? "Lock Price & Proceed to Escrow"
                  : "Accept All 5 Disclaimers to Continue"}
              </button>
            </form>

            {/* Live Pricing Summary */}
            <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit space-y-5 sticky top-20">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Calculator className="h-5 w-5" />
                Escrow Summary
              </div>

              <div className="space-y-2.5 text-sm border-b border-slate-100 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {selectedCat.label} ({formatDurationLabel(duration)}) × {quantity}
                  </span>
                  <span className="font-medium">₹{perVideoBase * quantity}</span>
                </div>
                {selectedGraphics.fee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{selectedGraphics.label}</span>
                    <span>+₹{selectedGraphics.fee * quantity}</span>
                  </div>
                )}
                {rawFootageFee > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Raw Footage Sorting</span>
                    <span>+₹{rawFootageFee * quantity}</span>
                  </div>
                )}
                {captionFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Captions ({captions})</span>
                    <span>+₹{captionFee * quantity}</span>
                  </div>
                )}
                {draftFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{draftTier} Revision Drafts</span>
                    <span>+₹{draftFee * quantity}</span>
                  </div>
                )}
                {colorAudio && (
                  <div className="flex justify-between text-slate-600">
                    <span>Color & SFX</span>
                    <span>+₹{colorAudioFee * quantity}</span>
                  </div>
                )}
                {rushFee > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Rush Delivery
                    </span>
                    <span>+₹{rushFee}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span>₹{totalAmount}</span>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-emerald-800">
                    <span>Advance Escrow (40%)</span>
                    <span>₹{advanceAmount}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Final on Approval (60%)</span>
                    <span>₹{finalAmount}</span>
                  </div>
                </div>
              </div>

              <p className="flex items-start gap-1.5 text-[11px] text-slate-500 leading-relaxed">
                <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                Money is held safely until you approve the final watermark-free video.
              </p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-slate-500">
          Loading CutMatch Order Calculator...
        </div>
      }
    >
      <OrderPageContent />
    </Suspense>
  );
}