"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useConsoleSearch } from "../_components/ConsoleSearch";

import { getSupabaseBrowserClient } from "../../../lib/supabase/client";
import type { DbReservation, ReservationStatus } from "../../../lib/supabase/types";

type StatusFilter = "All Bookings" | "Pending" | "Active" | "Completed" | "Cancelled";

/* ---------- helpers ---------- */

function normalize(s: string) {
  return s.trim().toLowerCase();
}

function statusLabel(status: ReservationStatus) {
  switch (status) {
    case "In Progress":
      return "ACTIVE";
    case "Confirmed":
      return "PENDING";
    case "Completed":
      return "COMPLETED";
    case "Cancelled":
      return "CANCELLED";
    case "Action Required":
      return "ACTION REQ";
    default:
      return (status as string).toUpperCase();
  }
}

function statusStyle(status: ReservationStatus) {
  switch (status) {
    case "In Progress":
      return "bg-[#4ade80] text-white";
    case "Confirmed":
      return "border border-[#1a233a] text-[#1a233a] bg-transparent";
    case "Completed":
      return "bg-[#3b82f6] text-white";
    case "Cancelled":
    case "Action Required":
      return "bg-[#ef4444] text-white";
    default:
      return "bg-gray-200 text-gray-700";
  }
}

function matchFilter(filter: StatusFilter, status: ReservationStatus) {
  if (filter === "All Bookings") return true;
  if (filter === "Pending") return status === "Confirmed";
  if (filter === "Active") return status === "In Progress";
  if (filter === "Completed") return status === "Completed";
  if (filter === "Cancelled") return status === "Cancelled" || status === "Action Required";
  return true;
}

function formatPeriod(startDate: string | null, endDate: string | null) {
  if (!startDate || !endDate) return { dateRange: "—", days: 0 };
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const start = fmt.format(new Date(startDate));
  const end = fmt.format(new Date(endDate));
  const diff = Math.max(1, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000));
  return { dateRange: `${start} — ${end}`, days: diff };
}

function toCSV(rows: DbReservation[]) {
  const header = "Reservation,Customer,Vehicle,Start,End,Status,Amount";
  const lines = rows.map(r =>
    [r.reservation_code, r.customer_name, r.vehicle, r.start_date, r.end_date, r.status, ((r.amount_cents ?? 0) / 100).toFixed(2)].join(",")
  );
  return [header, ...lines].join("\n");
}

/* ---------- component ---------- */

export default function BookingsPage() {
  const { query } = useConsoleSearch();
  const router = useRouter();
  const [rows, setRows] = useState<DbReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filter, setFilter] = useState<StatusFilter>("All Bookings");
  const [page, setPage] = useState(1);
  const pageSize = 4;
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  /* ---------- fetch + realtime ---------- */

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setRows([]);
      setLoading(false);
      setLoadError("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }

    const client = supabase;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);

      const { data, error } = await client
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) {
        setLoadError(error.message);
        setLoading(false);
        return;
      }

      setRows((data ?? []) as DbReservation[]);
      setLoading(false);
    }

    void load();

    const channel = client
      .channel("realtime:bookings-page")
      .on("postgres_changes", { event: "*", schema: "public", table: "reservations" }, () => void load())
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, []);

  /* ---------- filtering, search, pagination ---------- */

  const filtered = useMemo(() => {
    const q = normalize(query);
    return rows.filter(r => {
      if (!matchFilter(filter, r.status)) return false;
      if (!q) return true;
      const haystack = normalize(
        `${r.customer_name} ${r.customer_code} ${r.vehicle} ${r.reservation_code} ${r.status}`
      );
      return haystack.includes(q);
    });
  }, [query, filter, rows]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  /* ---------- actions ---------- */

  const handleExportCSV = () => {
    const blob = new Blob([toCSV(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bookings.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (code: string) => {
    if (!window.confirm(`Delete reservation ${code}?`)) return;
    try {
      const res = await fetch(`/api/reservations/${code}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        window.alert(json?.error ?? "Failed to delete");
      }
      setOpenDropdown(null);
      // real-time subscription will auto-refresh
    } catch {
      window.alert("Failed to delete reservation");
    }
  };

  const handleUpdateStatus = async (code: string, newStatus: ReservationStatus) => {
    try {
      const res = await fetch(`/api/reservations/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        window.alert(json?.error ?? "Failed to update");
      }
      setOpenDropdown(null);
    } catch {
      window.alert("Failed to update status");
    }
  };

  /* ---------- tabs ---------- */

  const tabs: StatusFilter[] = ["All Bookings", "Pending", "Active", "Completed", "Cancelled"];

  /* ---------- render ---------- */

  return (
    <div className="px-6 py-8 md:px-10 space-y-8 h-full overflow-y-auto custom-scrollbar bg-[#fbfaff]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-extrabold text-[#1a233a] tracking-tight">
            Booking Management
          </h2>
          <p className="text-[14px] text-[#64748b] font-medium mt-1">
            Oversee and coordinate your luxury fleet operations.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-[#1a233a] bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-5 py-3 text-sm font-bold transition-all border-b-2 ${filter === tab
              ? "border-[#1a233a] text-[#1a233a]"
              : "border-transparent text-[#94a3b8] hover:text-[#64748b]"
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-8 py-4 border-b border-gray-100">
          <div className="col-span-3 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em]">Customer Name</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em]">Car Model</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em]">Rental Period</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em]">Total Price</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em]">Status</div>
          <div className="col-span-1 text-[10px] font-extrabold text-[#94a3b8] uppercase tracking-[0.15em] text-right">Actions</div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="px-8 py-16 text-center text-gray-400 text-sm font-medium">
            Loading reservations…
          </div>
        ) : loadError ? (
          <div className="px-8 py-16 text-center text-red-400 text-sm font-medium">
            {loadError}
          </div>
        ) : pageSlice.length === 0 ? (
          <div className="px-8 py-16 text-center text-gray-400 text-sm font-medium">
            <span className="material-symbols-outlined text-3xl mb-2 block">event_busy</span>
            No bookings found.
          </div>
        ) : (
          pageSlice.map((r, idx) => {
            const initials = r.customer_name
              .split(" ")
              .map(w => w[0])
              .join("")
              .toUpperCase()
              .slice(0, 2);
            const bgColors = ["bg-indigo-100", "bg-emerald-100", "bg-amber-100", "bg-rose-100", "bg-sky-100", "bg-violet-100"];
            const textColors = ["text-indigo-700", "text-emerald-700", "text-amber-700", "text-rose-700", "text-sky-700", "text-violet-700"];
            const { dateRange, days } = formatPeriod(r.start_date, r.end_date);
            const amountDollars = ((r.amount_cents ?? 0) / 100).toFixed(2);
            const isLast = idx === pageSlice.length - 1;

            return (
              <div
                key={r.reservation_code}
                className={`grid grid-cols-12 gap-4 px-8 py-5 items-center hover:bg-[#f8fafc] transition-colors ${!isLast ? "border-b border-gray-50" : "rounded-b-2xl"}`}
              >
                {/* Customer Name */}
                <div className="col-span-3 flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-full ${bgColors[idx % 6]} flex items-center justify-center shrink-0`}>
                    <span className={`text-[13px] font-extrabold ${textColors[idx % 6]}`}>
                      {initials}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#1a233a] truncate">{r.customer_name}</p>
                    <p className="text-[11px] text-[#94a3b8] font-medium truncate mt-0.5">
                      {r.customer_code ?? r.reservation_code}
                    </p>
                  </div>
                </div>

                {/* Car Model */}
                <div className="col-span-2 min-w-0">
                  <p className="text-[14px] font-bold text-[#1a233a] truncate">{r.vehicle}</p>
                  <p className="text-[11px] text-[#94a3b8] font-medium mt-0.5 truncate">
                    VIN: {r.reservation_code}
                  </p>
                </div>

                {/* Rental Period */}
                <div className="col-span-2">
                  <p className="text-[13px] font-bold text-[#1a233a]">{dateRange}</p>
                  <p className="text-[11px] text-[#94a3b8] font-medium mt-0.5">
                    {days > 0 ? `${days} Day${days > 1 ? "s" : ""} Duration` : "—"}
                  </p>
                </div>

                {/* Total Price */}
                <div className="col-span-2">
                  <p className="text-[16px] font-extrabold text-[#1a233a]">
                    ${amountDollars}
                  </p>
                </div>

                {/* Status */}
                <div className="col-span-2">
                  <span className={`inline-flex px-3.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${statusStyle(r.status)}`}>
                    {statusLabel(r.status)}
                  </span>
                </div>

                {/* Actions */}
                <div className="col-span-1 flex justify-end gap-2 relative">
                  <button
                    type="button"
                    onClick={() => handleDelete(r.reservation_code)}
                    className="text-gray-300 hover:text-[#ef4444] transition-colors"
                    title="Delete"
                  >
                    <span className="material-symbols-outlined text-[20px]">delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === r.reservation_code ? null : r.reservation_code)}
                    className="text-gray-300 hover:text-[#1a233a] transition-colors"
                    title="More"
                  >
                    <span className="material-symbols-outlined text-[20px]">more_vert</span>
                  </button>
                  {openDropdown === r.reservation_code && (
                    <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-100 rounded-xl shadow-lg z-10 py-2">
                      <button onClick={() => handleUpdateStatus(r.reservation_code, "Completed")} className="w-full text-left px-4 py-2 text-xs font-bold text-[#3b82f6] hover:bg-gray-50">Mark Completed</button>
                      <button onClick={() => handleUpdateStatus(r.reservation_code, "Cancelled")} className="w-full text-left px-4 py-2 text-xs font-bold text-[#ef4444] hover:bg-gray-50">Cancel Booking</button>
                      <button onClick={() => handleUpdateStatus(r.reservation_code, "In Progress")} className="w-full text-left px-4 py-2 text-xs font-bold text-[#4ade80] hover:bg-gray-50">Set Active</button>
                      <button onClick={() => handleUpdateStatus(r.reservation_code, "Confirmed")} className="w-full text-left px-4 py-2 text-xs font-bold text-[#1a233a] hover:bg-gray-50">Set Pending</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer - Pagination */}
      <div className="flex items-center justify-between pb-6">
        <p className="text-[13px] font-medium text-[#94a3b8]">
          Showing {pageSlice.length} of {filtered.length} bookings
        </p>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">chevron_left</span>
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-bold transition-colors ${safePage === p
                ? "bg-[#1a233a] text-white shadow-md"
                : "text-[#64748b] border border-gray-200 hover:bg-gray-50"
                }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
