"use client";

import { useEffect, useState } from "react";
import { HeartPulse, Star } from "lucide-react";

import { FREQUENT, loadAdmin, loadApp, payRows, roomOf, visitsWith, type Admin, type AppData } from "@/lib/admin-demo";
import { ROWS, SPOTS, clock, dayLabel, endOf, fortnight, inFortnight, type DemoClass } from "@/lib/booking-demo";
import { STEPS, coachStatus, delayOf, isPenalty, logOf, penalties } from "@/lib/class-log";
import { hash } from "@/lib/demo-people";
import { money } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { cancelTime } from "./admin/rooms";
import s from "./booking-demo.module.css";

type Props = { classes: DemoClass[]; all: DemoClass[]; onClient: () => void };

export function CoachView({ classes, all, onClient }: Props) {
  const [{ state, app }, setData] = useState<{ state: Admin; app: AppData }>(() => ({ state: loadAdmin(all), app: loadApp() }));
  const upcoming = classes.filter((item) => endOf(item) > new Date() && item.coaches.length);
  const [coachId, setCoachId] = useState(() => (upcoming.find((item) => app.bookings[item.key]) ?? upcoming[0] ?? all[0])?.coaches[0]?.id);
  const [tab, setTab] = useState<"classes" | "pay" | "me">("classes");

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
        <button type="button" aria-pressed={tab === "classes"} onClick={() => setTab("classes")}>Clases</button>
        <button type="button" aria-pressed={tab === "pay"} onClick={() => setTab("pay")}>Quincena</button>
        <button type="button" aria-pressed={tab === "me"} onClick={() => setTab("me")}>Perfil</button>
      </div>
      {tab === "classes" ? (
        <Classes key={coach.id} state={state} app={app} coachId={String(coach.id)} agenda={upcoming.filter((item) => item.coaches.some((other) => other.id === coach.id))} />
      ) : tab === "me" ? (
        <Me key={coach.id} state={state} app={app} coachId={String(coach.id)} all={all} />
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

function Me({ state, app, coachId, all }: SectionProps & { all: DemoClass[] }) {
  const now = new Date();
  const rows = payRows(state, app, all, coachId).filter((row) => row.ended);
  const month = rows.filter((row) => row.item.start.getMonth() === now.getMonth() && row.item.start.getFullYear() === now.getFullYear());
  const period = fortnight();
  const current = rows.filter((row) => inFortnight(row.item, period));
  // Antes de la quincena pasada no hay historial: ese tramo del total es de ejemplo.
  const total = 120 + (hash(coachId) % 280) + rows.length;
  const status = coachStatus(state, all, coachId);
  const list = penalties(state, all, coachId, period);

  return (
    <section className={s.classPanel}>
      <p className={s.soft} style={{ marginTop: 26 }}>Clases que has dado en CAAMP</p>
      <p className={s.earned}>{total}</p>
      <dl className={s.payFacts}>
        <div><dt>Este mes</dt><dd>{month.length}</dd></div>
        <div><dt>Esta quincena</dt><dd>{current.length}</dd></div>
        <div><dt>Llenas este mes</dt><dd>{month.filter((row) => row.full).length}</dd></div>
        <div><dt>Lugares ocupados este mes</dt><dd>{month.reduce((sum, row) => sum + row.seats, 0)}</dd></div>
      </dl>

      <div className={s.people}>
        <h3>Puntualidad</h3>
        <div className={s.standing} data-level={status.level}>
          <strong>{status.title}</strong>
          <p>{status.detail}</p>
        </div>
        <ol className={s.ladder}>
          {STEPS.map((step, index) => <li key={step} data-on={list.length > index}><b>{index + 1}</b>{step}</li>)}
        </ol>
        <p className={s.soft}>Cuenta empezar más de {state.prefs.grace} {state.prefs.grace === 1 ? "minuto" : "minutos"} tarde. Vuelve a cero cada quincena.</p>
        {list.length > 0 && (
          <ul className={s.history}>
            {list.map((penalty, index) => (
              <li key={penalty.item.key} data-kind="fine">
                <strong>Penalización {index + 1}</strong>
                <p>{penalty.item.name}, {penalty.item.start.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}. Era a las {clock(penalty.item.start)} y empezó a las {clock(new Date(penalty.at))}, {penalty.delay} {penalty.delay === 1 ? "minuto" : "minutos"} tarde.</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={s.people}>
        <h3>Mi bitácora, {period.label}</h3>
        {!current.length && <p className={s.soft}>Todavía no das clases en esta quincena.</p>}
        <ul>
          {[...current].reverse().map(({ item }) => {
            const log = logOf(state, item);
            const late = isPenalty(state, item, log) && !log.forgiven.includes(coachId);
            return (
              <li key={item.key}>
                <div>
                  <strong>{item.start.toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }).replace(".", "")}, {clock(item.start)}</strong>
                  <small>{log.start ? `Inició ${clock(new Date(log.start))}` : "Sin inicio"}, {log.end ? `finalizó ${clock(new Date(log.end))}` : "sin fin"}</small>
                </div>
                <span data-late={late || (log.start ? undefined : false)}>{!log.start ? "Falta" : late ? `${delayOf(item, log)} min tarde` : "A tiempo"}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className={s.fine}>El total incluye clases de ejemplo. Los horarios los registra front desk y solo administración los corrige.</p>
    </section>
  );
}
