"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { getSupabaseBrowserClient } from "../../../lib/supabase/client";
import type { DbReservation, DbVehicle, ReservationStatus } from "../../../lib/supabase/types";

type DispatchKind = "Scheduled Pickup" | "Scheduled Return";

type DispatchItem = {
  id: string;
  customerName: string;
  bookingLabel: string;
  vehicle: string;
  timeMs: number;
  timeLabel: string;
  kind: DispatchKind;
  pill: { label: string; className: string };
};

function formatMoneyFromCents(cents: number) {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(dollars);
}

function isSameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function statusPill(status: ReservationStatus) {
  if (status === "Completed") {
    return {
      label: "Completed",
      className:
        "inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-tighter bg-blue-100 text-blue-700",
    };
  }
  if (status === "Confirmed") {
    return {
      label: "Confirmed",
      className:
        "inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-tighter bg-surface-variant text-on-surface-variant",
    };
  }
  if (status === "Action Required" || status === "Cancelled") {
    return {
      label: status === "Cancelled" ? "Cancelled" : "Action Required",
      className:
        "inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-tighter bg-error-container text-on-error-container",
    };
  }
  return {
    label: "In Progress",
    className:
      "inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-tighter bg-primary-fixed text-on-primary-fixed-variant",
  };
}

function toDispatchItems(rows: DbReservation[], now: Date): DispatchItem[] {
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit" });
  const items: DispatchItem[] = [];

  for (const r of rows) {
    const pickup = r.pickup_at ? new Date(r.pickup_at) : null;
    const dropoff = r.return_at ? new Date(r.return_at) : null;

    if (pickup && isSameLocalDay(pickup, now)) {
      items.push({
        id: `${r.reservation_code}:pickup`,
        customerName: r.customer_name,
        bookingLabel: `Booking ${r.reservation_code} • ${r.vehicle}`,
        vehicle: r.vehicle,
        timeMs: pickup.getTime(),
        timeLabel: fmt.format(pickup),
        kind: "Scheduled Pickup",
        pill: statusPill(r.status),
      });
    }

    if (dropoff && isSameLocalDay(dropoff, now)) {
      items.push({
        id: `${r.reservation_code}:return`,
        customerName: r.customer_name,
        bookingLabel: `Booking ${r.reservation_code} • ${r.vehicle}`,
        vehicle: r.vehicle,
        timeMs: dropoff.getTime(),
        timeLabel: fmt.format(dropoff),
        kind: "Scheduled Return",
        pill: statusPill(r.status),
      });
    }
  }

  items.sort((a, b) => a.timeMs - b.timeMs);
  return items;
}

export default function DashboardPage() {
  const router = useRouter();
  const [rows, setRows] = useState<DbReservation[]>([]);
  const [vehicles, setVehicles] = useState<DbVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dispatchPage, setDispatchPage] = useState(1);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      setError(
        "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      );
      return;
    }

    const client = supabase;

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const [resResult, vehResult] = await Promise.all([
        client
          .from("reservations")
          .select(
            "reservation_code, customer_name, customer_code, vehicle, status, amount_cents, pickup_at, return_at, start_date, end_date, created_at",
          )
          .order("created_at", { ascending: false })
          .limit(250),
        client.from("vehicles").select("id, make, model, status"),
      ]);

      if (cancelled) return;
      if (resResult.error) {
        setError(resResult.error.message);
        setLoading(false);
        return;
      }

      setRows((resResult.data ?? []) as DbReservation[]);
      setVehicles((vehResult.data ?? []) as DbVehicle[]);
      setLoading(false);
    }

    void load();

    const channel = client
      .channel("realtime:dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reservations" },
        () => void load(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vehicles" },
        () => void load(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, []);

  const todayLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
  }).format(new Date());

  const activeRentals = rows.filter((r) => r.status === "In Progress").length;
  const revenueCents = rows.reduce((sum, r) => sum + (r.amount_cents ?? 0), 0);
  const totalCars = vehicles.length;
  const availableCars = vehicles.filter((v) => v.status === "AVAILABLE").length;
  const availablePercent = totalCars > 0 ? Math.round((availableCars / totalCars) * 100) : 0;
  const recentBookings = rows.slice(0, 6);

  const dispatchItems = useMemo(() => toDispatchItems(rows, new Date()), [rows]);
  const dispatchPageSize = 3;
  const dispatchTotalPages = Math.max(1, Math.ceil(dispatchItems.length / dispatchPageSize));
  const safeDispatchPage = Math.min(dispatchPage, dispatchTotalPages);
  const dispatchSlice = useMemo(() => {
    const start = (safeDispatchPage - 1) * dispatchPageSize;
    return dispatchItems.slice(start, start + dispatchPageSize);
  }, [dispatchItems, safeDispatchPage]);

  const velocity = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const days: Date[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const x = new Date(d);
      x.setDate(d.getDate() - i);
      days.push(x);
    }

    const counts = days.map(() => 0);
    for (const r of rows) {
      const created = new Date(r.created_at);
      created.setHours(0, 0, 0, 0);
      for (let i = 0; i < days.length; i += 1) {
        if (isSameLocalDay(created, days[i]!)) counts[i] += 1;
      }
    }
    const max = Math.max(1, ...counts);
    return counts.map((c) => Math.max(10, Math.round((c / max) * 95)));
  }, [rows]);

  return (
    <div className="px-6 py-6 md:px-8 space-y-10 custom-scrollbar overflow-y-auto h-full text-sm bg-[#fbfaff]">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline text-[28px] font-bold text-[#1a233a] tracking-tight">
            Fleet Overview
          </h2>
          <p className="text-[#64748b] mt-1 text-[13px] font-medium">
            Real-time operational pulse and revenue metrics.
          </p>
        </div>
        <button
          className="bg-[#29324b] text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-[#1f2639] transition-all shadow-md"
          type="button"
          onClick={() => router.push("/inventory")}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add New Vehicle
        </button>
      </section>

      {/* KPI Cards Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1 */}
        <div className="bg-white rounded-2xl py-6 px-6 shadow-sm border border-gray-100 flex flex-col relative overflow-hidden">
          <div className="absolute left-0 top-6 bottom-6 w-[4px] bg-[#29324b] rounded-r-md"></div>
          <div className="pl-3">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-[11px] font-bold text-[#64748b] tracking-widest uppercase mt-1">Total Revenue</h3>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <span className="material-symbols-outlined text-[20px]">payments</span>
              </div>
            </div>
            <h4 className="text-3xl font-extrabold text-[#1a233a] mb-3">
              {formatMoneyFromCents(revenueCents)}
            </h4>
            <div className="inline-flex items-center gap-1 bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
              <span className="material-symbols-outlined text-[12px]">account_balance_wallet</span>
              Lifetime
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white rounded-2xl py-6 px-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[11px] font-bold text-[#64748b] tracking-widest uppercase mt-1">Active Rentals</h3>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <span className="material-symbols-outlined text-[20px]">vpn_key</span>
            </div>
          </div>
          <h4 className="text-3xl font-extrabold text-[#1a233a] mb-2">
            {activeRentals}
          </h4>
          <p className="text-[12px] font-semibold text-[#64748b]">
            Currently on road
          </p>
        </div>

        {/* Card 3 */}
        <div className="bg-white rounded-2xl py-6 px-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[11px] font-bold text-[#64748b] tracking-widest uppercase mt-1">Total Cars</h3>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <span className="material-symbols-outlined text-[20px]">directions_car</span>
            </div>
          </div>
          <h4 className="text-3xl font-extrabold text-[#1a233a] mb-2">
            {totalCars}
          </h4>
          <p className="text-[12px] font-semibold text-[#64748b]">
            Total fleet size
          </p>
        </div>

        {/* Card 4 */}
        <div className="bg-white rounded-2xl py-6 px-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[11px] font-bold text-[#64748b] tracking-widest uppercase mt-1">Available</h3>
            <div className="w-10 h-10 rounded-xl bg-[#4ade80] flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
            </div>
          </div>
          <h4 className="text-3xl font-extrabold text-[#1a233a] mb-4">
            {availableCars}
          </h4>
          <div className="flex items-center gap-1.5 h-2 w-full bg-gray-50 rounded-full overflow-hidden">
            <div className="h-full bg-[#16a34a] rounded-full" style={{ width: `${availablePercent}%` }}></div>
          </div>
        </div>
      </section>

      {/* Revenue Monthly Chart */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-headline font-bold text-[20px] text-[#1a233a]">Revenue Monthly</h3>
          <div className="flex gap-1 items-center bg-gray-50 rounded-lg p-1 border border-gray-100">
            <button className="px-4 py-1.5 text-xs font-bold text-[#1a233a] bg-[#eef2f9] rounded-md shadow-sm">6 Months</button>
            <button className="px-4 py-1.5 text-xs font-bold text-[#64748b] hover:text-[#1a233a]">Yearly</button>
          </div>
        </div>
        
        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm">
          <div className="h-[240px] flex items-end justify-between gap-3 relative">
            {velocity.map((pct, i) => {
              const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
              const isToday = i === velocity.length - 1;
              return (
                <div key={i} className="flex flex-col items-center flex-1 group h-full justify-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ease-out group-hover:opacity-80 ${
                      isToday ? "bg-[#29324b]" : "bg-[#bccdf5]"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className={`text-[9px] font-bold mt-2 uppercase tracking-widest ${
                    isToday ? "text-[#1a233a]" : "text-gray-400"
                  }`}>{labels[i]}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Bookings List */}
      <section className="space-y-4 pb-12">
        <div className="flex justify-between items-center">
          <h3 className="font-headline font-bold text-[20px] text-[#1a233a]">Recent Bookings</h3>
          <button className="text-[13px] font-bold text-[#29324b] hover:opacity-70 transition-opacity" onClick={() => router.push("/bookings")}>View All</button>
        </div>

        <div className="bg-[#f8f9fc] rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
          {/* Header Row */}
          <div className="grid grid-cols-12 gap-4 px-8 py-4 border-b border-gray-200">
            <div className="col-span-4 text-[11px] font-bold text-[#64748b] tracking-wider uppercase">Customer</div>
            <div className="col-span-3 text-[11px] font-bold text-[#64748b] tracking-wider uppercase">Car</div>
            <div className="col-span-3 text-[11px] font-bold text-[#64748b] tracking-wider uppercase">Dates</div>
            <div className="col-span-1 text-[11px] font-bold text-[#64748b] tracking-wider uppercase text-center">Status</div>
            <div className="col-span-1 text-[11px] font-bold text-[#64748b] tracking-wider uppercase text-right">Action</div>
          </div>

          {/* Table Body */}
          <div className="bg-white">
            {recentBookings.length === 0 ? (
              <div className="px-8 py-8 text-center text-gray-400 text-sm">
                {loading ? "Loading reservations…" : error ? error : "No bookings yet."}
              </div>
            ) : recentBookings.map((r, idx) => {
              const initials = r.customer_name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
              const bgColors = ["bg-indigo-50", "bg-rose-50", "bg-amber-50", "bg-emerald-50", "bg-sky-50", "bg-violet-50"];
              const textColors = ["text-indigo-800", "text-rose-800", "text-amber-800", "text-emerald-800", "text-sky-800", "text-violet-800"];
              const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
              const start = r.start_date ? fmt.format(new Date(r.start_date)) : "—";
              const end = r.end_date ? fmt.format(new Date(r.end_date)) : "—";
              let days = 0;
              if (r.start_date && r.end_date) {
                days = Math.max(1, Math.ceil((new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000));
              }
              const statusStyle = r.status === "In Progress"
                ? "bg-[#4ade80] text-white"
                : r.status === "Completed"
                  ? "bg-blue-600 text-white"
                : r.status === "Confirmed"
                  ? "bg-blue-100 text-blue-700"
                : r.status === "Cancelled" || r.status === "Action Required"
                  ? "bg-red-100 text-red-700"
                  : "bg-orange-100 text-orange-600";
              const statusLabel = r.status === "In Progress" ? "ACTIVE" : r.status === "Confirmed" ? "CONFIRMED" : r.status === "Completed" ? "COMPLETED" : r.status === "Cancelled" ? "CANCELLED" : "ACTION REQ";

              return (
                <div key={r.reservation_code} className={`grid grid-cols-12 gap-4 px-8 py-5 items-center hover:bg-gray-50 transition-colors ${idx < recentBookings.length - 1 ? "border-b border-gray-50" : ""}`}>
                  <div className="col-span-4 flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full ${bgColors[idx % 6]} flex items-center justify-center text-[12px] font-bold ${textColors[idx % 6]}`}>
                      {initials}
                    </div>
                    <div>
                      <p className="font-bold text-[14px] text-[#1a233a]">{r.customer_name}</p>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">{r.customer_code ?? r.reservation_code}</p>
                    </div>
                  </div>
                  <div className="col-span-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-gray-400">directions_car</span>
                    <p className="text-[13px] font-bold text-[#1a233a] truncate">{r.vehicle}</p>
                  </div>
                  <div className="col-span-3">
                    <p className="text-[13px] font-bold text-[#1a233a]">{start} - {end}</p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">{days > 0 ? `${days} DAY${days > 1 ? "S" : ""} TOTAL` : "—"}</p>
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <span className={`${statusStyle} px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest`}>
                      {statusLabel}
                    </span>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button className="text-gray-400 hover:text-gray-700" onClick={() => router.push("/bookings")}>
                      <span className="material-symbols-outlined">more_vert</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Floating Action Button */}
      <div className="fixed bottom-8 right-8 z-50">
        <button
          className="w-14 h-14 bg-[#29324b] text-white rounded-full flex items-center justify-center shadow-lg hover:bg-[#1f2639] transition-transform hover:scale-105 active:scale-95"
          onClick={() => router.push("/reports")}
        >
          <span className="material-symbols-outlined text-2xl">bar_chart</span>
        </button>
      </div>

    </div>
  );
}
