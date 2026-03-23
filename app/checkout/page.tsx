"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import type { DbVehicle } from "../../lib/supabase/types";

const FALLBACK_IMAGES: Record<string, string> = {
  BMW: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?q=80&w=800&auto=format&fit=crop",
  "Mercedes-Benz": "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?q=80&w=800&auto=format&fit=crop",
  Porsche: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=800&auto=format&fit=crop",
  "Range Rover": "https://images.unsplash.com/photo-1551830820-330a71b99659?q=80&w=800&auto=format&fit=crop",
  Tesla: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?q=80&w=800&auto=format&fit=crop",
  Audi: "https://images.unsplash.com/photo-1606611013016-969c19ba27bb?q=80&w=800&auto=format&fit=crop",
  Lamborghini: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?q=80&w=800&auto=format&fit=crop",
  Toyota: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?q=80&w=800&auto=format&fit=crop",
  Honda: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?q=80&w=800&auto=format&fit=crop",
  _default: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?q=80&w=800&auto=format&fit=crop",
};

function getImage(v: DbVehicle) {
  return v.image_url || FALLBACK_IMAGES[v.make] || FALLBACK_IMAGES._default;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vehicleId = searchParams.get("vehicleId");

  const [vehicle, setVehicle] = useState<DbVehicle | null>(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState("credit");
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const [driverName, setDriverName] = useState("");
  const [driverEmail, setDriverEmail] = useState("");
  const [driverLicense, setDriverLicense] = useState("");

  const today = new Date().toISOString().split("T")[0];
  const defaultEnd = new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0];
  const [pickupDate, setPickupDate] = useState(today);
  const [returnDate, setReturnDate] = useState(defaultEnd);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !vehicleId) { setLoadingVehicle(false); return; }

    supabase
      .from("vehicles")
      .select("*")
      .eq("id", vehicleId)
      .single()
      .then(({ data }) => {
        if (data) setVehicle(data as DbVehicle);
        setLoadingVehicle(false);
      });
  }, [vehicleId]);

  const rentalDays = useMemo(() => {
    if (!pickupDate || !returnDate) return 1;
    const diff = new Date(returnDate).getTime() - new Date(pickupDate).getTime();
    return Math.max(1, Math.ceil(diff / 86400000));
  }, [pickupDate, returnDate]);

  const dailyRate = vehicle ? vehicle.daily_rate_cents / 100 : 0;
  const subtotal = dailyRate * rentalDays;
  const insurance = Math.round(subtotal * 0.08);
  const serviceFee = 45;
  const total = subtotal + insurance + serviceFee;

  const handleConfirm = async () => {
    if (!vehicle) return;
    setConfirming(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_id: vehicle.id,
          vehicle_name: `${vehicle.make} ${vehicle.model}`,
          customer_name: driverName || "Guest Customer",
          amount_cents: Math.round(total * 100),
          start_date: pickupDate,
          end_date: returnDate,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        window.alert(json?.error ?? "Failed to create booking");
        return;
      }
      setConfirmed(true);
      setTimeout(() => router.push("/"), 2000);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Failed to create booking");
    } finally {
      setConfirming(false);
    }
  };

  const inputClass = "w-full bg-[#f8fafc] border border-gray-200 focus:border-[#1a233a] focus:bg-white rounded-xl px-4 py-3.5 text-sm font-medium text-[#1a233a] outline-none transition-all";
  const labelClass = "block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5";

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1a233a] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 flex items-center justify-between px-6 md:px-10 py-5 sticky top-0 z-50">
        <Link href="/" className="text-lg font-extrabold tracking-tight text-[#1a233a]">
          The Executive Fleet
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-xs font-bold tracking-widest uppercase text-gray-400">
          <Link href="/" className="hover:text-[#1a233a] transition-colors">Home</Link>
          <Link href="/#fleet" className="hover:text-[#1a233a] transition-colors">Cars</Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Back + Title */}
        <div className="mb-8">
          <Link href="/" className="text-xs text-gray-400 hover:text-[#1a233a] transition-colors mb-3 inline-flex items-center gap-1 font-medium">
            <span className="material-symbols-outlined text-[14px]">arrow_back</span> Back to Fleet
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#1a233a]">Finalize Your Booking</h1>
          <p className="text-gray-400 text-sm mt-1">Review your selection and confirm your reservation.</p>
        </div>

        {loadingVehicle ? (
          <div className="text-center py-20 text-gray-400 text-sm">Loading vehicle details…</div>
        ) : !vehicle ? (
          <div className="text-center py-20">
            <span className="material-symbols-outlined text-4xl text-gray-300 mb-3 block">directions_car</span>
            <p className="text-gray-500 font-semibold mb-3">No vehicle selected</p>
            <Link href="/" className="text-[#1a233a] font-bold text-sm hover:underline">Browse our fleet →</Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column */}
            <div className="flex-1 space-y-6">

              {/* Vehicle Card */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-5">
                <div className="w-full sm:w-[220px] h-[150px] rounded-xl overflow-hidden bg-gray-50 shrink-0">
                  <img src={getImage(vehicle)} className="w-full h-full object-cover" alt={`${vehicle.make} ${vehicle.model}`} />
                </div>
                <div className="flex flex-col justify-center flex-1">
                  <span className="inline-block bg-[#4ade80] text-[#064e3b] text-[9px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest w-fit mb-2">Available</span>
                  <h3 className="text-xl font-extrabold text-[#1a233a] mb-1">{vehicle.make} {vehicle.model}</h3>
                  <p className="text-gray-400 text-xs font-medium mb-4">{vehicle.class} • {vehicle.year} • {vehicle.license_plate}</p>
                  <div className="flex gap-3">
                    <div className="bg-[#f8fafc] px-4 py-2.5 rounded-xl flex-1 text-center border border-gray-50">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Daily</p>
                      <p className="text-lg font-extrabold text-[#1a233a]">${dailyRate}</p>
                    </div>
                    <div className="bg-[#f8fafc] px-4 py-2.5 rounded-xl flex-1 text-center border border-gray-50">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Mileage</p>
                      <p className="text-lg font-extrabold text-[#1a233a]">{vehicle.mileage.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h2 className="text-sm font-bold text-[#1a233a] mb-4">Rental Period</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Pick-up Date</label>
                    <input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)} min={today} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Return Date</label>
                    <input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)} min={pickupDate} className={inputClass} />
                  </div>
                </div>
              </div>

              {/* Driver Info */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h2 className="text-sm font-bold text-[#1a233a] mb-4">Driver Information</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Full Name</label>
                    <input type="text" value={driverName} onChange={e => setDriverName(e.target.value)} placeholder="John Doe" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Email</label>
                    <input type="email" value={driverEmail} onChange={e => setDriverEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
                  </div>
                  <div className="col-span-2">
                    <label className={labelClass}>License Number</label>
                    <input type="text" value={driverLicense} onChange={e => setDriverLicense(e.target.value)} placeholder="D-XXXX-XXXX-XXXX" className={inputClass} />
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h2 className="text-sm font-bold text-[#1a233a] mb-4">Payment Method</h2>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "credit", icon: "credit_card", label: "Credit Card" },
                    { id: "paypal", icon: "account_balance_wallet", label: "PayPal" },
                    { id: "cash", icon: "payments", label: "Cash" },
                  ].map(pm => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`rounded-xl p-4 flex flex-col items-center gap-2 border-2 transition-all ${
                        paymentMethod === pm.id
                          ? "border-[#1a233a] bg-[#f8fafc]"
                          : "border-gray-100 hover:border-gray-200 bg-white"
                      }`}
                    >
                      <span className={`material-symbols-outlined text-2xl ${paymentMethod === pm.id ? "text-[#1a233a]" : "text-gray-300"}`}>{pm.icon}</span>
                      <span className={`text-[10px] font-bold ${paymentMethod === pm.id ? "text-[#1a233a]" : "text-gray-400"}`}>{pm.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column — Summary */}
            <div className="w-full lg:w-[360px] shrink-0">
              <div className="sticky top-28 space-y-5">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <h2 className="text-sm font-bold text-[#1a233a] mb-5">Booking Summary</h2>

                  {/* Date range */}
                  <div className="flex items-center justify-between bg-[#f8fafc] p-3 rounded-xl mb-5">
                    <div>
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Pickup</p>
                      <p className="text-xs font-bold text-[#1a233a]">{new Date(pickupDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                    </div>
                    <span className="material-symbols-outlined text-gray-300 text-sm">arrow_forward</span>
                    <div className="text-right">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Return</p>
                      <p className="text-xs font-bold text-[#1a233a]">{new Date(returnDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                    </div>
                    <div className="text-right bg-[#1a233a] text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                      {rentalDays}d
                    </div>
                  </div>

                  {/* Line items */}
                  <div className="space-y-3 mb-5">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-400 font-medium">${dailyRate} × {rentalDays} days</span>
                      <span className="font-bold text-[#1a233a]">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-400 font-medium">Insurance (8%)</span>
                      <span className="font-bold text-[#1a233a]">${insurance.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-400 font-medium">Service Fee</span>
                      <span className="font-bold text-[#1a233a]">${serviceFee.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4 flex justify-between items-end mb-5">
                    <span className="text-xs text-gray-400 font-bold">Total</span>
                    <span className="text-2xl font-black text-[#1a233a]">${total.toFixed(2)}</span>
                  </div>

                  {confirmed ? (
                    <div className="w-full bg-[#4ade80] text-white font-bold tracking-widest uppercase text-[10px] py-4 rounded-xl text-center">
                      ✓ Confirmed! Redirecting…
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleConfirm}
                      disabled={confirming}
                      className="w-full bg-[#1a233a] text-white font-bold tracking-widest uppercase text-[10px] py-4 rounded-xl hover:bg-[#0f172a] transition-colors shadow-md disabled:opacity-60"
                    >
                      {confirming ? "Processing…" : "Confirm Reservation"}
                    </button>
                  )}
                </div>

                {/* Policy */}
                <div className="bg-[#fef2f2] rounded-xl p-4 flex gap-3 border border-red-100">
                  <span className="material-symbols-outlined text-red-400 text-lg mt-0.5">info</span>
                  <div>
                    <p className="text-[10px] font-bold text-red-900 uppercase tracking-widest mb-1">Cancellation Policy</p>
                    <p className="text-xs text-red-400 leading-relaxed">Free cancellation up to 24h before pickup. No-shows will be charged the first day&apos;s rate.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-400">Loading…</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
