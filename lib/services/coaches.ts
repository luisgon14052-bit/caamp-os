import { supabase } from "@/lib/supabase";
import type { Tables, TablesUpdate } from "@/types/database";

export type Coach = Tables<"coaches">;

/** Incluye a los inactivos: siguen apareciendo en semanas anteriores. */
export async function getAllCoaches() {
  const { data, error } = await supabase.from("coaches").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function createCoach(name: string) {
  const { error } = await supabase
    .from("coaches")
    .insert({ name, color: "#8B5CF6", active: true });
  if (error) throw error;
}

export async function updateCoach(id: string, updates: TablesUpdate<"coaches">) {
  const { error } = await supabase.from("coaches").update(updates).eq("id", id);
  if (error) throw error;
}
