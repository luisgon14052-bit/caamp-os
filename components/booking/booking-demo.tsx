"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, Ticket } from "lucide-react";

import {
  COACH_SPOT,
  ROWS,
  SPOTS,
  WARMUP_MINUTES,
  clock,
  dayLabel,
  loadDemoDays,
  type DemoClass,
  type DemoDay,
} from "@/lib/booking-demo";
import { toISODate } from "@/lib/dates";
import s from "./booking-demo.module.css";

const STORE = "caamp-demo-reservas";
type Bookings = Record<string, number>;
type Point = { x: number; y: number };

const people = (item: DemoClass) => item.coaches.map((coach) => coach.name).join(" + ") || "CAAMP";
const doorCloses = (item: DemoClass) => clock(new Date(item.start.getTime() + WARMUP_MINUTES * 60000));

function Faces({ item, size }: { item: DemoClass; size: number }) {
  return (
    <span className={s.faces}>
      {item.coaches.map((coach) => (
        <span
          key={coach.id}
          className={s.face}
          style={{
            width: size,
            height: size,
            fontSize: size / 2.6,
            backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : undefined,
          }}
        >
          {coach.photo_url ? null : coach.name[0]}
        </span>
      ))}
    </span>
  );
}

export function BookingDemo() {
  const phone = useRef<HTMLDivElement>(null);
  const [days, setDays] = useState<DemoDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [dayIndex, setDayIndex] = useState(0);
  const [tab, setTab] = useState<"classes" | "mine">("classes");
  const [bookings, setBookings] = useState<Bookings>({});
  const [waiting, setWaiting] = useState<string[]>([]);
  const [open, setOpen] = useState<{ item: DemoClass; from: string; closing: boolean } | null>(null);
  const [done, setDone] = useState<{ item: DemoClass; spot: number; at: Point; closing: boolean } | null>(null);

  useEffect(() => {
    loadDemoDays()
      .then((next) => {
        const now = new Date();
        const first = next.findIndex((day) => day.classes.some((item) => item.start > now));
        let saved: Bookings = {};
        try {
          saved = JSON.parse(localStorage.getItem(STORE) ?? "{}");
        } catch {}
        setBookings(saved);
        setDayIndex(Math.max(0, first));
        setDays(next);
      })
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  const save = useCallback((next: Bookings) => {
    setBookings(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {}
  }, []);

  function openClass(item: DemoClass, element: HTMLElement) {
    const box = phone.current!.getBoundingClientRect();
    const card = element.getBoundingClientRect();
    const from = `inset(${card.top - box.top}px ${box.right - card.right}px ${box.bottom - card.bottom}px ${card.left - box.left}px round 22px)`;
    setOpen({ item, from, closing: false });
  }

  function closeClass() {
    setOpen((current) => current && { ...current, closing: true });
    setTimeout(() => setOpen(null), 360);
  }

  function closeDone(next: "classes" | "mine") {
    setTab(next);
    setOpen(null);
    setDone((current) => current && { ...current, closing: true });
    setTimeout(() => setDone(null), 420);
  }

  function reset() {
    save({});
    setWaiting([]);
    setOpen(null);
    setDone(null);
    setTab("classes");
  }

  const all = days?.flatMap((day) => day.classes) ?? [];
  const mine = all.filter((item) => bookings[item.key]);
  const day = days?.[dayIndex];

  return (
    <main className={s.page}>
      <section className={s.about}>
        <h1>Así se vería reservar en CAAMP</h1>
        <p>
          Usa los horarios publicados del estudio. Los lugares ocupados son de ejemplo y ninguna reserva es real.
        </p>
        <div className={s.aboutActions}>
          <button type="button" onClick={reset}>Reiniciar demo</button>
          <Link href="/dashboard">Volver a CAAMP OS</Link>
        </div>
      </section>

      <div className={s.device}>
        <div className={s.phone} ref={phone}>
          <div className={s.home} data-behind={Boolean(open && !open.closing)} inert={Boolean(open || done)}>
            <header className={s.top}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/caamp-logo.png" alt="CAAMP" />
              <Link href="/dashboard" className={s.pill}>Demo, salir</Link>
            </header>

            {tab === "classes" ? (
              <>
                <div className={s.days} role="tablist" aria-label="Día">
                  {days?.map((item, index) => (
                    <button
                      key={toISODate(item.date)}
                      type="button"
                      role="tab"
                      aria-selected={index === dayIndex}
                      onClick={() => setDayIndex(index)}
                    >
                      <span>{item.date.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "")}</span>
                      <strong>{item.date.getDate()}</strong>
                    </button>
                  ))}
                </div>

                <div className={s.scroll} key={dayIndex}>
                  {failed ? (
                    <p className={s.note}>No se pudo cargar el horario. Recarga la página.</p>
                  ) : !day ? (
                    <p className={s.note}>Cargando clases...</p>
                  ) : (
                    <>
                      <h2 className={s.heading}>{dayLabel(day.date)}</h2>
                      {day.classes.length === 0 ? <p className={s.note}>No hay clases este día.</p> : null}
                      {day.classes.map((item, index) => {
                        const spot = bookings[item.key];
                        const left = SPOTS - item.taken.length - (spot ? 1 : 0);
                        const past = item.start < new Date();
                        return (
                          <button
                            key={item.key}
                            type="button"
                            className={s.card}
                            disabled={past}
                            style={{ animationDelay: `${index * 45}ms` }}
                            onClick={(event) => openClass(item, event.currentTarget)}
                          >
                            <Faces item={item} size={54} />
                            <span className={s.cardText}>
                              <strong>{clock(item.start)}</strong>
                              <span>{item.name}{item.focus ? `, ${item.focus.toLowerCase()}` : ""}</span>
                              <span className={s.soft}>{people(item)}</span>
                            </span>
                            <span className={s.left} data-state={spot ? "mine" : left < 1 ? "full" : left < 4 ? "few" : ""}>
                              {spot ? <><Check size={14} strokeWidth={3} /> Lugar {spot}</> : past ? "Terminó" : left < 1 ? "Llena" : `${left} libres`}
                            </span>
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className={s.scroll}>
                <h2 className={s.heading}>Mis reservas</h2>
                {mine.length === 0 ? <p className={s.note}>Todavía no reservas. Elige una clase y aparta tu lugar.</p> : null}
                {mine.map((item) => (
                  <article key={item.key} className={s.booking}>
                    <TicketBody item={item} spot={bookings[item.key]} />
                    <button
                      type="button"
                      className={s.cancel}
                      onClick={() => {
                        const next = { ...bookings };
                        delete next[item.key];
                        save(next);
                      }}
                    >
                      Cancelar reserva
                    </button>
                  </article>
                ))}
              </div>
            )}

            <nav className={s.tabs} data-tab={tab}>
              <button type="button" aria-current={tab === "classes"} onClick={() => setTab("classes")}>
                <CalendarDays size={22} /> Clases
              </button>
              <button type="button" aria-current={tab === "mine"} onClick={() => setTab("mine")}>
                <Ticket size={22} /> Mis reservas
                {mine.length ? <b key={mine.length}>{mine.length}</b> : null}
              </button>
            </nav>
          </div>

          {open ? (
            <ClassDetail
              key={open.item.key}
              item={open.item}
              from={open.from}
              closing={open.closing}
              booked={bookings[open.item.key]}
              waiting={waiting.includes(open.item.key)}
              onWait={() => setWaiting((list) => [...list, open.item.key])}
              onClose={closeClass}
              onBook={(spot, element) => {
                const box = phone.current!.getBoundingClientRect();
                const seat = element.getBoundingClientRect();
                save({ ...bookings, [open.item.key]: spot });
                setDone({
                  item: open.item,
                  spot,
                  at: { x: seat.left - box.left + seat.width / 2, y: seat.top - box.top + seat.height / 2 },
                  closing: false,
                });
              }}
            />
          ) : null}

          {done ? (
            <div
              className={s.done}
              data-closing={done.closing}
              role="dialog"
              aria-label="Reserva confirmada"
              style={{ "--x": `${done.at.x}px`, "--y": `${done.at.y}px` } as React.CSSProperties}
            >
              <svg viewBox="0 0 96 96" className={s.check} aria-hidden="true">
                <circle cx="48" cy="48" r="44" />
                <path d="M29 50 L43 63 L68 35" />
              </svg>
              <h2>Nos vemos<br />adentro.</h2>
              <div className={s.ticket}><TicketBody item={done.item} spot={done.spot} /></div>
              <div className={s.doneActions}>
                <button type="button" className={s.dark} onClick={() => closeDone("mine")}>Ver mis reservas</button>
                <button type="button" onClick={() => closeDone("classes")}>Listo</button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function TicketBody({ item, spot }: { item: DemoClass; spot: number }) {
  return (
    <>
      <div className={s.ticketTop}>
        <div>
          <strong>{item.name}</strong>
          <span>{item.focus || people(item)}</span>
        </div>
        <Faces item={item} size={48} />
      </div>
      <div className={s.ticketRow}>
        <div><span>{dayLabel(item.start)}</span><strong>{clock(item.start)}</strong></div>
        <div><span>Tu lugar</span><strong>{spot}</strong></div>
      </div>
      <p>Coach {people(item)}. La puerta cierra a las {doorCloses(item)}</p>
    </>
  );
}

type DetailProps = {
  item: DemoClass;
  from: string;
  closing: boolean;
  booked?: number;
  waiting: boolean;
  onWait: () => void;
  onClose: () => void;
  onBook: (spot: number, element: HTMLElement) => void;
};

function ClassDetail({ item, from, closing, booked, waiting, onWait, onClose, onBook }: DetailProps) {
  const seats = useRef(new Map<number, HTMLButtonElement>());
  const [selected, setSelected] = useState<number | null>(booked ?? null);
  const [busy, setBusy] = useState(false);
  const free = SPOTS - item.taken.length - (booked ? 1 : 0);
  const full = free < 1 && !booked;
  const changed = selected !== null && selected !== booked;

  function confirm() {
    if (selected === null) return;
    setBusy(true);
    setTimeout(() => {
      onBook(selected, seats.current.get(selected)!);
      setBusy(false);
    }, 750);
  }

  let order = 0;
  return (
    <div className={s.detail} data-closing={closing} style={{ "--from": from } as React.CSSProperties} role="dialog" aria-label={item.name}>
      <div className={s.hero}>
        {item.coaches.map((coach) => (
          <span
            key={coach.id}
            style={{ backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : 'url("/caamp-logo.png")' }}
            data-logo={!coach.photo_url}
          />
        ))}
      </div>
      <button type="button" className={s.back} onClick={onClose} aria-label="Regresar"><ArrowLeft size={22} /></button>

      <div className={s.info}>
        <h2>{item.name}</h2>
        {item.focus ? <p>{item.focus}</p> : null}
        <p className={s.soft}>{dayLabel(item.start)}, {clock(item.start)} con {people(item)}</p>
      </div>

      <div className={s.room}>
        <div className={s.coachSpot}>
          <Faces item={item} size={52} />
          <span><b>{COACH_SPOT}</b> Coach</span>
        </div>
        {ROWS.map((row, index) => (
          <div key={index} className={s.row}>
            {row.map((spot) => {
              const taken = item.taken.includes(spot) && spot !== booked;
              const delay = 140 + order++ * 16;
              return (
                <button
                  key={spot}
                  ref={(element) => {
                    if (element) seats.current.set(spot, element);
                  }}
                  type="button"
                  className={s.seat}
                  disabled={taken || busy}
                  data-taken={taken}
                  aria-pressed={selected === spot}
                  aria-label={`Lugar ${spot}${taken ? ", ocupado" : ""}`}
                  style={{ animationDelay: `${delay}ms` }}
                  onClick={() => {
                    navigator.vibrate?.(10);
                    setSelected(spot);
                  }}
                >
                  <span>{spot}</span>
                </button>
              );
            })}
          </div>
        ))}
        <div className={s.legend}>
          <span><i data-kind="free" /> Disponible</span>
          <span><i data-kind="mine" /> Tu lugar</span>
          <span><i /> Ocupado</span>
        </div>
      </div>

      <div className={s.action}>
        {full ? (
          <button type="button" disabled={waiting} onClick={onWait}>
            {waiting ? "Te avisamos si se libera un lugar" : "Avisarme si se libera un lugar"}
          </button>
        ) : (
          <button type="button" data-ready={changed} data-busy={busy} disabled={!changed || busy} onClick={confirm}>
            {busy ? (
              <i className={s.spinner} aria-label="Reservando" />
            ) : (
              <span key={`${selected}`}>
                {selected === null
                  ? `Elige tu lugar, quedan ${free}`
                  : !changed
                    ? `Tu lugar es el ${booked}`
                    : booked
                      ? `Cambiar al lugar ${selected}`
                      : `Reservar lugar ${selected}`}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
