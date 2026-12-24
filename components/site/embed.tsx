"use client";

import { useEffect, useState } from "react";

import { START } from "@/lib/site";
import { loadDemo, type DemoDay } from "@/lib/booking-demo";
import { NextClass } from "./next-class";
import { Timetable } from "./timetable";
import s from "./site.module.css";

/** Se muestra dentro de la página de Wix. Solo enseña lo mismo que la TV, por eso no pide sesión. */
export function Embed({ part }: { part: "next" | "week" }) {
  const [days, setDays] = useState<DemoDay[] | null>(null);

  useEffect(() => {
    const load = () => loadDemo().then((demo) => setDays(demo.days), console.error);
    load();
    const timer = setInterval(load, 5 * 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className={`${s.site} ${s.embed}`} style={part === "next" ? { minHeight: "100vh", background: "#00c853" } : undefined}>
      {!days ? null : part === "next" ? <NextClass days={days} /> : <Timetable days={days} plans={START.plans} />}
    </main>
  );
}
