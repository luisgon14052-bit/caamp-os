"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, CirclePlay, ShoppingBag, Ticket, User } from "lucide-react";

import {
  COACH_SPOT,
  ROWS,
  SPOTS,
  WARMUP_MINUTES,
  clock,
  dayLabel,
  loadDemo,
  type DemoClass,
  type DemoDay,
} from "@/lib/booking-demo";
import { buy, duration, money, pickPlan, planOf, plural, type OwnedPlan, type Plan } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { isLate, lateReason, loadPrefs, type AppCancel, type Prefs } from "@/lib/admin-demo";
import { rememberMe } from "@/lib/demo-people";
import { ClipPlayer, ONLINE_EMPTY, OnDemand, OnlineCheckout, sampleClips, type Clip, type OnlineState } from "./on-demand";
import { CoachView } from "./coach-view";
import { Onboarding } from "./onboarding";
import { StrikeHistory } from "./strike-history";
import { PassSheet, Profile, totalClasses, type CheckIn } from "./profile";
import { Checkout, CountUp, Shop } from "./shop";
import s from "./booking-demo.module.css";

const STORE = "caamp-demo-app";
type Bookings = Record<string, { spot: number; plan: string }>;
type Saved = { bookings: Bookings; owned: OwnedPlan[]; checkIns: CheckIn[]; user: string | null; cancels: AppCancel[]; strikes: number; fines: { at: string; amount: number }[]; online: OnlineState };
const EMPTY: Saved = { bookings: {}, owned: [], checkIns: [], user: null, cancels: [], strikes: 0, fines: [], online: ONLINE_EMPTY };
type Tab = "classes" | "mine" | "online" | "shop" | "profile";
const CENTER = { x: 195, y: 700 };
type Point = { x: number; y: number };

const people = (item: DemoClass) => item.coaches.map((coach) => coach.name).join(" + ") || "CAAMP";
const limitOf = (item: DemoClass, prefs: Prefs) => new Date(item.start.getTime() - prefs.cancelHours * 3600000);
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
  const [role, setRole] = useState<"client" | "coach">("client");
  const [tab, setTab] = useState<Tab>("classes");
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const { bookings, owned, checkIns, user, strikes } = saved;
  const [all, setAll] = useState<DemoClass[]>([]);
  const [prefs, setPrefs] = useState<Prefs>({ cancelHours: 3, strikes: 3, fine: 300, autoWait: true, grace: 2 });
  const [asking, setAsking] = useState<string | null>(null);
  const blocked = strikes >= prefs.strikes;
  const [hello, setHello] = useState<{ name: string; isNew: boolean; closing: boolean } | null>(null);
  const [pass, setPass] = useState(false);
  const [clip, setClip] = useState<Clip | null>(null);
  const [joining, setJoining] = useState(false);
  const [arrived, setArrived] = useState<{ total: number; closing: boolean } | null>(null);
  const [checkout, setCheckout] = useState<Plan | null>(null);
  const [paid, setPaid] = useState<{ plan: Plan; renews: boolean; closing: boolean } | null>(null);
  const [pending, setPending] = useState<{ item: DemoClass; spot: number } | null>(null);
  const [waiting, setWaiting] = useState<string[]>([]);
  const [open, setOpen] = useState<{ item: DemoClass; from: string; closing: boolean } | null>(null);
  const [done, setDone] = useState<{ item: DemoClass; spot: number; at: Point; closing: boolean } | null>(null);

  useEffect(() => {
    loadDemo()
      .then(({ days: next, all: history }) => {
        const now = new Date();
        const first = next.findIndex((day) => day.classes.some((item) => item.start > now));
        try {
          const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
          if (saved?.bookings && saved.owned) setSaved({ ...EMPTY, ...saved });
        } catch {}
        if (new URLSearchParams(window.location.search).get("vista") === "coach") setRole("coach");
        setDayIndex(Math.max(0, first));
        setPrefs(loadPrefs());
        setAll(history);
        setDays(next);
      })
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  const save = useCallback(
    (change: Partial<Saved>) => {
      const next = { ...saved, ...change };
      setSaved(next);
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {}
    },
    [saved]
  );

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

  /** Aparta el lugar y descuenta una clase. Devuelve false si no tiene paquete. */
  function book(item: DemoClass, spot: number, at: Point, plans = owned) {
    const current = bookings[item.key];
    if (blocked && !current) return false;
    const plan = current ? null : pickPlan(plans, item.start);
    if (!current && !plan) return false;
    save({
      bookings: { ...bookings, [item.key]: { spot, plan: current?.plan ?? plan!.uid } },
      owned: plan ? plans.map((p) => (p.uid === plan.uid && p.left !== null ? { ...p, left: p.left - 1 } : p)) : plans,
    });
    setDone({ item, spot, at, closing: false });
    return true;
  }

  /** Con menos horas de las permitidas se pierde la clase y se suma un strike. */
  function cancel(item: DemoClass) {
    const { [item.key]: removed, ...rest } = bookings;
    const late = isLate(item.start, prefs.cancelHours);
    const at = new Date().toISOString();
    save({
      bookings: rest,
      owned: late ? owned : owned.map((p) => (p.uid === removed.plan && p.left !== null ? { ...p, left: p.left + 1 } : p)),
      cancels: [...saved.cancels, { key: item.key, spot: removed.spot, at, late, reason: late ? lateReason(item, at, prefs, "Cancelaste") : undefined }],
      strikes: strikes + (late ? 1 : 0),
    });
    setAsking(null);
  }

  function closePaid(next: Tab) {
    setTab(next);
    setPaid((current) => current && { ...current, closing: true });
    setTimeout(() => setPaid(null), 420);
  }

  function goTo(next: Tab) {
    setTab(next);
    if (next !== "shop") setPending(null);
  }

  function closeDone(next: Tab) {
    setTab(next);
    setOpen(null);
    setDone((current) => current && { ...current, closing: true });
    setTimeout(() => setDone(null), 420);
  }

  function reset() {
    save(EMPTY);
    setHello(null);
    setPass(false);
    setClip(null);
    setJoining(false);
    setArrived(null);
    setWaiting([]);
    setCheckout(null);
    setPaid(null);
    setPending(null);
    setOpen(null);
    setDone(null);
    setTab("classes");
    setRole("client");
    rememberMe(null);
  }

  const classes = days?.flatMap((day) => day.classes) ?? [];
  const mine = classes.filter((item) => bookings[item.key]);
  const coaches = [...new Map(classes.flatMap((item) => item.coaches).map((coach) => [coach.id, coach])).values()];
  const upcoming = mine[0] ?? null;
  const day = days?.[dayIndex];
  const credits = owned.some((p) => p.left === null) ? "Ilimitado" : owned.length ? plural(owned.reduce((sum, p) => sum + (p.left ?? 0), 0)) : null;
  const sameDay = (item: DemoClass) => mine.filter((other) => toISODate(other.start) === toISODate(item.start)).length;

  return (
    <main className={s.page}>
      <section className={s.about}>
        <h1>Una app, tres vistas</h1>
        <p>
          Usa los horarios publicados del estudio. Los lugares ocupados son de ejemplo, y ninguna reserva ni compra es real.
        </p>
        <div className={s.roles} role="group" aria-label="Ver como">
          <button type="button" aria-pressed={role === "client"} onClick={() => setRole("client")}>Cliente<small>Reserva, compra y ve clases on demand</small></button>
          <button type="button" aria-pressed={role === "coach"} onClick={() => setRole("coach")}>Coach<small>Quién viene, frecuentes y su quincena</small></button>
          <Link href="/reservas/admin">Administración<small>Ingresos, ocupación y clientes</small></Link>
        </div>
        <div className={s.aboutActions}>
          <button type="button" onClick={reset}>Reiniciar demo</button>
          <Link href="/dashboard">Volver a CAAMP OS</Link>
        </div>
      </section>

      <div className={s.device}>
        <div className={s.phone} ref={phone}>
          <div className={s.home} data-behind={Boolean(open && !open.closing)} inert={Boolean(open || done || checkout || paid || pass || clip || joining || arrived || hello || (user === null && role === "client"))}>
            <header className={s.top}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/caamp-logo.png" alt="CAAMP" />
              <div className={s.topRight}>
                {role === "coach" ? (
                  <button type="button" className={s.credits} onClick={() => setRole("client")}>Ver como cliente</button>
                ) : credits ? (
                  <button type="button" key={credits} className={s.credits} onClick={() => goTo("shop")}>{credits}</button>
                ) : null}
                <Link href="/dashboard" className={s.pill}>Salir</Link>
              </div>
            </header>

            {role === "coach" ? (
              days ? <CoachView classes={classes} all={all} onClient={() => setRole("client")} /> : <p className={s.note}>Cargando clases...</p>
            ) : tab === "classes" ? (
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
                        const spot = bookings[item.key]?.spot;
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
            ) : tab === "online" ? (
              <OnDemand
                clips={sampleClips(coaches)}
                state={saved.online}
                onChange={(online) => save({ online })}
                onOpen={setClip}
                onSubscribe={() => setJoining(true)}
              />
            ) : tab === "shop" ? (
              <Shop
                key={owned.length}
                onReset={reset}
                owned={owned}
                pending={pending ? `el lugar ${pending.spot}` : null}
                onDropPending={() => setPending(null)}
                onChoose={setCheckout}
                onStopRenewal={(uid) => save({ bookings, owned: owned.map((p) => (p.uid === uid ? { ...p, renews: false } : p)) })}
              />
            ) : tab === "profile" ? (
              <Profile
                coaches={coaches}
                upcoming={mine}
                owned={owned}
                checkIns={checkIns}
                history={<StrikeHistory cancels={saved.cancels} fines={saved.fines} prefs={prefs} />}
                strikes={`${strikes} de ${prefs.strikes}`}
                userName={user ?? ""}
                onCoach={() => setRole("coach")}
                onLogout={() => {
                  setTab("classes");
                  save({ user: null });
                }}
                onPass={() => setPass(true)}
                onBookings={() => goTo("mine")}
                onShop={() => goTo("shop")}
              />
            ) : (
              <div className={s.scroll}>
                <h2 className={s.heading}>Mis reservas</h2>
                {strikes > 0 ? (
                  <div className={s.strikes} data-blocked={blocked}>
                    <strong>{blocked ? `Debes una multa de ${money(prefs.fine)}` : `Llevas ${strikes} de ${prefs.strikes} strikes`}</strong>
                    <p>{blocked ? `Juntaste ${strikes} cancelaciones tardías. No puedes reservar hasta pagarla.` : `Es por cancelar con menos de ${prefs.cancelHours} horas. Con ${prefs.strikes} hay una multa de ${money(prefs.fine)}.`}</p>
                    {blocked ? <button type="button" onClick={() => save({ strikes: 0, fines: [...saved.fines, { at: new Date().toISOString(), amount: prefs.fine }] })}>Simular pago de {money(prefs.fine)}</button> : <button type="button" onClick={() => goTo("profile")}>Ver por qué</button>}
                    {blocked ? <StrikeHistory cancels={saved.cancels} fines={saved.fines} prefs={prefs} /> : null}
                  </div>
                ) : null}
                {mine.length === 0 ? <p className={s.note}>Todavía no reservas. Elige una clase y aparta tu lugar.</p> : null}
                {mine.map((item) => (
                  <article key={item.key} className={s.booking}>
                    <TicketBody item={item} spot={bookings[item.key].spot} />
                    {item.start < new Date() ? null : asking === item.key ? (
                      <div className={s.askCancel}>
                        <p>Faltan menos de {prefs.cancelHours} horas. Si cancelas pierdes la clase y llevas un strike.</p>
                        <button type="button" onClick={() => setAsking(null)}>Conservar</button>
                        <button type="button" onClick={() => cancel(item)}>Sí, cancelar</button>
                      </div>
                    ) : (
                      <>
                        <p>{isLate(item.start, prefs.cancelHours) ? "Ya pasó la hora límite para cancelar sin strike." : `Cancela sin strike hasta ${dayLabel(limitOf(item, prefs)).toLowerCase()}, ${clock(limitOf(item, prefs))}`}</p>
                        <button type="button" className={s.cancel} onClick={() => (isLate(item.start, prefs.cancelHours) ? setAsking(item.key) : cancel(item))}>Cancelar reserva</button>
                      </>
                    )}
                  </article>
                ))}
              </div>
            )}

            {role === "client" ? <nav className={s.tabs} data-tab={tab}>
              <button type="button" aria-current={tab === "classes"} onClick={() => goTo("classes")}>
                <CalendarDays size={22} /> Clases
              </button>
              <button type="button" aria-current={tab === "mine"} onClick={() => goTo("mine")}>
                <Ticket size={22} /> Reservas
                {mine.length ? <b key={mine.length}>{mine.length}</b> : null}
              </button>
              <button type="button" aria-current={tab === "online"} onClick={() => goTo("online")}>
                <CirclePlay size={22} /> On demand
              </button>
              <button type="button" aria-current={tab === "shop"} onClick={() => goTo("shop")}>
                <ShoppingBag size={22} /> Comprar
              </button>
              <button type="button" aria-current={tab === "profile"} onClick={() => goTo("profile")}>
                <User size={22} /> Perfil
              </button>
            </nav> : null}
          </div>

          {days && user === null && role === "client" ? (
            <Onboarding
              onDone={(person) => {
                const name = person?.name.split(" ")[0] ?? "";
                rememberMe(person);
                setHello({ name, isNew: Boolean(person), closing: false });
                setTimeout(() => save({ user: name }), 700);
              }}
            />
          ) : null}

          {hello ? (
            <div
              className={s.done}
              data-closing={hello.closing}
              role="dialog"
              aria-label="Bienvenida"
              style={{ "--x": "50%", "--y": "90%" } as React.CSSProperties}
            >
              <svg viewBox="0 0 96 96" className={s.check} aria-hidden="true">
                <circle cx="48" cy="48" r="44" />
                <path d="M29 50 L43 63 L68 35" />
              </svg>
              <h2>{hello.isNew ? <>Ya eres CAAMP{hello.name ? <>,<br />{hello.name}</> : null}.</> : <>Qué bueno<br />verte.</>}</h2>
              <p className={s.welcome}>{hello.isNew ? "Tu registro y tu firma quedaron listos. Aparta tu primera clase." : "Tus clases te están esperando."}</p>
              <div className={s.doneActions}>
                <button
                  type="button"
                  className={s.dark}
                  onClick={() => {
                    setHello({ ...hello, closing: true });
                    setTimeout(() => setHello(null), 420);
                  }}
                >
                  Ver clases
                </button>
              </div>
            </div>
          ) : null}

          {open ? (
            <ClassDetail
              key={open.item.key}
              item={open.item}
              from={open.from}
              closing={open.closing}
              booked={bookings[open.item.key]?.spot}
              dayFull={!bookings[open.item.key] && sameDay(open.item) >= (pickPlan(owned, open.item.start) ? planOf(pickPlan(owned, open.item.start)!).perDay ?? Infinity : Infinity)}
              waiting={waiting.includes(open.item.key)}
              blocked={blocked}
              onBlocked={() => { goTo("mine"); closeClass(); }}
              onWait={() => setWaiting((list) => [...list, open.item.key])}
              onClose={closeClass}
              onBook={(spot, element) => {
                const box = phone.current!.getBoundingClientRect();
                const seat = element.getBoundingClientRect();
                const at = { x: seat.left - box.left + seat.width / 2, y: seat.top - box.top + seat.height / 2 };
                if (book(open.item, spot, at)) return;
                setPending({ item: open.item, spot });
                setTab("shop");
                closeClass();
              }}
            />
          ) : null}

          {checkout ? (
            <Checkout
              plan={checkout}
              onClose={() => setCheckout(null)}
              onPaid={(renews) => {
                save({ bookings, owned: [...owned, buy(checkout, renews)] });
                setPaid({ plan: checkout, renews, closing: false });
                setTimeout(() => setCheckout(null), 700);
              }}
            />
          ) : null}

          {clip && saved.online.active ? (
            <ClipPlayer
              key={clip.id}
              clip={clip}
              from={saved.online.progress[clip.id] ?? 0}
              onClose={(seconds) => {
                save({ online: { ...saved.online, progress: { ...saved.online.progress, [clip.id]: seconds } } });
                setClip(null);
              }}
            />
          ) : clip || joining ? (
            <OnlineCheckout
              clip={clip}
              onClose={() => { setClip(null); setJoining(false); }}
              onPaid={() => {
                save({ online: { ...saved.online, active: true } });
                setJoining(false);
              }}
            />
          ) : null}

          {pass ? (
            <PassSheet
              next={upcoming}
              when={upcoming ? `${dayLabel(upcoming.start).toLowerCase()} ${clock(upcoming.start)}, lugar ${bookings[upcoming.key].spot}` : ""}
              onClose={() => setPass(false)}
              onCheckIn={() => {
                const checkIn = {
                  date: toISODate(new Date()),
                  spot: upcoming ? bookings[upcoming.key].spot : 4,
                  coachId: upcoming?.coaches[0]?.id ?? null,
                };
                const rest = { ...bookings };
                if (upcoming) delete rest[upcoming.key];
                setArrived({ total: totalClasses(checkIns) + 1, closing: false });
                setTimeout(() => {
                  save({ bookings: rest, checkIns: [...checkIns, checkIn] });
                  setPass(false);
                }, 700);
              }}
            />
          ) : null}

          {arrived ? (
            <div
              className={s.done}
              data-closing={arrived.closing}
              role="dialog"
              aria-label="Entrada registrada"
              style={{ "--x": "50%", "--y": "62%" } as React.CSSProperties}
            >
              <p className={s.bigCount}>{arrived.total}</p>
              <h2>clases en<br />CAAMP.</h2>
              <p className={s.welcome}>Ya estás dentro. A entrenar.</p>
              <div className={s.doneActions}>
                <button
                  type="button"
                  className={s.dark}
                  onClick={() => {
                    setTab("profile");
                    setArrived({ ...arrived, closing: true });
                    setTimeout(() => setArrived(null), 420);
                  }}
                >
                  Ver mi avance
                </button>
              </div>
            </div>
          ) : null}

          {paid ? (
            <div
              className={s.done}
              data-closing={paid.closing}
              role="dialog"
              aria-label="Compra confirmada"
              style={{ "--x": "50%", "--y": "88%" } as React.CSSProperties}
            >
              <p className={s.bigCount}>{paid.plan.classes === null ? "∞" : <CountUp to={paid.plan.classes} />}</p>
              <h2>{paid.plan.classes === null ? <>Clases<br />ilimitadas.</> : paid.plan.classes === 1 ? <>clase<br />lista.</> : <>clases<br />listas.</>}</h2>
              <div className={s.ticket}>
                <div className={s.ticketTop}>
                  <div>
                    <strong>{paid.plan.name}</strong>
                    <span>{paid.renews ? "Se renueva cada mes" : `Vigencia de ${duration(paid.plan)}`}</span>
                  </div>
                  <strong>{money(paid.plan.price)}</strong>
                </div>
                <p>Compra simulada, sin cobro.</p>
              </div>
              <div className={s.doneActions}>
                {pending ? (
                  <button
                    type="button"
                    className={s.dark}
                    onClick={() => {
                      const { item, spot } = pending;
                      closePaid("classes");
                      setPending(null);
                      book(item, spot, CENTER);
                    }}
                  >
                    Reservar lugar {pending.spot}
                  </button>
                ) : (
                  <button type="button" className={s.dark} onClick={() => closePaid("classes")}>Reservar una clase</button>
                )}
                <button type="button" onClick={() => { setPending(null); closePaid("shop"); }}>Listo</button>
              </div>
            </div>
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
  dayFull: boolean;
  waiting: boolean;
  blocked: boolean;
  onBlocked: () => void;
  onWait: () => void;
  onClose: () => void;
  onBook: (spot: number, element: HTMLElement) => void;
};

function ClassDetail({ item, from, closing, booked, dayFull, waiting, blocked, onBlocked, onWait, onClose, onBook }: DetailProps) {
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
        {blocked && !booked ? (
          <button type="button" onClick={onBlocked}>Paga tu multa para reservar</button>
        ) : dayFull ? (
          <button type="button" disabled>Llegaste a tus reservas de este día</button>
        ) : full ? (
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
