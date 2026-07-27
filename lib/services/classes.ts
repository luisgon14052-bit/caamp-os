import { supabase } from "@/lib/supabase";

export async function getClasses() {
  const { data, error } = await supabase
    .from("classes")
    .select("*");

  console.log("DATA:", data);
  console.log("ERROR:", error);

  if (error) throw error;

  return data;
}