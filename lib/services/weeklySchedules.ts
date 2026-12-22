import { supabase } from "@/lib/supabase";

export async function getWeek(weekStart: string) {
  const { data, error } = await supabase
    .from("weekly_schedules")
    .select("*")
    .eq("week_start", weekStart)
    .order("id")
    .limit(1);

  if (error) throw error;
  return data[0] ?? null;
}

export async function ensureWeek(weekStart: string) {
  const existing = await getWeek(weekStart);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("weekly_schedules")
    .insert({ week_start: weekStart, published: false })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Puede haber varias semanas publicadas: la TV elige la que toca por fecha. */
export async function setPublished(scheduleId: string, published: boolean) {
  const { error } = await supabase
    .from("weekly_schedules")
    .update({ published })
    .eq("id", scheduleId);

  if (error) throw error;
}

export async function getPublishedWeeks() {
  const { data, error } = await supabase
    .from("weekly_schedules")
    .select("*")
    .eq("published", true)
    .order("week_start", { ascending: false });

  if (error) throw error;
  return data;
}

/** Copia a `target` la semana con clases más reciente anterior a esa fecha. */
export async function copyPreviousWeek(target: string) {
  const { data: weeks, error } = await supabase
    .from("weekly_schedules")
    .select("*")
    .lt("week_start", target)
    .order("week_start", { ascending: false })
    .limit(12);

  if (error) throw error;

  for (const week of weeks) {
    const { data: items, error: itemsError } = await supabase
      .from("schedule_items")
      .select("*")
      .eq("schedule_id", week.id);

    if (itemsError) throw itemsError;
    if (!items.length) continue;

    const schedule = await ensureWeek(target);
    const rows = items.map((item) => ({
      day: item.day,
      start_time: item.start_time,
      coach_id: item.coach_id,
      coach2_id: item.coach2_id,
      class_id: item.class_id,
      capacity: item.capacity,
      duration: item.duration,
      notes: item.notes,
      schedule_id: schedule.id,
    }));

    const { error: insertError } = await supabase.from("schedule_items").insert(rows);
    if (insertError) throw insertError;
    return rows.length;
  }

  return 0;
}
