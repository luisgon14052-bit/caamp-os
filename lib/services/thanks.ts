import { supabase } from "@/lib/supabase";
import type { Tables, TablesUpdate } from "@/types/database";

/** Mensajes de fin de año. Los clientes los escriben en /gracias y el equipo decide cuáles salen en la TV. */
export type ThanksMessage = Tables<"thanks_messages">;
export type ThanksSettings = Tables<"thanks_settings">;
export type ThanksStatus = ThanksMessage["status"];

export async function getThanks(status: ThanksStatus) {
  const { data, error, count } = await supabase
    .from("thanks_messages")
    .select("*", { count: "exact" })
    .eq("status", status)
    // Por aprobar: primero el que lleva más tiempo esperando. Los demás: lo último que se movió.
    .order(status === "pending" ? "created_at" : "updated_at", { ascending: status === "pending" })
    .limit(100);
  if (error) throw error;
  return { messages: data, total: count ?? data.length };
}

export async function setThanksStatus(id: string, status: ThanksStatus) {
  const { data, error } = await supabase.from("thanks_messages").update({ status }).eq("id", id).select("id");
  if (error) throw error;
  if (!data.length) throw new Error("No se cambió ningún mensaje");
}

export async function getThanksSettings() {
  const { data, error } = await supabase.from("thanks_settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

export async function updateThanksSettings(changes: TablesUpdate<"thanks_settings">) {
  const { data, error } = await supabase.from("thanks_settings").update(changes).eq("id", 1).select().single();
  if (error) throw error;
  return data;
}
