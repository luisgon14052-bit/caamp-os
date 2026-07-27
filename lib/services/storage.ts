import { supabase } from "@/lib/supabase";

export async function uploadCoachPhoto(
  file: File,
  coachId: string
) {
  const extension = file.name.split(".").pop();

  const fileName = `${coachId}.${extension}`;

  const { error } = await supabase.storage
    .from("coach-photos")
    .upload(fileName, file, {
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from("coach-photos")
    .getPublicUrl(fileName);

  return data.publicUrl;
}