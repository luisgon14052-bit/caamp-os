"use client";

import { useEffect, useState } from "react";
import { WeekHeader } from "@/components/schedule/week-header";
import { DayColumn } from "@/components/schedule/day-column";
import { ScheduleDialog } from "@/components/schedule/schedule-dialog";
import { getScheduleItems } from "@/lib/services/schedule";

const DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

export default function SchedulePage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);

  async function loadSchedule() {
    try {
      const data = await getScheduleItems();
      setItems(data ?? []);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadSchedule();
  }, []);
  useEffect(() => {
  if (!dialogOpen) {
    loadSchedule();
  }
}, [dialogOpen]);
console.log("Render SchedulePage");
  return (
    <>
      <div className="p-10 space-y-8">
        <WeekHeader />

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {DAYS.map((day) => (
            <DayColumn
              key={day}
              day={day}
              items={items.filter((item) => item.day === day)}
              onAdd={() => {
                setSelectedItem(null);
                setSelectedDay(day);
                setDialogOpen(true);
              }}
              onEdit={(item) => {
  console.log("EDIT", item);

  setSelectedItem(item);
  setSelectedDay(item.day);
  setDialogOpen(true);
}}
            />
          ))}
        </div>
      </div>

      <ScheduleDialog
  open={dialogOpen}
  onOpenChange={setDialogOpen}
  day={selectedDay}
  item={selectedItem}
  onSaved={loadSchedule}
/>
    </>
  );
}
