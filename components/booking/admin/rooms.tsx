"use client";

import { useState } from "react";
import { Check, HeartPulse, X } from "lucide-react";
import { toast } from "sonner";

import { isActive, roomOf, statusOf, type Admin, type Client, type Room } from "@/lib/admin-demo";
import { ROWS, SPOTS, clock, dayLabel, type DemoClass } from "@/lib/booking-demo";
import { ClientPicker, Tag, editClient, type ViewProps } from "./shared";
import s from "./admin.module.css";

const credit = (state: Admin, id: string, amount: number) =>
  editClient(state, id, (client) => (client.left === null ? client : { ...client, left: Math.max(0, client.left + amount) }));

export function Rooms({ state, update, app, days }: ViewProps) {
  const [day, setDay] = useState(() => Math.max(0, days.findIndex((item) => item.classes.some((other) => other.start > new Date()))));
  const [key, setKey] = useState<string | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const classes = days[day]?.classes ?? [];
  const item: DemoClass | undefined = classes.find((other) => other.key === key) ?? classes.find((other) => other.start > new Date()) ?? classes[0];

  const pickDay = (
    <div className={s.tabs} role="group" aria-label="Día">
      {days.map((other, index) => (
        <button key={index} type="button" aria-pressed={index === day} onClick={() => { setDay(index); setKey(null); setAsking(null); }}>
          {["Hoy", "Mañana"].includes(dayLabel(other.date)) ? dayLabel(other.date) : dayLabel(other.date).split(",")[0]}
        </button>
      ))}
    </div>
  );
  if (!item) return <>{pickDay}<p className={s.empty}>No hay clases este día.</p></>;

  const { room, seats, wait } = roomOf(state, app, item);
  const taken = seats.map((seat) => seat.spot);
  const free = ROWS.flat().filter((spot) => !taken.includes(spot)).sort((a, b) => a - b);
  const inside = new Set([...seats.map((seat) => seat.client?.id), ...room.wait!]);
  const others = state.clients.filter((client) => !inside.has(client.id));
  const setRoom = (current: Admin, change: Partial<Room>): Admin => ({ ...current, rooms: { ...current.rooms, [item.key]: { ...room, ...change } } });

  function add(client: Client) {
    const active = isActive(client) && !client.frozen;
    if (!active && !state.prefs.payLater) return toast.error(`${client.name} no tiene un plan vigente. Véndele uno primero.`);
    if (!free.length) {
      update((current) => setRoom(current, { wait: [...room.wait!, client.id] }));
      return toast.success(`${client.name} entró a la lista de espera`);
    }
    const spot = free[0];
    update((current) => credit(setRoom(current, { added: [...room.added, { spot, clientId: client.id, paid: active }] }), client.id, active ? -1 : 0));
    toast.success(`${client.name}, lugar ${spot}`);
  }

  function cancel(spot: number) {
    const seat = seats.find((other) => other.spot === spot)!;
    const wasAdded = room.added.some((entry) => entry.spot === spot);
    // Solo entra quien puede tomar la clase: con plan vigente, o si se permite pagar al llegar.
    const next = state.prefs.autoWait ? wait.find((client) => state.prefs.payLater || (isActive(client) && !client.frozen)) : undefined;
    update((current) => {
      const added = room.added.filter((entry) => entry.spot !== spot);
      let result = setRoom(current, {
        here: room.here.filter((other) => other !== spot),
        gone: wasAdded ? room.gone : [...room.gone, spot],
        added: next ? [...added, { spot, clientId: next.id, paid: isActive(next) }] : added,
        wait: next ? room.wait!.filter((id) => id !== next.id) : room.wait,
      });
      if (seat.client && seat.paid && state.prefs.refund) result = credit(result, seat.client.id, 1);
      if (next && isActive(next)) result = credit(result, next.id, -1);
      return result;
    });
    setAsking(null);
    toast.success(next ? `${seat.name} canceló. ${next.name} entró desde la lista de espera.` : `Se liberó el lugar ${spot}`);
  }

  const toggle = (spot: number) => update((current) => setRoom(current, { here: room.here.includes(spot) ? room.here.filter((other) => other !== spot) : [...room.here, spot] }));

  return (
    <>
      {pickDay}
      <div className={s.rooms}>
        <ul className={s.times}>
          {classes.map((other) => {
            const count = roomOf(state, app, other).seats.length;
            return (
              <li key={other.key}>
                <button type="button" aria-pressed={other.key === item.key} onClick={() => { setKey(other.key); setAsking(null); }}>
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
          <ClientPicker clients={others} onPick={add} label={free.length ? `Agregar cliente (lugar ${free[0]})` : "Agregar a la lista de espera"} />

          <ul className={s.rows}>
            {seats.map((seat) => {
              const here = room.here.includes(seat.spot);
              return (
                <li key={seat.spot} className={s.seat} data-here={here}>
                  <span className={s.spot}>{seat.spot}</span>
                  <div>
                    <strong>{seat.name}</strong>
                    <span>{!seat.paid ? "Paga al llegar" : seat.first ? "Primera vez" : seat.client ? (seat.client.left === null ? "Ilimitado" : `Le quedan ${seat.client.left}`) : "Reservó desde la app"}</span>
                  </div>
                  {asking === seat.spot ? (
                    <span className={s.actions}>
                      <button type="button" className={s.plain} onClick={() => setAsking(null)}>No</button>
                      <button type="button" className={s.danger} onClick={() => cancel(seat.spot)}>Sí, cancelar</button>
                    </span>
                  ) : (
                    <span className={s.actions}>
                      {!seat.you && <button type="button" className={s.plain} onClick={() => setAsking(seat.spot)} aria-label={`Cancelar a ${seat.name}`}><X size={19} /></button>}
                      <button type="button" className={s.checkin} aria-pressed={here} onClick={() => toggle(seat.spot)} aria-label={`Llegó ${seat.name}`}>{here ? <Check size={20} strokeWidth={3} /> : "Llegó"}</button>
                    </span>
                  )}
                  {seat.care && <p className={s.care}><HeartPulse size={16} /> {seat.care}</p>}
                </li>
              );
            })}
          </ul>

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
    </>
  );
}
