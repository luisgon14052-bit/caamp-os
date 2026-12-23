"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { clock, dayLabel } from "@/lib/booking-demo";
import { useSite } from "./site-shell";
import s from "./site.module.css";

/** La misma cuenta regresiva de la TV de recepción, con el mismo horario. */
export function NextClass() {
  const { days } = useSite();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const next = days.flatMap((day) => day.classes).sort((a, b) => a.start.getTime() - b.start.getTime()).find((item) => item.start.getTime() > now);
  if (!next) {
    return (
      <Link href="/web/estudio" className={s.next}>
        <strong>Ven a entrenar</strong>
        <span className={s.nextGo}>Ver horario</span>
      </Link>
    );
  }
  const left = Math.floor((next.start.getTime() - now) / 1000);
  const hours = Math.floor(left / 3600);
  const two = (value: number) => String(value).padStart(2, "0");
  const count = `${hours ? `${hours}:${two(Math.floor((left % 3600) / 60))}` : Math.floor(left / 60)}:${two(left % 60)}`;
  const coach = next.coaches.map((item) => item.name).join(" + ");

  return (
    <Link href="/reservas" className={s.next}>
      <span className={s.nextWhat}>
        <span>La siguiente clase empieza en</span>
        <strong>{next.name}{coach ? ` con ${coach}` : ""}</strong>
        <span>{dayLabel(next.start)}, {clock(next.start)}</span>
      </span>
      <time className={s.count} aria-hidden="true">{count}</time>
      <span className={s.nextGo}>Reservar lugar</span>
    </Link>
  );
}
