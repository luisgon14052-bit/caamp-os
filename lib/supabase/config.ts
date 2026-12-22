// Estos dos datos son públicos: viajan al navegador en cada visita (también en la TV).
// Lo que protege la información son las reglas de Supabase, no esta llave.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://pfdzieimosggmzmwikpj.supabase.co";

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_aDhVtFxdRCCBgU-NEYozhw_JUrjmYlT";
