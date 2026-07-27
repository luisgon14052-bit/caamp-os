
import { supabase } from "@/lib/supabase";

export async function getCoaches() {
  const { data, error } = await supabase
    .from("coaches")
    .select("*")
    .eq("active", true)
    .order("name");

  if (error) throw error;

  return data;
}

export async function createCoach(
  name: string,
  color: string
) {
  const { data, error } = await supabase
    .from("coaches")
    .insert({
      name,
      color,
      active: true,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function updateCoachPhoto(
  id: string,
  photoUrl: string
) {
  const { error } = await supabase
    .from("coaches")
    .update({
      photo_url: photoUrl,
    })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteCoach(id: string) {
  const { error } = await supabase
    .from("coaches")
    .delete()
    .eq("id", id);

  if (error) throw error;
}