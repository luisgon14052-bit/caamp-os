"use server"

import { revalidatePath } from "next/cache"

import {
  duplicatePreviousWeek,
  publishWeek,
  saveScheduleSlots,
} from "@/lib/schedule/queries"
import type { SaveSchedulePayload } from "@/lib/schedule/types"

export type ScheduleActionResult = {
  success: boolean
  message: string
}

function validatePayload(payload: SaveSchedulePayload): string | null {
  if (!payload.weekStart) {
    return "Week start is required."
  }

  for (const slot of payload.slots) {
    if (slot.dayOfWeek < 0 || slot.dayOfWeek > 6) {
      return "Each class must belong to a valid day of the week."
    }

    if (!slot.startTime) {
      return "Each class needs a start time."
    }

    if (!Number.isFinite(slot.capacity) || slot.capacity < 1) {
      return "Capacity must be at least 1."
    }
  }

  return null
}

export async function saveScheduleAction(
  payload: SaveSchedulePayload
): Promise<ScheduleActionResult> {
  const validationError = validatePayload(payload)
  if (validationError) {
    return { success: false, message: validationError }
  }

  try {
    await saveScheduleSlots(payload.weekStart, payload.slots)
    revalidatePath("/schedule")
    return { success: true, message: "Schedule saved." }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to save schedule.",
    }
  }
}

export async function duplicatePreviousWeekAction(
  weekStart: string
): Promise<ScheduleActionResult> {
  try {
    await duplicatePreviousWeek(weekStart)
    revalidatePath("/schedule")
    return { success: true, message: "Previous week duplicated." }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to duplicate previous week.",
    }
  }
}

export async function publishWeekAction(
  weekStart: string
): Promise<ScheduleActionResult> {
  try {
    await publishWeek(weekStart)
    revalidatePath("/schedule")
    return { success: true, message: "Week published." }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to publish week.",
    }
  }
}
