import type { WeekStatus } from "@/types/database"

export type CoachOption = {
  id: string
  name: string
}

export type WorkoutOption = {
  id: string
  name: string
}

export type ScheduleSlot = {
  id: string
  dayOfWeek: number
  startTime: string
  coachId: string | null
  workoutId: string | null
  capacity: number
  sortOrder: number
}

export type ScheduleWeek = {
  id: string | null
  weekStart: string
  status: WeekStatus
  publishedAt: string | null
}

export type SchedulePageData = {
  week: ScheduleWeek
  slots: ScheduleSlot[]
  coaches: CoachOption[]
  workouts: WorkoutOption[]
}

export type ScheduleSlotInput = {
  id?: string
  dayOfWeek: number
  startTime: string
  coachId: string | null
  workoutId: string | null
  capacity: number
  sortOrder: number
}

export type SaveSchedulePayload = {
  weekStart: string
  slots: ScheduleSlotInput[]
}
