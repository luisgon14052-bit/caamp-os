import { SCHEDULE_TABLES } from "@/lib/schedule/constants"
import {
  normalizeTimeValue,
  toDateOnlyString,
} from "@/lib/schedule/dates"
import type {
  CoachOption,
  SchedulePageData,
  ScheduleSlot,
  ScheduleWeek,
  WorkoutOption,
} from "@/lib/schedule/types"
import { createServerSupabaseClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

type ScheduleSlotRow = Database["public"]["Tables"]["schedule_slots"]["Row"]
type ScheduleWeekRow = Database["public"]["Tables"]["schedule_weeks"]["Row"]

function mapSlot(row: ScheduleSlotRow): ScheduleSlot {
  return {
    id: row.id,
    dayOfWeek: row.day_of_week,
    startTime: normalizeTimeValue(row.start_time),
    coachId: row.coach_id,
    workoutId: row.workout_id,
    capacity: row.capacity,
    sortOrder: row.sort_order,
  }
}

function mapWeek(row: ScheduleWeekRow | null, weekStart: string): ScheduleWeek {
  if (!row) {
    return {
      id: null,
      weekStart,
      status: "draft",
      publishedAt: null,
    }
  }

  return {
    id: row.id,
    weekStart: row.week_start,
    status: row.status,
    publishedAt: row.published_at,
  }
}

export async function getCoaches(): Promise<CoachOption[]> {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from(SCHEDULE_TABLES.coaches)
    .select("id, name")
    .eq("is_active", true)
    .order("name")

  if (error) {
    throw new Error(`Failed to load coaches: ${error.message}`)
  }

  return data
}

export async function getWorkouts(): Promise<WorkoutOption[]> {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from(SCHEDULE_TABLES.workouts)
    .select("id, name")
    .eq("is_active", true)
    .order("name")

  if (error) {
    throw new Error(`Failed to load workouts: ${error.message}`)
  }

  return data
}

async function getWeekByStart(weekStart: string): Promise<ScheduleWeekRow | null> {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from(SCHEDULE_TABLES.weeks)
    .select("*")
    .eq("week_start", weekStart)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load schedule week: ${error.message}`)
  }

  return data
}

async function getSlotsForWeek(weekId: string): Promise<ScheduleSlot[]> {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from(SCHEDULE_TABLES.slots)
    .select("*")
    .eq("week_id", weekId)
    .order("day_of_week")
    .order("sort_order")
    .order("start_time")

  if (error) {
    throw new Error(`Failed to load schedule slots: ${error.message}`)
  }

  return data.map(mapSlot)
}

export async function getSchedulePageData(
  weekStartDate: Date
): Promise<SchedulePageData> {
  const weekStart = toDateOnlyString(weekStartDate)
  const [coaches, workouts, weekRow] = await Promise.all([
    getCoaches(),
    getWorkouts(),
    getWeekByStart(weekStart),
  ])

  const week = mapWeek(weekRow, weekStart)
  const slots = weekRow ? await getSlotsForWeek(weekRow.id) : []

  return {
    week,
    slots,
    coaches,
    workouts,
  }
}

export async function ensureDraftWeek(weekStart: string): Promise<ScheduleWeekRow> {
  const existing = await getWeekByStart(weekStart)
  if (existing) {
    return existing
  }

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from(SCHEDULE_TABLES.weeks)
    .insert({ week_start: weekStart, status: "draft" })
    .select("*")
    .single()

  if (error) {
    throw new Error(`Failed to create schedule week: ${error.message}`)
  }

  return data
}

export async function saveScheduleSlots(
  weekStart: string,
  slots: Array<{
    id?: string
    dayOfWeek: number
    startTime: string
    coachId: string | null
    workoutId: string | null
    capacity: number
    sortOrder: number
  }>
): Promise<void> {
  const week = await ensureDraftWeek(weekStart)
  const supabase = createServerSupabaseClient()

  const { data: existingSlots, error: existingError } = await supabase
    .from(SCHEDULE_TABLES.slots)
    .select("id")
    .eq("week_id", week.id)

  if (existingError) {
    throw new Error(`Failed to load existing slots: ${existingError.message}`)
  }

  const incomingIds = new Set(
    slots.map((slot) => slot.id).filter((id): id is string => Boolean(id))
  )
  const idsToDelete = existingSlots
    .map((slot) => slot.id)
    .filter((id) => !incomingIds.has(id))

  if (idsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from(SCHEDULE_TABLES.slots)
      .delete()
      .in("id", idsToDelete)

    if (deleteError) {
      throw new Error(`Failed to delete removed slots: ${deleteError.message}`)
    }
  }

  const rows = slots.map((slot) => ({
    id: slot.id,
    week_id: week.id,
    day_of_week: slot.dayOfWeek,
    start_time: slot.startTime,
    coach_id: slot.coachId,
    workout_id: slot.workoutId,
    capacity: slot.capacity,
    sort_order: slot.sortOrder,
  }))

  if (rows.length === 0) {
    return
  }

  const { error: upsertError } = await supabase
    .from(SCHEDULE_TABLES.slots)
    .upsert(rows, { onConflict: "id" })

  if (upsertError) {
    throw new Error(`Failed to save schedule slots: ${upsertError.message}`)
  }

  const { error: touchWeekError } = await supabase
    .from(SCHEDULE_TABLES.weeks)
    .update({ updated_at: new Date().toISOString() })
    .eq("id", week.id)

  if (touchWeekError) {
    throw new Error(`Failed to update schedule week: ${touchWeekError.message}`)
  }
}

export async function duplicatePreviousWeek(weekStart: string): Promise<void> {
  const currentWeekStart = new Date(`${weekStart}T00:00:00`)
  const previousWeekStart = new Date(currentWeekStart)
  previousWeekStart.setDate(previousWeekStart.getDate() - 7)
  const previousWeekStartValue = toDateOnlyString(previousWeekStart)

  const previousWeek = await getWeekByStart(previousWeekStartValue)
  if (!previousWeek) {
    throw new Error("No schedule found for the previous week.")
  }

  const previousSlots = await getSlotsForWeek(previousWeek.id)
  if (previousSlots.length === 0) {
    throw new Error("The previous week has no classes to duplicate.")
  }

  const week = await ensureDraftWeek(weekStart)
  const supabase = createServerSupabaseClient()

  const { error: clearError } = await supabase
    .from(SCHEDULE_TABLES.slots)
    .delete()
    .eq("week_id", week.id)

  if (clearError) {
    throw new Error(`Failed to clear current week: ${clearError.message}`)
  }

  const duplicatedRows = previousSlots.map((slot) => ({
    week_id: week.id,
    day_of_week: slot.dayOfWeek,
    start_time: slot.startTime,
    coach_id: slot.coachId,
    workout_id: slot.workoutId,
    capacity: slot.capacity,
    sort_order: slot.sortOrder,
  }))

  const { error: insertError } = await supabase
    .from(SCHEDULE_TABLES.slots)
    .insert(duplicatedRows)

  if (insertError) {
    throw new Error(`Failed to duplicate previous week: ${insertError.message}`)
  }

  const { error: touchWeekError } = await supabase
    .from(SCHEDULE_TABLES.weeks)
    .update({
      status: "draft",
      published_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", week.id)

  if (touchWeekError) {
    throw new Error(`Failed to update duplicated week: ${touchWeekError.message}`)
  }
}

export async function publishWeek(weekStart: string): Promise<void> {
  const week = await getWeekByStart(weekStart)

  if (!week) {
    throw new Error("Save the schedule before publishing this week.")
  }

  const slots = await getSlotsForWeek(week.id)
  if (slots.length === 0) {
    throw new Error("Add at least one class before publishing this week.")
  }

  const supabase = createServerSupabaseClient()
  const publishedAt = new Date().toISOString()

  const { error } = await supabase
    .from(SCHEDULE_TABLES.weeks)
    .update({
      status: "published",
      published_at: publishedAt,
      updated_at: publishedAt,
    })
    .eq("id", week.id)

  if (error) {
    throw new Error(`Failed to publish week: ${error.message}`)
  }
}
