"use client";

import { useState } from "react";

import { clock, dayLabel, type DemoDay } from "@/lib/booking-demo";
import { studioNow } from "@/lib/dates";
import type { SitePlan } from "@/lib/site";
import s from "./site.module.css";

/** Horario de la TV, coaches y planes. */
export function Timetable({ days, plans }: { days: DemoDay[]; plans: SitePlan[] }) {
  const [picked, setPicked] = useState(0);
  const [now] = useState(() => studioNow().getTime());
  const day = days[picked];
  const classes = day ? [...day.classes].sort((a, b) => a.start.getTime() - b.start.getTime()) : [];
  const team = [...new Map(days.flatMap((item) => item.classes.flatMap((c) => c.coaches)).map((coach) => [coach.id, coach])).values()].filter((coach) => coach.photo_url);

  return (
    <>
      <section className={s.week}>
        <h2>Esta semana</h2>
        <div className={s.days} role="group" aria-label="Día">
          {days.map((item, index) => (
            <button key={item.date.getTime()} type="button" aria-pressed={index === picked} onClick={() => setPicked(index)}>
              <span>{item.date.toLocaleDateString("es-MX", { weekday: "short" })}</span>
              <strong>{item.date.getDate()}</strong>
            </button>
          ))}
        </div>
        {day ? <h3>{dayLabel(day.date)}</h3> : null}
        {/* Reserva el alto del día con más clases, para que nada brinque al cambiar de día */}
        <ul style={{ minHeight: Math.max(1, ...days.map((item) => item.classes.length)) * 83 }}>
          {classes.map((item) => (
            <li key={item.key} data-past={item.start.getTime() < now || undefined}>
              <time>{clock(item.start)}</time>
              <span><strong>{item.name}</strong>{item.focus ? <span>{item.focus}</span> : null}</span>
              <span className={s.who}>{item.coaches.map((coach) => coach.name).join(" + ")}</span>
            </li>
          ))}
          {day && !classes.length ? <li>Ese día no hay clases.</li> : null}
        </ul>
      </section>

      {team.length ? (
        <section className={s.team}>
          <h2>Quién te va a entrenar</h2>
          <div className={s.rail}>
            {team.map((coach) => (
              <figure key={coach.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coach.photo_url!} alt="" loading="lazy" />
                <figcaption>{coach.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {plans.length ? <section className={s.plans}>
        <h2>Planes</h2>
        {(["pack", "membership"] as const).filter((kind) => plans.some((plan) => plan.kind === kind)).map((kind) => (
          <div key={kind}>
            <h3>{kind === "pack" ? "Por clases" : "Sin límite"}</h3>
            <ul>
              {plans.filter((plan) => plan.kind === kind).map((plan, index) => (
                <li key={index}>
                  <span><strong>{plan.name}</strong><span>{plan.detail}</span></span>
                  <b>{plan.price}</b>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section> : null}
    </>
  );
}
