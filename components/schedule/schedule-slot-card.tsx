"use client"

import { Trash2 } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import type {
  CoachOption,
  ScheduleSlot,
  WorkoutOption,
} from "@/lib/schedule/types"
import { cn } from "@/lib/utils"

type ScheduleSlotCardProps = {
  slot: ScheduleSlot
  coaches: CoachOption[]
  workouts: WorkoutOption[]
  onChange: (slotId: string, updates: Partial<ScheduleSlot>) => void
  onRemove: (slotId: string) => void
}

const UNASSIGNED_VALUE = "__unassigned__"

export function ScheduleSlotCard({
  slot,
  coaches,
  workouts,
  onChange,
  onRemove,
}: ScheduleSlotCardProps) {
  return (
    <article
      className={cn(
        "group rounded-2xl border border-border/60 bg-card/70 p-4 shadow-sm transition-all duration-200",
        "hover:border-border hover:bg-card hover:shadow-md hover:shadow-black/10"
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium tracking-wide text-emerald-300 uppercase">
          Class
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="opacity-0 transition-opacity group-hover:opacity-100"
          onClick={() => onRemove(slot.id)}
          aria-label="Remove class"
        >
          <Trash2 className="size-4 text-muted-foreground" />
        </Button>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`start-${slot.id}`} className="text-xs text-muted-foreground">
            Start Time
          </Label>
          <Input
            id={`start-${slot.id}`}
            type="time"
            value={slot.startTime}
            onChange={(event) =>
              onChange(slot.id, { startTime: event.target.value })
            }
            className="w-full bg-background/60"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Coach</Label>
          <Select
            value={slot.coachId ?? UNASSIGNED_VALUE}
            onValueChange={(value) =>
              onChange(slot.id, {
                coachId: value === UNASSIGNED_VALUE ? null : value,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select coach" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
              {coaches.map((coach) => (
                <SelectItem key={coach.id} value={coach.id}>
                  {coach.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Workout</Label>
          <Select
            value={slot.workoutId ?? UNASSIGNED_VALUE}
            onValueChange={(value) =>
              onChange(slot.id, {
                workoutId: value === UNASSIGNED_VALUE ? null : value,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select workout" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
              {workouts.map((workout) => (
                <SelectItem key={workout.id} value={workout.id}>
                  {workout.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`capacity-${slot.id}`} className="text-xs text-muted-foreground">
            Capacity
          </Label>
          <Input
            id={`capacity-${slot.id}`}
            type="number"
            min={1}
            value={slot.capacity}
            onChange={(event) =>
              onChange(slot.id, {
                capacity: Number(event.target.value) || 1,
              })
            }
            className="w-full bg-background/60"
          />
        </div>
      </div>
    </article>
  )
}
