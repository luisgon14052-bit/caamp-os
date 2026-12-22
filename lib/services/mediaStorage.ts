import { supabase } from "@/lib/supabase";

export async function uploadMedia(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const fileName = `${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("media")
    .upload(fileName, file, { contentType: file.type, cacheControl: "31536000" });

  if (error) throw error;

  return supabase.storage.from("media").getPublicUrl(fileName).data.publicUrl;
}
