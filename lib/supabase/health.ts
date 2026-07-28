import { createServerSupabaseClient } from "@/lib/supabase/server"

const CANDIDATE_TABLES = [
  "weekly_schedules",
  "schedule_items",
  "coaches",
  "classes",
  "media",
  "memories",
] as const

export async function getSupabaseConnectionError(): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    return "Supabase environment variables are missing."
  }

  if (key.includes("PEGA_AQUI") || key.length < 20) {
    return "Add your Supabase publishable key to .env.local to load schedule data."
  }

  try {
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.from("coaches").select("id").limit(1)

    if (error) {
      return error.message
    }

    return null
  } catch (error) {
    return error instanceof Error ? error.message : "Unable to connect to Supabase."
  }
}

export async function introspectCandidateTables() {
  const supabase = createServerSupabaseClient()
  const results: Array<{ table: string; ok: boolean; columns: string[]; error?: string }> = []

  for (const table of CANDIDATE_TABLES) {
    const { data, error } = await supabase.from(table).select("*").limit(1)

    results.push({
      table,
      ok: !error,
      columns: data?.[0] ? Object.keys(data[0]) : [],
      error: error?.message,
    })
  }

  return results
}
