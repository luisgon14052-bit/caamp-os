"use client";

import { useEffect, useState } from "react";
import { HeartPulse, Star } from "lucide-react";

import { FREQUENT, loadAdmin, loadApp, payRows, roomOf, visitsWith, type Admin, type AppData } from "@/lib/admin-demo";
import { ROWS, SPOTS, clock, dayLabel, endOf, fortnight, inFortnight, type DemoClass } from "@/lib/booking-demo";
import { money } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { cancelTime } from "./admin/rooms";
import s from "./booking-demo.module.css";

type Props = { classes: DemoClass[]; all: DemoClass[]; onClient: () => void };

export function CoachView({ classes, all, onClient }: Props) {
  const [{ state, app }, setData] = useState<{ state: Admin; app: AppData }>(() => ({ state: loadAdmin(all), app: loadApp() }));
  const upcoming = classes.filter((item) => endOf(item) > new Date() && item.coaches.length);
  const [coachId, setCoachId] = useState(() => (upcoming.find((item) => app.bookings[item.key]) ?? upcoming[0] ?? all[0])?.coaches[0]?.id);
  const [tab, setTab] = useState<"classes" | "pay">("classes");

  // El check-in de front desk en otra pestaña se refleja aquí.
  useEffect(() => {
    const refresh = () => setData({ state: loadAdmin(all), app: loadApp() });
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [all]);

  const coaches = [...new Map(all.flatMap((item) => item.coaches).map((coach) => [coach.id, coach])).values()];
  const coach = coaches.find((item) => item.id === coachId);
  if (!coach) {
    return (
      <div className={s.scroll}>
        <h2 className={s.heading}>No hay clases publicadas</h2>
        <button type="button" className={s.pass} onClick={onClient}>Volver a cliente</button>
      </div>
    );
  }

  return (
    <div className={`${s.scroll} ${s.coach}`}>
      <div className={s.coachTop}>
        <label>
          <span className={s.soft}>Ver como coach</span>
          <select value={coach.id} onChange={(event) => setCoachId(coaches.find((item) => String(item.id) === event.target.value)!.id)}>
            {coaches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <span className={s.face} style={{ width: 64, height: 64, backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : undefined }}>
          {coach.photo_url ? null : coach.name[0]}
        </span>
      </div>
      <div className={s.switcher} role="group" aria-label="Sección">
        <button type="button" aria-pressed={tab === "classes"} onClick={() => setTab("classes")}>Mis clases</button>
        <button type="button" aria-pressed={tab === "pay"} onClick={() => setTab("pay")}>Mi quincena</button>
      </div>
      {tab === "classes" ? (
        <Classes key={coach.id} state={state} app={app} coachId={String(coach.id)} agenda={upcoming.filter((item) => item.coaches.some((other) => other.id === coach.id))} />
      ) : (
        <Pay key={coach.id} state={state} app={app} coachId={String(coach.id)} all={all} />
      )}
    </div>
  );
}

type SectionProps = { state: Admin; app: AppData; coachId: string };

function Classes({ state, app, coachId, agenda }: SectionProps & { agenda: DemoClass[] }) {
  const [key, setKey] = useState((agenda.find((item) => app.bookings[item.key]) ?? agenda[0])?.key);
  const [last, setLast] = useState<number | null>(null);
  const item = agenda.find((other) => other.key === key);
  if (!item) return <p className={s.note}>No tienes clases en los próximos 7 días.</p>;

  const { room, seats, cancels, full, counted } = roomOf(state, app, item);
  const people = seats.map((seat) => ({ ...seat, visits: seat.client ? visitsWith(seat.client, coachId) : 0, here: room.here.includes(seat.spot) }));
  const frequent = people.filter((person) => person.visits >= FREQUENT).sort((a, b) => b.visits - a.visits);
  const touched = people.find((person) => person.spot === last);

  return (
    <>
      <div className={s.agenda} role="tablist" aria-label="Tus clases">
        {agenda.map((other) => (
          <button key={other.key} type="button" role="tab" aria-selected={other.key === item.key} onClick={() => { setKey(other.key); setLast(null); }}>
            <span>{["Hoy", "Mañana"].includes(dayLabel(other.start)) ? dayLabel(other.start) : dayLabel(other.start).split(",")[0]}</span>
            <strong>{clock(other.start)}</strong>
          </button>
        ))}
      </div>

      <section key={item.key} className={s.classPanel}>
        <div className={s.arrivals}>
          <h3>{item.name}</h3>
          <p><strong>{room.here.length}</strong> de {people.length} llegaron</p>
        </div>
        <div className={s.arrivalBar}><i style={{ width: `${(100 * room.here.length) / Math.max(1, people.length)}%` }} /></div>

        <div className={s.coachMap}>
          {ROWS.map((row) => (
            <div key={row[0]} className={s.row}>
              {row.map((spot) => {
                const person = people.find((other) => other.spot === spot);
                return (
                  <button
                    key={spot}
                    type="button"
                    className={s.coachSeat}
                    disabled={!person}
                    data-here={Boolean(person?.here)}
                    data-care={Boolean(person?.care)}
                    aria-label={person ? `Lugar ${spot}, ${person.name}${person.here ? ", ya llegó" : ""}${person.care ? ", con cuidado especial" : ""}` : `Lugar ${spot}, libre`}
                    onClick={() => setLast(spot)}
                  >
                    <span>{spot}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className={s.touched} key={last} aria-live="polite">
          {touched ? <><b>{touched.name}</b>, lugar {touched.spot}. {touched.here ? "Ya llegó." : "Sin llegar."}</> : "Toca un lugar para ver quién es. El check-in lo hace front desk."}
        </p>

        {frequent.length > 0 && (
          <div className={s.regulars}>
            <h3><Star size={21} fill="currentColor" /> Tus frecuentes</h3>
            <ul>{frequent.map((person) => <li key={person.spot}><b>{person.spot}</b><span>{person.name}</span><small>{person.visits} clases contigo este mes</small></li>)}</ul>
          </div>
        )}

        <div className={s.people}>
          <h3>Por lugar</h3>
          <ul>
            {people.map((person) => (
              <li key={person.spot} data-here={person.here}>
                <b>{person.spot}</b>
                <div>
                  <strong>{person.name}{person.visits >= FREQUENT && <Star size={15} fill="currentColor" aria-label="Frecuente" />}</strong>
                  {person.care && <p><HeartPulse size={16} /> {person.care}</p>}
                  {person.first && <small>Primera vez, dale la bienvenida</small>}
                </div>
                <span>{person.here ? "Llegó" : ""}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.people}>
          <h3>Cancelaron</h3>
          {cancels.length ? (
            <ul>
              {cancels.map((cancel, index) => (
                <li key={index}>
                  <b>{cancel.spot}</b>
                  <div><strong>{cancel.name}</strong><small>Canceló {cancelTime(cancel.at)}</small></div>
                  <span data-late={cancel.late}>{cancel.late ? "Tarde" : "A tiempo"}</span>
                </li>
              ))}
            </ul>
          ) : <p className={s.soft}>Nadie ha cancelado.</p>}
          {full && people.length < SPOTS && <p className={s.counts}>Te cuenta como clase llena: {people.length} con lugar y {counted - people.length} que canceló tarde.</p>}
        </div>
        <p className={s.fine}>Personas de ejemplo. En la app real, los datos de salud solo los vería el coach de la clase.</p>
      </section>
    </>
  );
}

function Pay({ state, app, coachId, all }: SectionProps & { all: DemoClass[] }) {
  const [back, setBack] = useState(0);
  const period = fortnight(back);
  const rows = payRows(state, app, all.filter((item) => inFortnight(item, period)), coachId);
  const given = rows.filter((row) => row.ended);
  const next = rows.filter((row) => !row.ended);
  const full = given.filter((row) => row.full).length;
  const earned = given.reduce((sum, row) => sum + row.pay, 0);
  const rest = next.reduce((sum, row) => sum + row.pay, 0);
  const days = [...new Set(given.map((row) => toISODate(row.item.start)))].reverse();

  return (
    <section key={back} className={s.classPanel}>
      <div className={s.agenda} role="tablist" aria-label="Quincena">
        {[0, 1].map((value) => (
          <button key={value} type="button" role="tab" aria-selected={back === value} onClick={() => setBack(value)}>
            <span>{value ? "Quincena pasada" : "Esta quincena"}</span>
            <strong>{fortnight(value).label}</strong>
          </button>
        ))}
      </div>

      <p className={s.soft}>{back ? "Ganaste" : "Llevas ganado, estimado"}</p>
      <p className={s.earned}>{money(earned)}</p>
      <dl className={s.payFacts}>
        <div><dt>Clases dadas</dt><dd>{given.length}</dd></div>
        <div><dt>Clases llenas</dt><dd>{full}</dd></div>
        <div><dt>Por clases</dt><dd>{money(earned - full * state.bonus)}</dd></div>
        <div><dt>Por bonos</dt><dd>{money(full * state.bonus)}</dd></div>
      </dl>
      {!back && next.length > 0 && (
        <p className={s.counts}>Te {next.length === 1 ? "falta 1 clase" : `faltan ${next.length} clases`} en el horario. Si las das todas, cierras con <b>{money(earned + rest)}</b> más los bonos que ganes.</p>
      )}

      <div className={s.people}>
        <h3>Clases dadas</h3>
        {!given.length && <p className={s.soft}>Todavía no das clases en esta quincena.</p>}
        {days.map((day) => (
          <div key={day} className={s.payDay}>
            <h4>{new Date(`${day}T12:00`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</h4>
            <ul>
              {given.filter((row) => toISODate(row.item.start) === day).map((row) => (
                <li key={row.item.key}>
                  <div>
                    <strong>{clock(row.item.start)}, {row.item.name}{row.item.coaches.length > 1 ? " duo" : ""}</strong>
                    <small>{row.seats} de {SPOTS}{row.late ? `, ${row.late} canceló tarde` : ""}</small>
                    {row.full && <em>Clase llena, +{money(state.bonus)}</em>}
                  </div>
                  <span>{money(row.pay)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className={s.fine}>Estimado. La tarifa, el bono y la asistencia son de ejemplo; el pago final lo confirma administración.</p>
    </section>
  );
}
