"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  Clock,
  FolderOpen,
  Send,
  Lock,
  RefreshCw,
  CheckCircle2,
  Film,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { scanMessageForBypass } from "../../lib/antiBypass";

interface Order {
  id: string;
  editor_name: string | null;
  category: string;
  graphics_tier: string;
  cut_type: string;
  delivery_speed: string;
  duration_minutes: number;
  quantity: number;
  footage_link: string;
  ref_notes: string | null;
  total_amount: number;
  advance_amount: number;
  final_amount: number;
  status: string;
  created_at: string;
}

interface ChatMessage {
  id: number;
  sender: "Customer" | "Editor";
  text: string;
  blocked: boolean;
  reason?: string;
}

const STATUS_OPTIONS = ["Pending", "In Progress", "Draft Ready", "Completed"];

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Per-order chat state (In-Order Anti-Bypass Chat)
  const [chatInput, setChatInput] = useState("");
  const [activeRole, setActiveRole] = useState<"Customer" | "Editor">("Customer");
  const [chatsByOrder, setChatsByOrder] = useState<Record<string, ChatMessage[]>>({});

  const loadOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setOrders(data as Order[]);
      if (!selectedOrder && data.length > 0) {
        setSelectedOrder(data[0] as Order);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, status: newStatus });
    }
    await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !chatInput.trim()) return;

    const scan = scanMessageForBypass(chatInput);
    const newMsg: ChatMessage = {
      id: Date.now(),
      sender: activeRole,
      text: scan.isBlocked
        ? "Message blocked by CutMatch Anti-Bypass Shield"
        : chatInput,
      blocked: scan.isBlocked,
      reason: scan.reason ?? undefined,
    };

    setChatsByOrder((prev) => ({
      ...prev,
      [selectedOrder.id]: [...(prev[selectedOrder.id] || []), newMsg],
    }));
    setChatInput("");
  };

  const currentChat = selectedOrder ? chatsByOrder[selectedOrder.id] || [] : [];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              CutMatch
            </Link>
            <span className="text-slate-300">|</span>
            <h1 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Film className="h-4 w-4" />
              Orders Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              href="/order"
              className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              + New Order
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading orders from Supabase...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-3">
            <p className="text-base font-bold text-slate-900">No orders yet</p>
            <p className="text-xs text-slate-500">
              Create your first editing order to see it here with in-order chat.
            </p>
            <Link
              href="/order"
              className="inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create First Order
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left: Orders List */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                All Orders ({orders.length})
              </p>
              {orders.map((order) => (
                <button
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedOrder?.id === order.id
                      ? "border-slate-900 bg-white shadow-md"
                      : "border-slate-200 bg-white/70 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {order.quantity}× {order.category}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Editor: {order.editor_name || "Auto-Assign"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        order.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.status === "Draft Ready"
                          ? "bg-indigo-50 text-indigo-700"
                          : order.status === "In Progress"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                    <span>Total: ₹{order.total_amount}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {order.duration_minutes < 1
                        ? `${Math.round(order.duration_minutes * 60)}s`
                        : `${order.duration_minutes}m`}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Right: Order Details + Anti-Bypass Order Chat */}
            {selectedOrder && (
              <div className="lg:col-span-2 space-y-5">
                {/* Order Detail Card */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {selectedOrder.quantity}× {selectedOrder.category}
                      </h2>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">
                        ID: {selectedOrder.id}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        Status:
                      </span>
                      <select
                        value={selectedOrder.status}
                        onChange={(e) =>
                          updateOrderStatus(selectedOrder.id, e.target.value)
                        }
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-slate-500">Editor</p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        {selectedOrder.editor_name || "Auto-Assign"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-emerald-700">Escrow Paid (40%)</p>
                      <p className="font-bold text-emerald-900 mt-0.5">
                        ₹{selectedOrder.advance_amount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-slate-500">Balance on Approval (60%)</p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        ₹{selectedOrder.final_amount}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={selectedOrder.footage_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Open Google Drive Folder
                    </a>
                    {selectedOrder.status === "Completed" && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Final Video Approved
                      </span>
                    )}
                  </div>

                  {selectedOrder.ref_notes && (
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <span className="font-bold text-slate-900">Style Notes: </span>
                      {selectedOrder.ref_notes}
                    </div>
                  )}
                </div>

                {/* In-Order Anti-Bypass Chat */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Lock className="h-4 w-4 text-emerald-600" />
                        Order Chat (Anti-Bypass Protected)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Phone numbers, UPI IDs, GPay & WhatsApp links are auto-blocked.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs">
                      {(["Customer", "Editor"] as const).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setActiveRole(role)}
                          className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                            activeRole === role
                              ? "bg-white text-slate-900 shadow-sm"
                              : "text-slate-500"
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto rounded-2xl bg-slate-50 p-4 border border-slate-100">
                    {currentChat.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        No messages yet. Start discussing this edit securely!
                      </p>
                    ) : (
                      currentChat.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-xl px-3.5 py-2.5 text-xs ${
                            msg.blocked
                              ? "bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2"
                              : msg.sender === "Customer"
                              ? "bg-slate-900 text-white ml-8"
                              : "bg-white border border-slate-200 text-slate-800 mr-8"
                          }`}
                        >
                          {msg.blocked && <ShieldAlert className="h-4 w-4 shrink-0" />}
                          <div>
                            <p className="text-[10px] opacity-70 font-semibold mb-0.5">
                              {msg.sender}
                            </p>
                            <p>{msg.text}</p>
                            {msg.reason && (
                              <p className="text-[10px] font-normal mt-0.5 text-red-600">
                                Reason: {msg.reason}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Message as ${activeRole}...`}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      <Send className="h-4 w-4" />
                      Send
                    </button>
                  </form>

                  <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    3-strike anti-bypass protection is active inside this order room.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}