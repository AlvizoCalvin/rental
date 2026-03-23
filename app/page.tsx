"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "../lib/supabase/client";
import type { DbVehicle } from "../lib/supabase/types";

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

function getVehicleImage(v: DbVehicle) {
  return v.image_url || FALLBACK_IMAGES[v.make] || FALLBACK_IMAGES._default;
}

function formatRate(cents: number) {
  return `$${Math.round(cents / 100)}`;
}

export default function Home() {
  const [vehicles, setVehicles] = useState<DbVehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setLoading(false); return; }

    async function load() {
      const { data } = await supabase!
        .from("vehicles")
        .select("*")
        .order("daily_rate_cents", { ascending: false });
      if (data) setVehicles(data as DbVehicle[]);
      setLoading(false);
    }

    void load();

    const channel = supabase
      .channel("realtime:landing-vehicles")
      .on("postgres_changes", { event: "*", schema: "public", table: "vehicles" }, () => void load())
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1a233a] font-sans">
      {/* Header */}
      <header className="absolute top-0 w-full z-50 flex items-center justify-between px-8 md:px-12 py-6 text-white bg-gradient-to-b from-black/70 to-transparent">
        <div className="text-xl font-bold tracking-tight">The Executive Fleet</div>
        <nav className="hidden md:flex items-center gap-8 text-xs font-semibold tracking-widest uppercase">
          <Link href="/" className="hover:text-[#4ade80] transition-colors">Home</Link>
          <a href="#fleet" className="hover:text-[#4ade80] transition-colors">Cars</a>
          <a href="#join" className="hover:text-[#4ade80] transition-colors">About</a>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative h-[80vh] flex items-center justify-center">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[#0f172a]/70 z-10" />
          <img src="https://images.unsplash.com/photo-1614200187524-dc4b892acf16?q=80&w=2000&auto=format&fit=crop" alt="Luxury Car" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-20 text-center px-6 max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-5 leading-[1.1]">
            Arrive with <span className="text-[#4ade80]">Authority.</span>
          </h1>
          <p className="text-base md:text-lg text-gray-300 max-w-xl mx-auto leading-relaxed">
            Experience precision engineering and world-class comfort. Select from our curated fleet of executive vehicles.
          </p>
          <a href="#fleet">
            <button type="button" className="mt-8 bg-white/10 backdrop-blur-sm border border-white/20 text-white font-bold tracking-widest uppercase text-xs px-8 py-4 rounded-xl hover:bg-white/20 transition-colors">
              View Fleet
            </button>
          </a>
        </div>
      </section>

      {/* Fleet */}
      <section id="fleet" className="py-20 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="mb-10">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-2">The Collection</p>
          <h2 className="text-3xl font-extrabold text-[#1a233a] tracking-tight">Available Vehicles</h2>
          <p className="text-sm text-gray-400 font-medium mt-1">{vehicles.length} vehicles • {vehicles.filter(v => v.status === "AVAILABLE").length} available now</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-3 text-center py-16 text-gray-400 text-sm">Loading fleet…</div>
          ) : vehicles.length === 0 ? (
            <div className="col-span-3 text-center py-16 text-gray-400 text-sm">No vehicles found.</div>
          ) : vehicles.map((v) => {
            const isAvailable = v.status === "AVAILABLE";
            const imgSrc = getVehicleImage(v);
            const statusLabel = v.status === "AVAILABLE" ? "Available" : v.status === "RENTED" ? "Rented" : "Service";
            const statusColor = v.status === "AVAILABLE" ? "bg-[#4ade80] text-[#064e3b]" : v.status === "RENTED" ? "bg-[#ef4444] text-white" : "bg-[#f59e0b] text-[#78350f]";

            return (
              <div key={v.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                  {!isAvailable && <div className="absolute inset-0 bg-white/20 z-10 backdrop-blur-[1px]" />}
                  <img
                    src={imgSrc}
                    className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${!isAvailable ? 'opacity-90 grayscale' : ''}`}
                    alt={`${v.make} ${v.model}`}
                  />
                  <div className={`absolute top-3 left-3 z-20 ${statusColor} text-[9px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest`}>
                    {statusLabel}
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex justify-between items-start mb-1">
                    <div>
                      <h3 className="text-lg font-extrabold text-[#1a233a]">{v.make} {v.model}</h3>
                      <p className="text-xs text-gray-400 font-medium mt-0.5">{v.class} • {v.year}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-[#1a233a] leading-none">
                        {formatRate(v.daily_rate_cents)}<span className="text-[10px] font-semibold text-gray-400">/day</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-4 mb-5 text-center">
                    <div className="flex-1 bg-[#f8fafc] py-2 rounded-lg">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{v.mileage.toLocaleString()} mi</p>
                    </div>
                    <div className="flex-1 bg-[#f8fafc] py-2 rounded-lg">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{v.fuel_level_percent ?? v.battery_level_percent ?? "—"}% fuel</p>
                    </div>
                    <div className="flex-1 bg-[#f8fafc] py-2 rounded-lg">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{v.license_plate}</p>
                    </div>
                  </div>
                  {isAvailable ? (
                    <Link href={`/checkout?vehicleId=${v.id}`}>
                      <button type="button" className="w-full bg-[#1a233a] hover:bg-[#0f172a] text-white font-bold text-xs uppercase tracking-widest py-3.5 rounded-xl transition-colors">
                        Book Now
                      </button>
                    </Link>
                  ) : (
                    <button disabled type="button" className="w-full bg-gray-100 text-gray-400 cursor-not-allowed font-bold text-xs uppercase tracking-widest py-3.5 rounded-xl">
                      Unavailable
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section id="join" className="bg-[#f1f5f9] py-16 px-6">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 max-w-lg">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#1a233a] tracking-tight mb-4">Join The Executive Circle</h2>
            <p className="text-gray-500 text-base leading-relaxed mb-8">
              Get exclusive access to newly added vehicles, priority booking during peak seasons, and bespoke member-only rates.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input type="email" placeholder="Email Address" className="flex-1 px-5 py-3.5 rounded-xl outline-none shadow-sm focus:ring-2 focus:ring-[#1a233a] text-sm border border-gray-200" />
              <button type="button" className="bg-[#1a233a] text-white font-bold tracking-widest uppercase text-xs px-7 py-3.5 rounded-xl hover:bg-[#0f172a] shadow-md transition-colors">
                Subscribe
              </button>
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-lg">
              <img src="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?q=80&w=1000&auto=format&fit=crop" className="w-full h-full object-cover" alt="Luxury Car" />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1a233a] text-white py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <div className="text-lg font-bold tracking-tight mb-1">The Executive Fleet</div>
            <p className="text-gray-400 text-xs">© 2024 The Executive Fleet. All rights reserved.</p>
          </div>
          <div className="flex gap-6 text-xs font-medium text-gray-400">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
