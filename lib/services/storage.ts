import { supabase } from "@/lib/supabase";

/** Cada foto lleva nombre nuevo para que la TV no se quede con la anterior guardada. */
export async function uploadCoachPhoto(photo: Blob, coachId: string) {
  const fileName = `${coachId}-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from("coach-photos")
    .upload(fileName, photo, { contentType: "image/jpeg", cacheControl: "31536000" });

  if (error) throw error;

  return supabase.storage.from("coach-photos").getPublicUrl(fileName).data.publicUrl;
}
