import type { ReactNode } from "react";
import { ConsoleSearchProvider } from "./_components/ConsoleSearch";
import { Sidebar } from "./_components/Sidebar";
import { TopBar } from "./_components/TopBar";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <ConsoleSearchProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <TopBar />
          <main className="flex-1 min-w-0 overflow-hidden">{children}</main>
        </div>
      </div>
    </ConsoleSearchProvider>
  );
}
