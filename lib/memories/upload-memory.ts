import imageCompression from "browser-image-compression";

import { createBrowserSupabaseClient } from "@/lib/supabase/client";

import { memoriesConfig } from "./config";

export async function uploadMemory(
  file: File,
  name?: string
) {
  const supabase = createBrowserSupabaseClient();

  const compressed = await imageCompression(file, {
    maxSizeMB: memoriesConfig.maxImageSizeMB,
    maxWidthOrHeight: 1800,
    useWebWorker: true,
  });

  const fileName = `${Date.now()}-${crypto.randomUUID()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(memoriesConfig.bucket)
    .upload(fileName, compressed, {
      contentType: "image/webp",
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from(memoriesConfig.bucket)
    .getPublicUrl(fileName);

  const { error: insertError } = await supabase
    .from("memories")
    .insert({
      name: name || null,
      image_url: data.publicUrl,
      approved: false,
      event: memoriesConfig.event,
    });

  if (insertError) throw insertError;

  return data.publicUrl;
}