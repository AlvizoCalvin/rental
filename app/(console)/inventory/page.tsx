"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { DbVehicle, DbReservation } from "@/lib/supabase/types";
import { formatDistanceToNow } from "date-fns";

const VEHICLE_IMAGES: Record<string, string> = {
  BMW: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?q=80&w=400&auto=format&fit=crop",
  "Mercedes-Benz": "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?q=80&w=400&auto=format&fit=crop",
  Porsche: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=400&auto=format&fit=crop",
  "Range Rover": "https://images.unsplash.com/photo-1551830820-330a71b99659?q=80&w=400&auto=format&fit=crop",
  Tesla: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?q=80&w=400&auto=format&fit=crop",
  Audi: "https://images.unsplash.com/photo-1606611013016-969c19ba27bb?q=80&w=400&auto=format&fit=crop",
  Lamborghini: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?q=80&w=400&auto=format&fit=crop",
  Toyota: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?q=80&w=400&auto=format&fit=crop",
  Honda: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?q=80&w=400&auto=format&fit=crop",
  _default: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?q=80&w=400&auto=format&fit=crop",
};

export default function InventoryPage() {
  const [vehicles, setVehicles] = useState<DbVehicle[]>([]);
  const [reservations, setReservations] = useState<DbReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All Cars");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [newVehicle, setNewVehicle] = useState({
    make: "",
    model: "",
    year: new Date().getFullYear(),
    license_plate: "",
    class: "Compact",
    status: "AVAILABLE" as "AVAILABLE" | "RENTED" | "MAINTENANCE",
    daily_rate_cents: 5000,
    mileage: 0,
    image_url: "",
  });

  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    if (!supabase) return;

    const fetchData = async () => {
      // Fetch vehicles
      const { data: vData } = await supabase.from("vehicles").select("*");
      if (vData) setVehicles(vData as DbVehicle[]);

      // Fetch recent reservations (for activity log)
      const { data: rData } = await supabase
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);
      if (rData) setReservations(rData as DbReservation[]);

      setLoading(false);
    };

    fetchData();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("inventory-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vehicles" },
        (payload) => {
          if (payload.eventType === "INSERT") {
             setVehicles((prev) => [...prev, payload.new as DbVehicle]);
          } else if (payload.eventType === "UPDATE") {
             setVehicles((prev) => 
               prev.map((v) => v.id === payload.new.id ? (payload.new as DbVehicle) : v)
             );
          } else if (payload.eventType === "DELETE") {
             setVehicles((prev) => prev.filter((v) => v.id !== payload.old.id));
          }
        }
      )
      .on(
        "postgres_changes",
         { event: "*", schema: "public", table: "reservations" },
         (payload) => {
            if (payload.eventType === "INSERT") {
               setReservations((prev) => [payload.new as DbReservation, ...prev].slice(0, 10));
            }
         }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const openAddModal = () => {
    setEditingVehicleId(null);
    setImageFile(null);
    setNewVehicle({
      make: "",
      model: "",
      year: new Date().getFullYear(),
      license_plate: "",
      class: "Compact",
      status: "AVAILABLE",
      daily_rate_cents: 5000,
      mileage: 0,
      image_url: "",
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (car: DbVehicle) => {
    setEditingVehicleId(car.id);
    setImageFile(null);
    setNewVehicle({
      make: car.make,
      model: car.model,
      year: car.year,
      license_plate: car.license_plate,
      class: car.class,
      status: car.status as any,
      daily_rate_cents: car.daily_rate_cents,
      mileage: car.mileage || 0,
      image_url: car.image_url || "",
    });
    setIsAddModalOpen(true);
  };

  const handleDeleteVehicle = async (id: string, make: string, model: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete the ${make} ${model}?`)) return;
    try {
      const response = await fetch(`/api/vehicles?id=${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete vehicle");
      }
      // Realtime subscription handles UI removal
    } catch (err) {
      console.error("Error deleting vehicle:", err);
      alert(`Failed to delete vehicle: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!supabase) return;

      let finalImageUrl = newVehicle.image_url;
      if (imageFile) {
        try {
          const fileExt = imageFile.name.split('.').pop() || 'png';
          const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          const filePath = `${fileName}`;
          
          const { error: uploadError } = await supabase.storage.from('vehicles').upload(filePath, imageFile);
          if (!uploadError) {
            const { data: { publicUrl } } = supabase.storage.from('vehicles').getPublicUrl(filePath);
            finalImageUrl = publicUrl;
          }
        } catch (uploadErr) {
          console.warn("Could not upload image, continuing without it:", uploadErr);
        }
      }

      const payload = {
        ...newVehicle,
        image_url: finalImageUrl || VEHICLE_IMAGES[newVehicle.make] || VEHICLE_IMAGES._default,
      };

      if (editingVehicleId) {
        const response = await fetch('/api/vehicles', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingVehicleId, ...payload, fuel_level_percent: 100, battery_level_percent: 100 }),
        });
        const data = await response.json();
        if (!response.ok) {
          const errorMsg = typeof data.error === 'string' ? data.error : JSON.stringify(data);
          throw new Error(errorMsg || "Failed to update vehicle");
        }
      } else {
        const response = await fetch('/api/vehicles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, fuel_level_percent: 100, battery_level_percent: 100 }),
        });
        const data = await response.json();
        if (!response.ok) {
          const errorMsg = typeof data.error === 'string' ? data.error : JSON.stringify(data);
          throw new Error(errorMsg || "Failed to create vehicle");
        }
      }
      setIsAddModalOpen(false);
    } catch (err) {
      console.error("Error saving vehicle:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      alert(`Failed to save vehicle: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredVehicles = vehicles.filter((v) => {
    if (activeTab === "Available") return v.status === "AVAILABLE";
    if (activeTab === "Rented") return v.status === "RENTED";
    if (activeTab === "Service") return v.status === "MAINTENANCE";
    return true;
  });

  if (loading) {
    return <div className="p-10 text-center text-gray-500 font-bold">Loading inventory...</div>;
  }

  return (
    <div className="px-6 py-6 md:px-10 lg:px-16 xl:px-32 space-y-10 custom-scrollbar overflow-y-auto h-full bg-[#fbfaff]">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-4">
        <div>
          <h1 className="text-[34px] font-extrabold text-[#1a233a] tracking-tight loading-none">Car Inventory</h1>
          <p className="text-[#64748b] font-medium mt-1.5 text-[15px]">
            Managing {vehicles.length} active luxury vehicles in your fleet.
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-[#f3f5f9] p-1.5 rounded-[14px]">
             {["All Cars", "Available", "Rented", "Service"].map(tab => (
                <button 
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2.5 rounded-xl text-[13px] font-bold transition-all ${
                    activeTab === tab 
                      ? 'bg-white text-[#1a233a] shadow-sm' 
                      : 'text-[#64748b] hover:text-[#1a233a]'
                  }`}
                >
                  {tab}
                </button>
             ))}
          </div>
          <button 
            type="button"
            onClick={openAddModal} 
            className="bg-[#1a233a] text-white p-2.5 rounded-[14px] hover:bg-[#0f172a] shadow-md transition-colors"
          >
             <span className="material-symbols-outlined text-[20px]">add</span>
          </button>
        </div>
      </div>

      {/* Table Area */}
      <div className="w-full">
        {/* Headers */}
        <div className="grid grid-cols-12 gap-4 px-6 pb-5 border-b border-gray-100 uppercase tracking-[0.15em] mb-4">
          <div className="col-span-4 text-[10px] font-extrabold text-[#94a3b8]">Brand & Model</div>
          <div className="col-span-3 text-[10px] font-extrabold text-[#94a3b8]">Year / Plate</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8]">Daily Rate</div>
          <div className="col-span-2 text-[10px] font-extrabold text-[#94a3b8]">Status</div>
          <div className="col-span-1 text-[10px] font-extrabold text-[#94a3b8] text-right">Actions</div>
        </div>

        {/* Rows */}
        <div className="space-y-4">
          {filteredVehicles.map(car => {
            let accentStroke = "bg-[#4ade80]";
            let badgeStyle = "bg-[#6ee7b7] text-teal-900"; 
            
            if (car.status === "RENTED") {
              accentStroke = "bg-[#f43f5e]";
              badgeStyle = "bg-[#7f1d1d] text-white";
            } else if (car.status === "MAINTENANCE") {
              accentStroke = "bg-[#c084fc]";
              badgeStyle = "bg-[#e0e7ff] text-[#4f46e5]"; 
            } else {
               badgeStyle = "bg-[#34d399] text-[#064e3b]"; 
            }

            return (
              <div key={car.id} className="relative bg-white rounded-2xl flex items-center shadow-[0_4px_20px_-8px_rgba(0,0,0,0.05)] border border-gray-100 px-6 py-5 transition-all hover:shadow-md">
                 <div className={`absolute left-0 top-[2px] bottom-[2px] w-1.5 ${accentStroke} rounded-l-2xl`} />
                 
                 <div className="grid grid-cols-12 gap-4 w-full items-center pl-3">
                    {/* Brand & Model */}
                    <div className="col-span-4 flex items-center gap-5">
                       <div className="w-[120px] h-[76px] rounded-xl bg-gray-50 overflow-hidden shrink-0 border border-gray-100">
                          <img 
                            src={car.image_url || VEHICLE_IMAGES[car.make] || VEHICLE_IMAGES._default} 
                            alt={`${car.make} ${car.model}`} 
                            className="w-full h-full object-cover" 
                          />
                       </div>
                       <div>
                          <h4 className="text-[17px] font-bold text-[#1a233a]">{car.make} {car.model}</h4>
                          <p className="text-[12px] font-medium text-[#64748b] mt-0.5">{car.class}</p>
                       </div>
                    </div>

                    {/* Year / Plate */}
                    <div className="col-span-3">
                       <p className="text-[15px] font-bold text-[#1a233a]">{car.year}</p>
                       <p className="text-[12px] font-medium text-[#64748b] mt-0.5 uppercase tracking-wider">{car.license_plate}</p>
                    </div>

                    {/* Daily Rate */}
                    <div className="col-span-2">
                       <p className="text-[16px] font-bold text-[#1a233a]">${(car.daily_rate_cents / 100).toFixed(2)}</p>
                       <p className="text-[10px] font-bold text-[#94a3b8] uppercase mt-1 tracking-widest">USD / DAY</p>
                    </div>

                    {/* Status */}
                    <div className="col-span-2 flex items-center">
                       <span className={`inline-block px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest shadow-sm ${badgeStyle}`}>
                          {car.status}
                       </span>
                    </div>

                    {/* Actions */}
                    <div className="col-span-1 flex justify-end gap-3 text-[#cbd5e1]">
                       <button onClick={() => openEditModal(car)} type="button" className="hover:text-[#1a233a] transition-colors"><span className="material-symbols-outlined text-[20px]">edit</span></button>
                       <button onClick={() => handleDeleteVehicle(car.id, car.make, car.model)} type="button" className="hover:text-[#f43f5e] transition-colors"><span className="material-symbols-outlined text-[20px]">delete</span></button>
                    </div>
                 </div>
              </div>
            );
          })}
        </div>
        
        {filteredVehicles.length === 0 && (
           <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 border-dashed mt-4 text-gray-400">
             <span className="material-symbols-outlined text-4xl mb-2">directions_car</span>
             <p className="text-sm font-semibold">No vehicles found in this category.</p>
           </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-12 pb-10">
         <p className="text-[13px] font-semibold text-[#64748b]">Showing {filteredVehicles.length} of {vehicles.length} vehicles</p>
         
         <div className="flex items-center gap-1 bg-[#f3f5f9] p-1.5 rounded-2xl">
            <button type="button" className="w-10 h-10 flex items-center justify-center text-[#64748b] rounded-xl hover:bg-white hover:text-[#1a233a] transition-colors shadow-sm bg-white"><span className="material-symbols-outlined text-[18px]">chevron_left</span></button>
            <button type="button" className="w-10 h-10 flex items-center justify-center text-white bg-[#1a233a] rounded-xl font-bold shadow-md">1</button>
            <button type="button" className="w-10 h-10 flex items-center justify-center text-[#64748b] rounded-xl hover:bg-white hover:text-[#1a233a] transition-colors font-bold">2</button>
            <button type="button" className="w-10 h-10 flex items-center justify-center text-[#64748b] rounded-xl hover:bg-white hover:text-[#1a233a] transition-colors font-bold">3</button>
            <button type="button" className="w-10 h-10 flex items-center justify-center text-[#64748b] rounded-xl hover:bg-white hover:text-[#1a233a] transition-colors"><span className="material-symbols-outlined text-[18px]">chevron_right</span></button>
         </div>
      </div>

      {/* Add New Vehicle Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">{editingVehicleId ? "Edit Vehicle" : "Add New Vehicle"}</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveVehicle} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Make</label>
                  <input required type="text" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.make} onChange={e => setNewVehicle({...newVehicle, make: e.target.value})} placeholder="e.g. Toyota" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Model</label>
                  <input required type="text" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.model} onChange={e => setNewVehicle({...newVehicle, model: e.target.value})} placeholder="e.g. Camry" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Year</label>
                  <input required type="number" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.year} onChange={e => setNewVehicle({...newVehicle, year: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">License Plate</label>
                  <input required type="text" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.license_plate} onChange={e => setNewVehicle({...newVehicle, license_plate: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Class</label>
                  <select className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.class} onChange={e => setNewVehicle({...newVehicle, class: e.target.value})}>
                    <option value="Compact">Compact</option>
                    <option value="Luxury Sedan">Luxury Sedan</option>
                    <option value="SUVs &amp; Vans">SUVs &amp; Vans</option>
                    <option value="Electric / Hybrid">Electric / Hybrid</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
                  <select className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.status} onChange={e => setNewVehicle({...newVehicle, status: e.target.value as any})}>
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="RENTED">RENTED</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Daily Rate ($)</label>
                  <input required type="number" step="0.01" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.daily_rate_cents / 100} onChange={e => setNewVehicle({...newVehicle, daily_rate_cents: Math.round(parseFloat(e.target.value) * 100)})} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Mileage</label>
                  <input required type="number" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab]" value={newVehicle.mileage} onChange={e => setNewVehicle({...newVehicle, mileage: parseInt(e.target.value) || 0})} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Vehicle Image</label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <input type="file" accept="image/*" onChange={e => {
                      if (e.target.files && e.target.files.length > 0) {
                        setImageFile(e.target.files[0]);
                      }
                    }} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#173bab] focus:ring-1 focus:ring-[#173bab] text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[#173bab] file:text-white hover:file:bg-[#0d2673] transition-colors cursor-pointer" />
                  </div>
                  {imageFile && (
                    <div className="w-24 h-16 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                      <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3 pt-6 border-t border-gray-100">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
                  Cancel
                </button>
                <button disabled={submitting} type="submit" className="px-6 py-2.5 text-sm font-bold text-white bg-[#173bab] hover:bg-[#0d2673] rounded-lg shadow-md transition-colors disabled:opacity-50">
                  {submitting ? "Saving..." : editingVehicleId ? "Save Changes" : "Add Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

