"use client";

import { useState } from "react";
import Link from "next/link";

import { clock, dayLabel } from "@/lib/booking-demo";
import { PLANS, duration, money, plural } from "@/lib/booking-plans";
import { NextClass } from "./next-class";
import { PhotoTools, SitePhoto, useSite } from "./site-shell";
import s from "./site.module.css";

export function Studio() {
  const { days } = useSite();
  const [picked, setPicked] = useState(0);
  const [now] = useState(() => Date.now());
  const day = days[picked];
  const classes = day ? [...day.classes].sort((a, b) => a.start.getTime() - b.start.getTime()) : [];
  const team = [...new Map(days.flatMap((item) => item.classes.flatMap((c) => c.coaches)).map((coach) => [coach.id, coach])).values()].filter((coach) => coach.photo_url);

  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="estudio" />
        <PhotoTools slot="estudio" name="Estudio" />
        <div>
          <h1>Nos vemos adentro.</h1>
          <p>20 lugares por clase. Llega en los primeros 5 minutos, después cerramos la puerta.</p>
          <Link href="/reservas" className={s.green}>Reservar mi lugar</Link>
        </div>
      </section>
      <NextClass />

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
        <ul>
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

      <section className={s.plans}>
        <h2>Planes</h2>
        {(["pack", "membership"] as const).map((kind) => (
          <div key={kind}>
            <h3>{kind === "pack" ? "Por clases" : "Sin límite"}</h3>
            <ul>
              {PLANS.filter((plan) => plan.kind === kind).map((plan) => (
                <li key={plan.id}>
                  <span><strong>{plan.name}</strong><span>{plan.classes ? `${plural(plan.classes)}, ` : ""}{duration(plan)}</span></span>
                  <b>{money(plan.price)}</b>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
