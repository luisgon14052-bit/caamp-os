import { supabase } from "@/lib/supabase";
import type { Tables, TablesInsert, TablesUpdate } from "@/types/database";

export type ScheduleItem = Tables<"schedule_items">;

export async function getScheduleItems(scheduleId: string) {
  const { data, error } = await supabase
    .from("schedule_items")
    .select("*")
    .eq("schedule_id", scheduleId)
    .order("start_time");

  if (error) throw error;
  return data;
}

export async function createScheduleItem(item: TablesInsert<"schedule_items">) {
  const { error } = await supabase.from("schedule_items").insert(item);
  if (error) throw error;
}

export async function updateScheduleItem(id: string, updates: TablesUpdate<"schedule_items">) {
  const { error } = await supabase.from("schedule_items").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteScheduleItem(id: string) {
  const { error } = await supabase.from("schedule_items").delete().eq("id", id);
  if (error) throw error;
}
