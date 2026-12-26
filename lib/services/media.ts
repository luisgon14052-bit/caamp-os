import { supabase } from "@/lib/supabase";
import type { Tables, TablesInsert, TablesUpdate } from "@/types/database";

export type Media = Tables<"media">;

export async function getMedia() {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createMedia(media: TablesInsert<"media">) {
  const { error } = await supabase.from("media").insert(media);
  if (error) throw error;
}

export async function updateMedia(id: string, updates: TablesUpdate<"media">) {
  const { error } = await supabase.from("media").update(updates).eq("id", id);
  if (error) throw error;
}

/** Un cumpleaños es un anuncio de un solo día que la TV dibuja sola: no lleva archivo, solo el nombre. */
const BIRTHDAY = "cumple:";
export const isBirthday = (media: Media) => Boolean(media.url?.startsWith(BIRTHDAY));

export async function createBirthday(name: string, day: string) {
  await createMedia({ name, url: BIRTHDAY + name, type: "image", active: true, starts_on: day, ends_on: day, seconds: 20 });
}

export async function deleteMedia(media: Media) {
  const { error } = await supabase.from("media").delete().eq("id", media.id);
  if (error) throw error;

  const file = media.url?.split("/public/media/")[1];
  if (file) await supabase.storage.from("media").remove([decodeURIComponent(file)]);
}
