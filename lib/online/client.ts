"use client";

import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";
import { grantsAccess, type OnlineStatus, type OnlineSubscription } from "./shared";

const COLUMNS = "id, title, coach, focus, minutes, gear, cover, published, position, created_at";

/** Llama al servidor con la sesión de la persona. El error que lanza ya se puede enseñar. */
export async function callOnline<T = Record<string, never>>(path: string, body: object = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(`/api/online/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(data.session ? { authorization: `Bearer ${data.session.access_token}` } : {}) },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({ error: "No hay conexión. Intenta de nuevo." }));
  if (!response.ok) throw new Error(result.error);
  return result as T;
}

export async function getOnlineClasses() {
  const { data, error } = await supabase.from("online_classes").select(COLUMNS).order("position").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export type OnlineClass = Awaited<ReturnType<typeof getOnlineClasses>>[number];

export type Member = { status: OnlineStatus; email: string | null; staff: boolean; subs: OnlineSubscription[]; access: boolean };

/** Quién está viendo la página y qué puede abrir. El servidor lo vuelve a revisar al dar cada video. */
export function useMember() {
  const [member, setMember] = useState<Member | null>(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [response, { data }] = await Promise.all([fetch("/api/online/status", { cache: "no-store" }), supabase.auth.getSession()]);
      const status = (await response.json()) as OnlineStatus;
      const user = data.session?.user;
      if (!user) return setMember({ status, email: null, staff: false, subs: [], access: false });
      const [staff, subs] = await Promise.all([
        supabase.rpc("is_staff"),
        supabase.from("online_subscriptions").select("id, status, period_end, ends_on_period, live").eq("user_id", user.id),
      ]);
      const mine = (subs.data ?? []).filter((sub) => sub.live === !status.testing);
      setMember({ status, email: user.email ?? "", staff: staff.data === true, subs: mine, access: mine.some((sub) => grantsAccess(sub, !status.testing)) });
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);
  return { member, failed, refresh };
}
