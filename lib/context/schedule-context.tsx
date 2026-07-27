"use client";

import { createContext, useContext, useState } from "react";

type ScheduleContextType = {
  scheduleId: string;
  setScheduleId: (id: string) => void;
};

const ScheduleContext = createContext<ScheduleContextType | null>(null);

export function ScheduleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [scheduleId, setScheduleId] = useState(
    "147fd889-3259-44e6-b52d-c52be3586eca"
  );

  return (
    <ScheduleContext.Provider
      value={{
        scheduleId,
        setScheduleId,
      }}
    >
      {children}
    </ScheduleContext.Provider>
  );
}

export function useSchedule() {
  const context = useContext(ScheduleContext);

  if (!context) {
    throw new Error("useSchedule must be used inside ScheduleProvider");
  }

  return context;
}