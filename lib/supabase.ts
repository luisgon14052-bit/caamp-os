import { createClient } from "@supabase/supabase-js";

import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_KEY);
