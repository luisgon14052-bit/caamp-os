import { supabase } from "@/lib/supabase";

export async function createScheduleItem(item: {
  schedule_id?: string | null;
  day: string;
  start_time: string;
  coach_id?: string | null;
  class_id?: string | null;
  capacity?: number | null;
  notes?: string | null;
  duration?: number | null;
}) {
  const { error } = await supabase
    .from("schedule_items")
    .insert(item);

  if (error) throw error;
}

export async function getScheduleItems(scheduleId?: string) {
  let query = supabase
    .from("schedule_items")
    .select(`
      *,
      classes (
        id,
        name,
        color
      ),
      coaches (
        id,
        name,
        color
      )
    `)
    .order("start_time");

  if (scheduleId) {
    query = query.eq("schedule_id", scheduleId);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data;
}

export async function getScheduleItem(id: string) {
  const { data, error } = await supabase
    .from("schedule_items")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;

  return data;
}

export async function updateScheduleItem(
  id: string,
  updates: {
    day?: string;
    start_time?: string;
    coach_id?: string | null;
    class_id?: string | null;
    capacity?: number | null;
    notes?: string | null;
    duration?: number | null;
  }
) {
  const { error } = await supabase
    .from("schedule_items")
    .update(updates)
    .eq("id", id);

  if (error) throw error;
}

export async function deleteScheduleItem(id: string) {
  const { error } = await supabase
    .from("schedule_items")
    .delete()
    .eq("id", id);

  if (error) throw error;
}