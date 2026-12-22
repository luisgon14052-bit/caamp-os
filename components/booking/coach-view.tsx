"use client";

import { useState } from "react";
import { HeartPulse, Sparkles } from "lucide-react";

import { ROWS, clock, dayLabel, type DemoClass } from "@/lib/booking-demo";
import { roster } from "@/lib/demo-people";
import s from "./booking-demo.module.css";

type Props = {
  classes: DemoClass[];
  spotOf: (key: string) => number | undefined;
  userName: string;
  onClient: () => void;
};

export function CoachView({ classes, spotOf, userName, onClient }: Props) {
  const upcoming = classes.filter((item) => item.start > new Date() && item.coaches.length);
  const mine = upcoming.find((item) => spotOf(item.key)) ?? upcoming[0];
  const coach = mine?.coaches[0];
  const agenda = upcoming.filter((item) => item.coaches.some((other) => other.id === coach?.id));

  const [key, setKey] = useState(mine?.key);
  const [arrived, setArrived] = useState<Record<string, number[]>>({});
  const [last, setLast] = useState<number | null>(null);
  const item = agenda.find((other) => other.key === key) ?? mine;

  if (!item || !coach) {
    return (
      <div className={s.scroll}>
        <h2 className={s.heading}>No hay clases próximas</h2>
        <button type="button" className={s.pass} onClick={onClient}>Volver a cliente</button>
      </div>
    );
  }

  const people = roster(item, spotOf(item.key), userName);
  const here = arrived[item.key] ?? [];
  const care = people.filter((person) => person.health.length);
  const fresh = people.filter((person) => person.first && !person.health.length);
  const touched = people.find((person) => person.spot === last);

  return (
    <div className={`${s.scroll} ${s.coach}`}>
      <div className={s.coachTop}>
        <div>
          <h2>{coach.name}</h2>
          <p>{agenda.length === 1 ? "1 clase" : `${agenda.length} clases`} en los próximos 7 días</p>
        </div>
        <span className={s.face} style={{ width: 64, height: 64, backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : undefined }}>
          {coach.photo_url ? null : coach.name[0]}
        </span>
      </div>

      <div className={s.agenda} role="tablist" aria-label="Tus clases">
        {agenda.map((other) => (
          <button
            key={other.key}
            type="button"
            role="tab"
            aria-selected={other.key === item.key}
            onClick={() => {
              setKey(other.key);
              setLast(null);
            }}
          >
            <span>{["Hoy", "Mañana"].includes(dayLabel(other.start)) ? dayLabel(other.start) : dayLabel(other.start).split(",")[0]}</span>
            <strong>{clock(other.start)}</strong>
          </button>
        ))}
      </div>

      <section key={item.key} className={s.classPanel}>
        <div className={s.arrivals}>
          <h3>{item.name}</h3>
          <p><strong>{here.length}</strong> de {people.length} llegaron</p>
        </div>
        <div className={s.arrivalBar}><i style={{ width: `${(100 * here.length) / Math.max(1, people.length)}%` }} /></div>

        <div className={s.coachMap}>
          {ROWS.map((row) => (
            <div key={row[0]} className={s.row}>
              {row.map((spot) => {
                const person = people.find((other) => other.spot === spot);
                const present = here.includes(spot);
                return (
                  <button
                    key={spot}
                    type="button"
                    className={s.coachSeat}
                    disabled={!person}
                    aria-pressed={present}
                    data-care={Boolean(person?.health.length)}
                    aria-label={person ? `Lugar ${spot}, ${person.name}${person.health.length ? `, cuidado: ${person.health.join(", ")}` : ""}` : `Lugar ${spot}, libre`}
                    onClick={() => {
                      navigator.vibrate?.(10);
                      setLast(spot);
                      setArrived({ ...arrived, [item.key]: present ? here.filter((other) => other !== spot) : [...here, spot] });
                    }}
                  >
                    <span>{spot}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className={s.touched} key={`${last}-${here.length}`} aria-live="polite">
          {touched ? <><b>{touched.name}</b>, lugar {touched.spot}. {here.includes(touched.spot) ? "Ya llegó." : "Sin llegar."}</> : "Toca un lugar cuando llegue la persona."}
        </p>

        {care.length ? (
          <div className={s.care}>
            <h3>Cuida a</h3>
            {care.map((person, index) => (
              <article key={person.spot} style={{ animationDelay: `${200 + index * 80}ms` }}>
                <strong>{person.spot}</strong>
                <div>
                  <h4>{person.name}{person.you ? " (tú)" : ""}</h4>
                  <p className={s.tag}><HeartPulse size={17} /> {person.health.join(", ")}</p>
                  {person.note ? <p>{person.note}</p> : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {fresh.length ? (
          <div className={s.care} data-kind="new">
            <h3>Primera clase</h3>
            {fresh.map((person) => (
              <article key={person.spot}>
                <strong>{person.spot}</strong>
                <div>
                  <h4>{person.name}{person.you ? " (tú)" : ""}</h4>
                  <p className={s.tag}><Sparkles size={17} /> Dale la bienvenida</p>
                </div>
              </article>
            ))}
          </div>
        ) : null}
        <p className={s.fine}>Personas de ejemplo. En la app real, los datos de salud solo los vería el coach de la clase.</p>
      </section>
    </div>
  );
}
