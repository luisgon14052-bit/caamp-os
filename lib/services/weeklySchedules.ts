import { supabase } from "@/lib/supabase";

export async function publishSchedule(scheduleId: string) {
  await supabase
    .from("weekly_schedules")
    .update({ published: false })
    .gt("week_start", "1900-01-01");

  const { error } = await supabase
    .from("weekly_schedules")
    .update({ published: true })
    .eq("id", scheduleId);

  if (error) throw error;
}

export async function createWeeklySchedule(weekStart: string) {
  const { data, error } = await supabase
    .from("weekly_schedules")
    .insert({
      week_start: weekStart,
      published: false,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function getWeeklySchedule(scheduleId: string) {
  const { data, error } = await supabase
    .from("weekly_schedules")
    .select("*")
    .eq("id", scheduleId)
    .single();

  if (error) throw error;

  return data;
}

export async function getScheduleItemsBySchedule(scheduleId: string) {
  const { data, error } = await supabase
    .from("schedule_items")
    .select("*")
    .eq("schedule_id", scheduleId);

  if (error) throw error;

  return data;
}

export async function duplicateScheduleItems(
  newScheduleId: string,
  items: any[]
) {
  const rows = items.map((item) => ({
    schedule_id: newScheduleId,
    day: item.day,
    start_time: item.start_time,
    coach_id: item.coach_id,
    class_id: item.class_id,
    capacity: item.capacity,
    duration: item.duration,
    notes: item.notes,
  }));

  const { error } = await supabase
    .from("schedule_items")
    .insert(rows);

  if (error) throw error;

  return rows.length;
}

export async function duplicateWeeklySchedule(scheduleId: string) {
  // Obtener la semana actual
  const currentWeek = await getWeeklySchedule(scheduleId);

  // Calcular la siguiente semana
  const nextWeek = new Date(currentWeek.week_start);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const weekStart = nextWeek.toISOString().split("T")[0];

  // Crear la nueva semana
  const newSchedule = await createWeeklySchedule(weekStart);

  // Obtener las clases de la semana actual
  const items = await getScheduleItemsBySchedule(scheduleId);

  // Copiarlas
  const copied = await duplicateScheduleItems(
    newSchedule.id,
    items ?? []
  );

  return {
    schedule: newSchedule,
    copied,
  };
}