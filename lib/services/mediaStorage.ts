import { supabase } from "@/lib/supabase";

export async function uploadMedia(file: File) {
  const extension = file.name.split(".").pop();

  const fileName = `${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("media")
    .upload(fileName, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("media")
    .getPublicUrl(fileName);

  return data.publicUrl;
}