"use client"

import { Plus } from "lucide-react"

import { ScheduleSlotCard } from "@/components/schedule/schedule-slot-card"
import { Button } from "@/components/ui/button"
import { formatDayHeading } from "@/lib/schedule/dates"
import type {
  CoachOption,
  ScheduleSlot,
  WorkoutOption,
} from "@/lib/schedule/types"

type DayColumnProps = {
  dayOfWeek: number
  dayLabel: string
  weekStart: Date
  slots: ScheduleSlot[]
  coaches: CoachOption[]
  workouts: WorkoutOption[]
  onSlotChange: (slotId: string, updates: Partial<ScheduleSlot>) => void
  onSlotRemove: (slotId: string) => void
  onAddSlot: (dayOfWeek: number) => void
}

export function DayColumn({
  dayOfWeek,
  dayLabel,
  weekStart,
  slots,
  coaches,
  workouts,
  onSlotChange,
  onSlotRemove,
  onAddSlot,
}: DayColumnProps) {
  return (
    <section className="flex min-w-[280px] flex-1 flex-col rounded-3xl border border-border/50 bg-muted/10 p-3 sm:min-w-[300px]">
      <header className="mb-3 px-1">
        <p className="text-sm font-semibold tracking-tight">{dayLabel}</p>
        <p className="text-xs text-muted-foreground">
          {formatDayHeading(weekStart, dayOfWeek)}
        </p>
      </header>

      <div className="flex flex-1 flex-col gap-3">
        {slots.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/20 px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">No classes scheduled</p>
          </div>
        ) : (
          slots.map((slot) => (
            <ScheduleSlotCard
              key={slot.id}
              slot={slot}
              coaches={coaches}
              workouts={workouts}
              onChange={onSlotChange}
              onRemove={onSlotRemove}
            />
          ))
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        className="mt-3 w-full border-dashed bg-background/30"
        onClick={() => onAddSlot(dayOfWeek)}
      >
        <Plus className="size-4" />
        Add class
      </Button>
    </section>
  )
}
