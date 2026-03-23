"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useConsoleSearch } from "./ConsoleSearch";

function getTopbarCopy(pathname: string) {
  if (pathname.startsWith("/bookings")) {
    return {
      title: "Management Console",
      subtitle: "System Admin",
      placeholder: "Search reservations...",
    };
  }

  if (pathname.startsWith("/customers")) {
    return {
      title: "Management Console",
      subtitle: "System Admin",
      placeholder: "Search customers, bookings, or VIN...",
    };
  }

  return {
    title: "Management Console",
    subtitle: "System Admin",
    placeholder: "Search vehicle, booking ID, or customer...",
  };
}

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const copy = getTopbarCopy(pathname);
  const { query, setQuery } = useConsoleSearch();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="h-20 flex items-center justify-between px-10 sticky top-0 bg-[#fbfaff] border-b border-gray-100 z-10 shrink-0">
      <div className="flex-1 max-w-xl">
        {/* Search bar removed per user request */}
      </div>

      <div className="flex items-center gap-6 ml-10">
        {/* Admin Profile Dropdown */}
        <div className="relative flex items-center" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-3 text-left focus:outline-none rounded-lg p-1 hover:bg-[#f4f7fa] transition-colors group"
          >
            <div className="text-right">
              <p className="text-sm font-extrabold text-[#1a233a] leading-tight group-hover:text-[#0a23a0] transition-colors">{copy.title}</p>
              <p className="text-[10px] text-[#0a23a0] font-black mt-0.5 uppercase tracking-widest">
                {copy.subtitle}
              </p>
            </div>
            <div className="relative flex-shrink-0">
              <img
                className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm group-hover:border-[#0a23a0]/10 transition-colors"
                alt="System Admin profile avatar"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCUPMyzXrDo1BnOe59t0cvS2-wkueftqb5CSEri_3cHTgt72i0yNB7Vz09veZ7d4F8GppYNnpnKv9zBO0Iybd8GxCenm-O26SoB1y_rwJYBacgMGh8mtQkpCmsUuXjchCf16QVmFcPowamaSCS-WtsCLEbQxcFmifSsxDkashy3FQziFrl-yeYs0DhxTvxEvPV0SkET3Hz17HN6mRtGAe2VCFkT4_gB0xqYX9kXsxe0VNYXYbDwAX9nNfcuuHmy2i9sEtwKZfFEldDV"
              />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
            </div>
            <span className={`material-symbols-outlined text-gray-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}>
              expand_more
            </span>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute top-14 right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  router.push("/settings");
                }}
                className="w-full text-left px-4 py-3 text-sm font-semibold text-[#1a233a] hover:bg-[#f4f7fa] hover:text-[#0a23a0] flex items-center gap-3 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">settings</span>
                Settings
              </button>
              
              <div className="h-[1px] bg-gray-100 my-1 mx-2"></div>
              
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  // In a real app, clear session here. For now, route to home.
                  router.push("/");
                }}
                className="w-full text-left px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
