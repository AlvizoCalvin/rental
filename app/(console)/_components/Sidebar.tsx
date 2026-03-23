"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  icon: string;
};

const primaryNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "space_dashboard" },
  { href: "/inventory", label: "Inventory", icon: "directions_car" },
  { href: "/bookings", label: "Bookings", icon: "event_available" },
  { href: "/reports", label: "Reports", icon: "bar_chart" },
];



function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 lg:w-64 flex flex-col border-none sticky top-0 h-screen shrink-0 bg-[#f4f6fa]">
      {/* Brand / Logo */}
      <div className="px-6 pt-8 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0a23a0] flex items-center justify-center text-white shadow-sm shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              directions_car
            </span>
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-[#1a233a] leading-none mb-1 tracking-tight">
              DriveFlow
            </h1>
            <p className="text-[9px] uppercase tracking-widest text-[#64748b] font-bold leading-none">
              Car Rental Management
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 space-y-2 mt-2">
        {primaryNav.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "flex items-center gap-3 px-4 py-3 bg-[#0a23a0] text-white rounded-xl shadow-sm shadow-[#0a23a0]/20 font-bold"
                  : "flex items-center gap-3 px-4 py-3 text-[#3a4a6b] hover:bg-[#e6ebf5] transition-colors rounded-xl font-medium"
              }
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={
                  active
                    ? { fontVariationSettings: "'FILL' 1" }
                    : { fontVariationSettings: "'FILL' 0" }
                }
              >
                {item.icon}
              </span>
              <span className="text-sm">{item.label}</span>
            </Link>
          );
        })}
      </nav>


    </aside>
  );
}
