import { supabase } from "@/lib/supabase";
import type { Tables, TablesInsert } from "@/types/database";

export type StudioClass = Tables<"classes">;

export async function getClasses() {
  const { data, error } = await supabase.from("classes").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function saveClass(id: string | null, values: TablesInsert<"classes">) {
  const { error } = id
    ? await supabase.from("classes").update(values).eq("id", id)
    : await supabase.from("classes").insert({ ...values, active: true });
  if (error) throw error;
}
