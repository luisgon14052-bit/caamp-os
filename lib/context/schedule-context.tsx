"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { addDays, getMonday } from "@/lib/dates";

type ScheduleContextType = {
  weekStart: Date;
  moveWeek: (weeks: number) => void;
  goToToday: () => void;
};

const ScheduleContext = createContext<ScheduleContextType | null>(null);

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
  const [weekStart, setWeekStart] = useState(() => getMonday());

  const value = useMemo(
    () => ({
      weekStart,
      moveWeek: (weeks: number) => setWeekStart((current) => addDays(current, weeks * 7)),
      goToToday: () => setWeekStart(getMonday()),
    }),
    [weekStart]
  );

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
