"use client";

import { useEffect, useState } from "react";

import { clock, dayLabel, type DemoDay } from "@/lib/booking-demo";
import { studioNow } from "@/lib/dates";
import { RESERVE_URL } from "@/lib/site";
import s from "./site.module.css";

/** La misma cuenta regresiva de la TV de recepción, con el mismo horario. */
export function NextClass({ days }: { days: DemoDay[] }) {
  const [now, setNow] = useState(() => studioNow().getTime());
  useEffect(() => {
    const timer = setInterval(() => setNow(studioNow().getTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  const next = days.flatMap((day) => day.classes).sort((a, b) => a.start.getTime() - b.start.getTime()).find((item) => item.start.getTime() > now);
  if (!next) {
    return (
      <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.next}>
        <strong>Ven a entrenar</strong>
        <span className={s.nextGo}>Reservar lugar</span>
      </a>
    );
  }
  const left = Math.floor((next.start.getTime() - now) / 1000);
  const hours = Math.floor(left / 3600);
  const two = (value: number) => String(value).padStart(2, "0");
  const count = `${hours ? `${hours}:${two(Math.floor((left % 3600) / 60))}` : Math.floor(left / 60)}:${two(left % 60)}`;
  const coach = next.coaches.map((item) => item.name).join(" + ");

  return (
    <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.next}>
      <span className={s.nextWhat}>
        <span>La siguiente clase empieza en</span>
        <strong>{next.name}{coach ? ` con ${coach}` : ""}</strong>
        <span>{dayLabel(next.start)}, {clock(next.start)}</span>
      </span>
      <time className={s.count} aria-hidden="true">{count}</time>
      <span className={s.nextGo}>Reservar lugar</span>
    </a>
  );
}
