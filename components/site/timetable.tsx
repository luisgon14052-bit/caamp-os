"use client";

import { useState } from "react";

import { clock, dayLabel, type DemoDay } from "@/lib/booking-demo";
import { studioNow } from "@/lib/dates";
import { placesText } from "@/lib/places";
import type { SitePlan } from "@/lib/site";
import { placesFor, type PlacesState } from "./use-places";
import s from "./site.module.css";

/** Horario de la TV, coaches y planes. */
export function Timetable({ days, plans, live }: { days: DemoDay[]; plans: SitePlan[]; live?: PlacesState }) {
  const [picked, setPicked] = useState(0);
  const [now] = useState(() => studioNow().getTime());
  const day = days[picked];
  const classes = day ? [...day.classes].sort((a, b) => a.start.getTime() - b.start.getTime()) : [];
  const team = [...new Map(days.flatMap((item) => item.classes.flatMap((c) => c.coaches)).map((coach) => [coach.id, coach])).values()].filter((coach) => coach.photo_url);

  return (
    <>
      <section className={s.week}>
        <h2>Esta semana</h2>
        {live?.team && (live.team.note || !live.team.open) ? (
          <p className={s.soft}>Solo lo ve tu equipo: {live.team.note || "los lugares de Boost todavía no son públicos."}</p>
        ) : null}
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
          {classes.map((item) => {
            const past = item.start.getTime() < now;
            const free = live && !past ? placesFor(live.places, item.start) : undefined;
            return <li key={item.key} data-past={past || undefined}>
              <time>{clock(item.start)}</time>
              <span><strong>{item.name}</strong>{item.focus ? <span>{item.focus}</span> : null}</span>
              <span className={s.who}>
                {item.coaches.map((coach) => coach.name).join(" + ")}
                {free !== undefined ? <em data-full={free === 0 || undefined}>{placesText(free)}</em> : null}
              </span>
            </li>;
          })}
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
