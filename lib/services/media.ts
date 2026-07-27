import { supabase } from "@/lib/supabase";

export async function getMedia() {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
}

export async function createMedia(
  name: string,
  type: string,
  url: string
) {
  const { data, error } = await supabase
    .from("media")
    .insert({
      name,
      type,
      url,
      active: true,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function deleteMedia(id: string) {
  const { error } = await supabase
    .from("media")
    .delete()
    .eq("id", id);

  if (error) throw error;
}