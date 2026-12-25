import { supabase } from "@/lib/supabase";
import type { Tables } from "@/types/database";

export type TvControl = Tables<"tv_control">;
export type TvView = "auto" | "next" | "class" | "list" | "progress" | "rain" | "ad" | "thanks";

export async function getTvControl() {
  const { data, error } = await supabase.from("tv_control").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

export async function sendToTv(view: TvView, options: { mediaId?: string; hold?: boolean } = {}) {
  const { data, error } = await supabase
    .from("tv_control")
    .update({
      view,
      media_id: options.mediaId ?? null,
      hold: options.hold ?? false,
      sent_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select()
    .single();
  if (error) throw error;
  return data;
}
