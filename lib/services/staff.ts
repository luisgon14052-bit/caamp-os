import { supabase } from "@/lib/supabase";

export async function getStaff() {
  const { data, error } = await supabase.from("staff").select("*").order("email");
  if (error) throw error;
  return data;
}

export async function addStaff(email: string, name: string) {
  const { error } = await supabase
    .from("staff")
    .insert({ email: email.trim().toLowerCase(), name: name.trim() || null });
  if (error) throw error;
}

export async function removeStaff(email: string) {
  const { error } = await supabase.from("staff").delete().eq("email", email);
  if (error) throw error;
}
