"use client";

import { useState } from "react";
import { Check, HeartPulse, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { addStrike, isActive, isLate, roomOf, statusOf, uid, type Admin, type Client, type Room, type Seat } from "@/lib/admin-demo";
import { ROWS, SPOTS, clock, dayLabel, endOf, type DemoClass } from "@/lib/booking-demo";
import { ClassClock } from "./log";
import { Panel, SearchBox, Tag, editClient, plain, type ViewProps } from "./shared";
import s from "./admin.module.css";

const credit = (state: Admin, id: string, amount: number) =>
  editClient(state, id, (client) => (client.left === null ? client : { ...client, left: Math.max(0, client.left + amount) }));
const canUse = (client: Client) => isActive(client) && !client.frozen && !client.fine;

export function Rooms({ state, update, app, days, desk, go, owner }: ViewProps) {
  const [day, setDay] = useState(() => Math.max(0, days.findIndex((item) => item.classes.some((other) => endOf(other) > new Date()))));
  const [key, setKey] = useState<string | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [last, setLast] = useState<number | null>(null);
  const classes = days[day]?.classes ?? [];
  const item: DemoClass | undefined = classes.find((other) => other.key === key) ?? classes.find((other) => endOf(other) > new Date()) ?? classes[0];
  const clear = () => { setAsking(null); setLast(null); };

  const pickDay = (
    <div className={s.tabs} role="group" aria-label="Día">
      {days.map((other, index) => (
        <button key={index} type="button" aria-pressed={index === day} onClick={() => { setDay(index); setKey(null); clear(); }}>
          {["Hoy", "Mañana"].includes(dayLabel(other.date)) ? dayLabel(other.date) : dayLabel(other.date).split(",")[0]}
        </button>
      ))}
    </div>
  );
  if (!item) return <>{pickDay}<p className={s.empty}>No hay clases este día.</p></>;

  const { room, seats, wait, cancels, full, counted } = roomOf(state, app, item);
  const free = ROWS.flat().filter((spot) => !seats.some((seat) => seat.spot === spot));
  const inside = new Set([...seats.map((seat) => seat.client?.id), ...room.wait]);
  const setRoom = (current: Admin, change: Partial<Room>): Admin => ({ ...current, rooms: { ...current.rooms, [item.key]: { ...room, ...change } } });
  // Solo devuelve lo de esta clase y sus clientes, para no borrar la bitácora.
  const undo = { action: { label: "Deshacer", onClick: () => update((current) => ({ ...current, clients: state.clients, rooms: { ...current.rooms, [item!.key]: room } })) } };
  const touched = seats.find((seat) => seat.spot === last);
  const late = isLate(item.start, state.prefs.cancelHours);

  function add(client: Client, spot: number, isNew = false) {
    if (client.fine) return toast.error(`${client.name} debe una multa de $${client.fine}. Cóbrala en Clientes para que pueda entrar.`);
    if (client.frozen) return toast.error(`El plan de ${client.name} está congelado`);
    const active = isActive(client);
    update((current) => {
      const next = isNew ? { ...current, clients: [client, ...current.clients] } : current;
      if (!spot) return setRoom(next, { wait: [...room.wait, client.id] });
      return credit(setRoom(next, { added: [...room.added, { spot, clientId: client.id, paid: active }] }), client.id, active ? -1 : 0);
    });
    setAdding(null);
    toast.success(!spot ? `${client.name} entró a la lista de espera` : `${client.name}, lugar ${spot}${active ? "" : ". Falta cobrarle"}`, undo);
  }

  function cancel(seat: Seat) {
    const wasAdded = room.added.some((entry) => entry.spot === seat.spot);
    const next = state.prefs.autoWait ? wait.find(canUse) : undefined;
    const strikes = (seat.client?.strikes ?? 0) + 1;
    update((current) => {
      const added = room.added.filter((entry) => entry.spot !== seat.spot);
      let result = setRoom(current, {
        here: room.here.filter((other) => other !== seat.spot),
        cancels: [...room.cancels, { spot: seat.spot, name: seat.name, clientId: seat.client?.id ?? null, at: new Date().toISOString(), late, base: !wasAdded }],
        added: next ? [...added, { spot: seat.spot, clientId: next.id, paid: true }] : added,
        wait: next ? room.wait.filter((id) => id !== next.id) : room.wait,
      });
      if (seat.client && late) result = editClient(result, seat.client.id, (client) => addStrike(client, current.prefs, item!, new Date().toISOString()));
      else if (seat.client && seat.paid) result = credit(result, seat.client.id, 1);
      return next ? credit(result, next.id, -1) : result;
    });
    clear();
    const outcome = !late ? "Se le devolvió su clase" : strikes >= state.prefs.strikes ? `Llegó a ${strikes} strikes: multa de $${state.prefs.fine}` : `Lleva ${strikes} ${strikes === 1 ? "strike" : "strikes"}`;
    toast.success(`${seat.name} canceló. ${outcome}.${next ? ` Entró ${next.name} de la lista de espera.` : ""}`, late && !owner ? undefined : undo);
  }

  function toggle(spot: number) {
    navigator.vibrate?.(10);
    setLast(spot);
    update((current) => setRoom(current, { here: room.here.includes(spot) ? room.here.filter((other) => other !== spot) : [...room.here, spot] }));
  }

  return (
    <>
      {pickDay}
      <div className={s.rooms}>
        <ul className={s.times}>
          {classes.map((other) => {
            const count = roomOf(state, app, other).seats.length;
            return (
              <li key={other.key}>
                <button type="button" aria-pressed={other.key === item.key} onClick={() => { setKey(other.key); clear(); }}>
                  <strong>{clock(other.start)}</strong>
                  <span>{other.name}, {other.coaches.map((coach) => coach.name).join(" + ")}</span>
                  <b data-full={count >= SPOTS}>{count >= SPOTS ? "Llena" : `${count}/${SPOTS}`}</b>
                </button>
              </li>
            );
          })}
        </ul>

        <section key={item.key}>
          <div className={s.roomHead}>
            <h2>{item.name}, {clock(item.start)}</h2>
            <p><b>{room.here.length}</b> de {seats.length} llegaron</p>
          </div>

          <ClassClock key={`clock-${item.key}`} item={item} state={state} update={update} desk={desk} />

          <div className={s.map}>
            {ROWS.map((row) => (
              <div key={row[0]}>
                {row.map((spot) => {
                  const seat = seats.find((other) => other.spot === spot);
                  const here = room.here.includes(spot);
                  return (
                    <button
                      key={spot}
                      type="button"
                      data-state={!seat ? "free" : here ? "here" : "booked"}
                      data-care={Boolean(seat?.care)}
                      disabled={!seat && !desk}
                      aria-label={seat ? `Lugar ${spot}, ${seat.name}, ${here ? "ya llegó" : "sin llegar"}` : `Lugar ${spot}, libre`}
                      onClick={() => (!seat ? setAdding(spot) : desk ? toggle(spot) : setLast(spot))}
                    >
                      <span>{spot}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className={s.touched} aria-live="polite">
            {touched ? <><b>{touched.name}</b>, lugar {touched.spot}. {room.here.includes(touched.spot) ? "Ya llegó." : "Sin llegar."}</> : desk ? "Toca un lugar cuando llegue la persona. Uno libre es para agregar a alguien." : "El check-in lo hace front desk."}
          </p>

          {desk && <button type="button" className={s.walkin} onClick={() => setAdding(free[0] ?? 0)}><Plus size={20} /> {free.length ? "Agregar persona sin reserva" : "Agregar a lista de espera"}</button>}

          <h3>Por lugar</h3>
          <ul className={s.rows}>
            {seats.map((seat) => {
              const here = room.here.includes(seat.spot);
              return (
                <li key={seat.spot} className={s.seat} data-here={here}>
                  <span className={s.spot}>{seat.spot}</span>
                  <div>
                    <strong>{seat.name}</strong>
                    <span data-low={!seat.paid}>{!seat.paid ? "Falta cobrarle" : seat.first ? "Primera vez" : seat.client ? (seat.client.left === null ? "Ilimitado" : `Le quedan ${seat.client.left}`) : "Reservó desde la app"}</span>
                  </div>
                  {!desk ? <span className={s.arrived}>{here ? "Llegó" : ""}</span> : asking === seat.spot ? null : (
                    <span className={s.actions}>
                      {!seat.paid && seat.client && <button type="button" className={s.plain} onClick={() => go("Vender", seat.client!.id)}>Cobrar</button>}
                      {!seat.you && <button type="button" className={s.plain} onClick={() => setAsking(seat.spot)} aria-label={`Cancelar a ${seat.name}`}><X size={19} /></button>}
                      <button type="button" className={s.checkin} aria-pressed={here} onClick={() => toggle(seat.spot)} aria-label={`Llegó ${seat.name}`}>{here ? <Check size={20} strokeWidth={3} /> : "Llegó"}</button>
                    </span>
                  )}
                  {asking === seat.spot && (
                    <div className={s.ask}>
                      <p>{late ? `Faltan menos de ${state.prefs.cancelHours} horas: pierde la clase y lleva un strike.` : "Está a tiempo: se le devuelve su clase."}</p>
                      <button type="button" className={s.plain} onClick={() => setAsking(null)}>No</button>
                      <button type="button" className={s.danger} onClick={() => cancel(seat)}>Sí, cancelar</button>
                    </div>
                  )}
                  {seat.care && <p className={s.care}><HeartPulse size={16} /> {seat.care}</p>}
                </li>
              );
            })}
          </ul>

          <h3>Cancelaron</h3>
          {cancels.length ? (
            <ul className={s.rows}>
              {cancels.map((other, index) => (
                <li key={index} className={s.line}>
                  <span>{other.name}<small>Lugar {other.spot}, canceló {cancelTime(other.at)}</small></span>
                  <span className={s.tag} data-status={other.late ? "Multa" : undefined}>{other.late ? "Tarde, strike" : "A tiempo"}</span>
                </li>
              ))}
            </ul>
          ) : <p className={s.hint}>Nadie ha cancelado.</p>}
          {full && seats.length < SPOTS && <p className={s.bonus}>Cuenta como clase llena para el bono: {seats.length} con lugar y {counted - seats.length} que canceló tarde.</p>}

          {wait.length > 0 && (
            <>
              <h3>Lista de espera</h3>
              <p className={s.hint}>{state.prefs.autoWait ? "Si alguien cancela, entra la primera persona con plan vigente." : "La entrada automática está apagada en Ajustes."}</p>
              <ul className={s.rows}>
                {wait.map((client, index) => <li key={client.id} className={s.line}><span>{index + 1}. {client.name}</span><Tag status={statusOf(client)} /></li>)}
              </ul>
            </>
          )}
        </section>
      </div>

      {adding !== null && <AddPerson clients={state.clients.filter((client) => !inside.has(client.id))} spot={adding} onAdd={add} onClose={() => setAdding(null)} />}
    </>
  );
}

export function cancelTime(iso: string) {
  const date = new Date(iso);
  const label = dayLabel(date);
  return `${label === "Hoy" ? "hoy" : label === "Mañana" ? "mañana" : date.toLocaleDateString("es-MX", { weekday: "long", day: "numeric" })} a las ${clock(date)}`;
}

function AddPerson({ clients, spot, onAdd, onClose }: { clients: Client[]; spot: number; onAdd: (client: Client, spot: number, isNew?: boolean) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const found = text.trim().length > 1 ? clients.filter((client) => plain(client.name).includes(plain(text.trim())) || client.phone.includes(text.trim())).slice(0, 8) : [];

  return (
    <Panel title={spot ? `Lugar ${spot}` : "Lista de espera"} onClose={onClose}>
      {!creating ? (
        <>
          <SearchBox value={text} onChange={setText} label="Buscar cliente" />
          <ul className={s.rows}>
            {found.map((client) => (
              <li key={client.id}><button type="button" className={s.person} onClick={() => onAdd(client, spot)}><strong>{client.name}</strong><span>{client.phone}</span><span /><Tag status={statusOf(client)} /></button></li>
            ))}
          </ul>
          {text.trim().length > 1 && !found.length && <p className={s.hint}>No está registrado, o ya está en la clase.</p>}
          <button type="button" className={s.walkin} onClick={() => setCreating(true)}><Plus size={20} /> Es cliente nuevo</button>
        </>
      ) : (
        <form className={s.form} onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const read = (name: string) => String(data.get(name) ?? "").trim();
          if (!read("name")) return;
          const now = new Date().toISOString();
          onAdd({ id: uid(), name: read("name"), phone: read("phone"), planId: null, left: 0, expires: now, frozen: false, away: 0, visits: 0, debt: 0, strikes: 0, fine: 0, events: [], waiver: data.get("waiver") === "on", care: read("care"), emergency: read("emergency"), note: "", joined: now }, spot, true);
        }}>
          <p className={s.hint}>Es una demo: usa datos inventados.</p>
          <label className={s.label}>Nombre y apellido<input className={s.field} name="name" required autoComplete="off" defaultValue={text} /></label>
          <label className={s.label}>Teléfono<input className={s.field} name="phone" inputMode="tel" autoComplete="off" /></label>
          <label className={s.label}>Lesión o condición<input className={s.field} name="care" autoComplete="off" /></label>
          <label className={s.label}>Contacto de emergencia<input className={s.field} name="emergency" autoComplete="off" /></label>
          <label className={s.checkbox}><input type="checkbox" name="waiver" /> Ya firmó la responsiva</label>
          <button type="submit" className={s.main}>{spot ? "Agregar a la clase" : "Agregar a la espera"}</button>
        </form>
      )}
    </Panel>
  );
}
