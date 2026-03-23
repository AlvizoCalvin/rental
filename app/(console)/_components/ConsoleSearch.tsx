"use client";

import { createContext, useContext, useMemo, useState } from "react";

type ConsoleSearchContextValue = {
  query: string;
  setQuery: (next: string) => void;
  clear: () => void;
};

const ConsoleSearchContext = createContext<ConsoleSearchContextValue | null>(
  null,
);

export function ConsoleSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [query, setQuery] = useState("");

  const value = useMemo<ConsoleSearchContextValue>(() => {
    return {
      query,
      setQuery,
      clear: () => setQuery(""),
    };
  }, [query]);

  return (
    <ConsoleSearchContext.Provider value={value}>
      {children}
    </ConsoleSearchContext.Provider>
  );
}

export function useConsoleSearch() {
  const ctx = useContext(ConsoleSearchContext);
  if (!ctx) {
    throw new Error("useConsoleSearch must be used within ConsoleSearchProvider");
  }
  return ctx;
}
