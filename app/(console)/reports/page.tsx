"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getSupabaseBrowserClient } from "../../../lib/supabase/client";
import type { DbReservation, DbVehicle, DbCustomer } from "../../../lib/supabase/types";

function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);
}

export default function ReportsPage() {
  const [reservations, setReservations] = useState<DbReservation[]>([]);
  const [vehicles, setVehicles] = useState<DbVehicle[]>([]);
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setLoading(false); return; }

    async function load() {
      setLoading(true);
      const [resResult, vehResult, custResult] = await Promise.all([
        supabase!.from("reservations").select("*").order("created_at", { ascending: false }),
        supabase!.from("vehicles").select("*"),
        supabase!.from("customers").select("*").order("rentals", { ascending: false }).limit(5),
      ]);
      setReservations((resResult.data ?? []) as DbReservation[]);
      setVehicles((vehResult.data ?? []) as DbVehicle[]);
      setCustomers((custResult.data ?? []) as DbCustomer[]);
      setLoading(false);
    }

    void load();

    const channel = supabase
      .channel("realtime:reports")
      .on("postgres_changes", { event: "*", schema: "public", table: "reservations" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "vehicles" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "customers" }, () => void load())
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, []);

  // Revenue per month (last 12 months)
  const monthlyRevenue = useMemo(() => {
    const now = new Date();
    const months: { label: string; cents: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
      months.push({ label, cents: 0 });
    }
    for (const r of reservations) {
      const created = new Date(r.created_at);
      for (let i = 0; i < months.length; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
        const dEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        if (created >= d && created <= dEnd) {
          months[i].cents += r.amount_cents ?? 0;
          break;
        }
      }
    }
    const maxCents = Math.max(1, ...months.map(m => m.cents));
    return months.map((m, i) => ({
      ...m,
      height: Math.max(8, Math.round((m.cents / maxCents) * 100)),
      highlight: i >= months.length - 2,
    }));
  }, [reservations]);

  const totalRevenue = reservations.reduce((sum, r) => sum + (r.amount_cents ?? 0), 0);
  const avgBookingValue = reservations.length > 0 ? Math.round(totalRevenue / reservations.length) : 0;

  // Fleet utilization by class
  const fleetUtil = useMemo(() => {
    const classes: Record<string, { total: number; rented: number }> = {};
    for (const v of vehicles) {
      const cls = v.class || "Other";
      if (!classes[cls]) classes[cls] = { total: 0, rented: 0 };
      classes[cls].total++;
      if (v.status === "RENTED") classes[cls].rented++;
    }
    const colors = ["bg-[#0a23a0]", "bg-[#3b82f6]", "bg-[#85351a]", "bg-[#4ade80]", "bg-[#f59e0b]"];
    const dotColors = ["bg-[#0a23a0]", "bg-[#3b82f6]", "bg-[#85351a]", "bg-[#4ade80]", "bg-[#f59e0b]"];
    return Object.entries(classes).slice(0, 5).map(([cls, { total, rented }], i) => ({
      label: cls,
      percent: total > 0 ? Math.round((rented / total) * 100) : 0,
      color: colors[i % 5],
      dotColor: dotColors[i % 5],
    }));
  }, [vehicles]);

  // Top customers by rentals
  const topCustomers = useMemo(() => {
    const custColors = [
      { bg: "bg-[#f4f1e1] text-[#b39b56]", badgeColor: "bg-[#ffe4d6] text-[#c25e3a]" },
      { bg: "bg-[#dcf0e7] text-[#3a8b66]", badgeColor: "bg-[#e5ecfb] text-[#173bab]" },
      { bg: "bg-[#e7eaf6] text-[#4a5f8b]", badgeColor: "bg-[#ffe4d6] text-[#c25e3a]" },
      { bg: "bg-[#fce7f3] text-[#a0336b]", badgeColor: "bg-[#e5ecfb] text-[#173bab]" },
      { bg: "bg-[#ecfdf5] text-[#065f46]", badgeColor: "bg-[#ffe4d6] text-[#c25e3a]" },
    ];
    return customers.slice(0, 3).map((c, i) => ({
      name: c.name,
      rentals: c.rentals,
      revenue: c.revenue_contributed ?? "—",
      tier: c.tier,
      initial: c.name.charAt(0).toUpperCase(),
      ...custColors[i % 5],
    }));
  }, [customers]);

  function downloadCsv() {
    const header = ["Code", "Customer", "Vehicle", "Status", "Amount"].join(",");
    const lines = reservations.map(r => [r.reservation_code, r.customer_name, r.vehicle, r.status, r.amount_cents ?? 0].map(v => `"${String(v).replaceAll('"', '""')}"`).join(","));
    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fleet-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="px-6 py-6 md:px-8 space-y-6 lg:space-y-8 overflow-y-auto h-full custom-scrollbar bg-[#fbfaff]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
        <div>
          <h2 className="font-headline text-2xl md:text-3xl font-extrabold text-[#1a233a] tracking-tight mb-1">
            Fleet Performance
          </h2>
          <p className="text-gray-500 text-xs md:text-sm font-semibold">
            {loading ? "Loading data…" : `Analyzing ${reservations.length} bookings across ${vehicles.length} vehicles`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={downloadCsv} className="flex items-center gap-1.5 px-4 py-2 bg-[#eef2f9] hover:bg-[#e2e8f0] transition-colors rounded-lg font-bold text-xs text-[#3a4a6b] shadow-sm">
            <span className="material-symbols-outlined text-[16px]">description</span>
            CSV Export
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-4 py-2 bg-[#0a23a0] hover:bg-[#081b85] transition-colors rounded-lg font-bold text-xs text-white shadow-md shadow-[#0a23a0]/20">
            <span className="material-symbols-outlined text-[16px]">print</span>
            Print / PDF
          </button>
        </div>
      </div>

      {/* Top Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue Growth Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-lg font-bold text-[#1a233a] mb-0.5">Revenue Growth</h3>
              <p className="text-xs font-semibold text-gray-400">Monthly rental earnings overview</p>
            </div>
          </div>

          <div className="flex-1 flex items-end justify-between gap-1.5 sm:gap-2 md:gap-4 mt-auto h-48 pb-2 relative">
            {monthlyRevenue.map((d, i) => (
              <div key={i} className="flex flex-col items-center flex-1 group">
                <div 
                  className={`w-full rounded-t-md transition-all duration-500 ease-out group-hover:opacity-80
                    ${d.highlight ? 'bg-[#0a23a0]' : 'bg-[#bccdf5]'}`}
                  style={{ height: `${d.height}%` }}
                ></div>
                <span className="text-[8px] font-black text-gray-400 mt-2 uppercase tracking-widest">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 relative overflow-hidden flex-1 flex flex-col justify-center">
            <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#0a23a0]"></div>
            <p className="text-[9px] font-black text-gray-400 tracking-widest uppercase mb-1.5">Total Revenue</p>
            <div className="flex items-end gap-2.5">
              <p className="text-2xl font-black text-[#1a233a] leading-none">{formatMoney(totalRevenue)}</p>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 relative overflow-hidden flex-1 flex flex-col justify-center">
            <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#85351a]"></div>
            <p className="text-[9px] font-black text-gray-400 tracking-widest uppercase mb-1.5">Total Bookings</p>
            <div className="flex items-end gap-2.5">
              <p className="text-2xl font-black text-[#1a233a] leading-none">{reservations.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 relative overflow-hidden flex-1 flex flex-col justify-center">
            <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#4a5568]"></div>
            <p className="text-[9px] font-black text-gray-400 tracking-widest uppercase mb-1.5">Avg Booking Value</p>
            <div className="flex items-end gap-2.5">
              <p className="text-2xl font-black text-[#1a233a] leading-none">{formatMoney(avgBookingValue)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section */}
      <div className="grid grid-cols-1 gap-5">
        {/* Fleet Utilization */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#1a233a] mb-6">Fleet Utilization</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4">
              {fleetUtil.length === 0 ? (
                <p className="text-sm text-gray-400">No vehicles in the fleet yet.</p>
              ) : fleetUtil.map((f, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between font-extrabold text-[#1a233a] text-xs mb-2">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${f.dotColor}`}></div>
                      {f.label}
                    </div>
                    <span>{f.percent}%</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${f.color} rounded-full transition-all duration-700`} style={{ width: `${f.percent}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 leading-relaxed">
              Showing utilization across <span className="text-[#0a23a0] font-black">{vehicles.length}</span> vehicles in {fleetUtil.length} categories.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="bg-[#f0f3fa] rounded-xl p-6 md:p-8 shadow-inner flex flex-col lg:flex-row gap-6 lg:items-center">
        <div className="flex-1 lg:max-w-md">
          <h3 className="text-lg font-black text-[#1a233a] mb-3">Fleet Summary</h3>
          <p className="text-gray-500 text-xs font-semibold leading-relaxed mb-6 pr-4">
            Real-time fleet status breakdown across all vehicle categories.
          </p>
          
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#4ade80]"></div>
              <span className="text-xs font-extrabold text-[#1a233a]">Available ({vehicles.filter(v => v.status === "AVAILABLE").length})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]"></div>
              <span className="text-xs font-extrabold text-[#1a233a]">Rented ({vehicles.filter(v => v.status === "RENTED").length})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#85351a]"></div>
              <span className="text-xs font-extrabold text-[#1a233a]">Maintenance ({vehicles.filter(v => v.status === "MAINTENANCE").length})</span>
            </div>
          </div>
        </div>
        
        <div className="flex-1">
          <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-3xl font-black text-[#4ade80]">{vehicles.filter(v => v.status === "AVAILABLE").length}</p>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Available</p>
              </div>
              <div>
                <p className="text-3xl font-black text-[#3b82f6]">{vehicles.filter(v => v.status === "RENTED").length}</p>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Rented</p>
              </div>
              <div>
                <p className="text-3xl font-black text-[#85351a]">{vehicles.filter(v => v.status === "MAINTENANCE").length}</p>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Maintenance</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
