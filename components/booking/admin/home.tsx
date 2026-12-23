"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { PAST, daysTo, isActive, paidTotal, planName, statusOf, uid, when, type Client } from "@/lib/admin-demo";
import { SPOTS, clock, type DemoClass } from "@/lib/booking-demo";
import { money, plural } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { editClient, percent, type ViewProps } from "./shared";
import s from "../admin-demo.module.css";

const short = (value: number) => `$${Math.round(value / 1000)}k`;
const full = (items: DemoClass[]) => (items.length ? items.reduce((sum, item) => sum + item.taken.length, 0) / (items.length * SPOTS) : 0);
const hour = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
type Task = { id: string; group: string; client: Client; detail: string; action: string };

export function Home({ state, update, sales, days, classes }: ViewProps) {
  const [month, setMonth] = useState(5);
  const [cell, setCell] = useState<DemoClass | null>(null);
  const income = paidTotal(sales);

  const plans = useMemo(() => {
    const items = sales.flatMap((sale) => sale.items).filter((item) => item.kind === "plan");
    return state.plans
      .map((plan) => {
        const own = items.filter((item) => item.ref === plan.id);
        return { plan, count: own.length, total: own.reduce((sum, item) => sum + item.price, 0) };
      })
      .filter((item) => item.count)
      .sort((a, b) => b.total - a.total);
  }, [sales, state.plans]);

  const months = [...PAST, income].map((value, index) => {
    const now = new Date();
    return { value, date: new Date(now.getFullYear(), now.getMonth() - 5 + index, 1) };
  });
  const top = Math.max(...months.map((item) => item.value));
  const growth = income / PAST[4] - 1;
  const name = (date: Date, style: "short" | "long") => date.toLocaleDateString("es-MX", { month: style }).replace(".", "");

  const times = [...new Set(classes.map((item) => hour(item.start)))].sort();
  const coaches = [...new Map(classes.flatMap((item) => item.coaches).map((coach) => [coach.id, coach])).values()]
    .map((coach) => {
      const own = classes.filter((item) => item.coaches.some((other) => other.id === coach.id));
      return { coach, count: own.length, rate: full(own) };
    })
    .sort((a, b) => b.count - a.count || b.rate - a.rate);
  const quiet = [...classes].sort((a, b) => a.taken.length - b.taken.length)[0];

  const debt = state.clients.reduce((sum, client) => sum + client.debt + client.fine, 0);
  const rejected = state.clients.filter((client) => client.debt || client.fine).length;
  const active = state.clients.filter(isActive).length;
  const fresh = state.clients.filter((client) => toISODate(new Date(client.joined)).startsWith(state.month)).length;
  const latest = [...sales].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
  const shown = months[month];

  // La lista se arma al entrar, para que lo atendido se quede marcado en su lugar.
  const [tasks] = useState<Task[]>(() => [
    ...state.clients.filter((client) => client.debt).map((client) => ({ id: `pay-${client.id}`, group: "Pago rechazado", client, detail: `${planName(state, client.planId)}, ${money(client.debt)}`, action: "Reintentar" })),
    ...state.clients
      .filter((client) => statusOf(client) === "Por vencer" && client.planId !== "taste")
      .slice(0, 3)
      .map((client) => ({ id: `end-${client.id}`, group: "Por vencer", client, detail: client.left !== null && client.left <= 2 ? `${planName(state, client.planId)}, le ${client.left === 1 ? "queda" : "quedan"} ${plural(client.left)}` : `${planName(state, client.planId)}, vence en ${daysTo(client.expires)} ${daysTo(client.expires) === 1 ? "día" : "días"}`, action: "Recordar" })),
    ...state.clients.filter((client) => client.away >= 14 && client.away < 20).map((client) => ({ id: `away-${client.id}`, group: `Lleva ${client.away} días sin venir`, client, detail: planName(state, client.planId), action: "Escribirle" })),
  ]);

  function attend(task: Task) {
    update((current) => {
      const next = { ...current, reminded: [...current.reminded, task.id] };
      const plan = current.plans.find((item) => item.id === task.client.planId);
      if (!task.id.startsWith("pay-") || !plan) return next;
      const expires = new Date();
      expires.setDate(expires.getDate() + 30);
      return editClient(
        { ...next, sales: [...next.sales, { id: uid(), at: new Date().toISOString(), clientId: task.client.id, client: task.client.name, items: [{ kind: "plan", ref: plan.id, label: plan.name, qty: 1, price: task.client.debt }], discount: 0, total: task.client.debt, method: "En línea", paid: true }] },
        task.client.id,
        (client) => ({ ...client, debt: 0, expires: expires.toISOString() })
      );
    });
    toast.success(task.id.startsWith("pay-") ? `Pago de ${task.client.name} recuperado` : `Recordatorio marcado para ${task.client.name}`);
  }

  return (
    <>
      <section className={s.lead}>
        <p>Ingresos de {name(shown.date, "long")}{month === 5 ? ", hasta hoy" : ""}</p>
        <h1 key={month}>{money(shown.value)}</h1>
        {month === 5 ? <p>{percent(growth)} más que en todo {name(months[4].date, "long")}</p> : <p>Toca {name(months[5].date, "long")} para volver a este mes</p>}
      </section>

      <div className={s.months} role="group" aria-label="Ingresos por mes">
        {months.map((item, index) => (
          <button key={index} type="button" aria-pressed={index === month} onClick={() => setMonth(index)} aria-label={`${name(item.date, "long")}, ${money(item.value)}`}>
            <span>{short(item.value)}</span>
            <i style={{ height: `calc((100% - 64px) * ${item.value / top})`, animationDelay: `${index * 70}ms` }} />
            <small>{name(item.date, "short")}</small>
          </button>
        ))}
      </div>

      <dl className={s.facts}>
        <div><dt>Clientes activos</dt><dd>{active}</dd><dd>{fresh} nuevos este mes</dd></div>
        <div><dt>Ocupación, próximos 7 días</dt><dd>{percent(full(classes))}</dd><dd>{classes.length} clases en el horario</dd></div>
        <div><dt>Por cobrar</dt><dd>{money(debt)}</dd><dd>{rejected === 0 ? "Todo al corriente" : rejected === 1 ? "1 pago o multa pendiente" : `${rejected} pagos y multas pendientes`}</dd></div>
      </dl>

      <div className={s.split}>
        <section>
          <h2>Por atender <span>{tasks.filter((task) => !state.reminded.includes(task.id)).length}</span></h2>
          <ul className={s.tasks}>
            {tasks.map((task) => {
              const done = state.reminded.includes(task.id);
              return (
                <li key={task.id} data-done={done}>
                  <div>
                    <small data-alert={task.group === "Pago rechazado"}>{task.group}</small>
                    <strong>{task.client.name}</strong>
                    <span>{task.detail}</span>
                  </div>
                  <button type="button" disabled={done} onClick={() => attend(task)}>
                    {done ? <><Check size={17} strokeWidth={3} /> Listo</> : task.action}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h2>Planes vendidos en {name(months[5].date, "long")}</h2>
          <ul className={s.plans}>
            {plans.map(({ plan, count, total }, index) => (
              <li key={plan.id}>
                <span>{plan.name}<small>{count} {count === 1 ? "venta" : "ventas"}</small></span>
                <strong>{money(total)}</strong>
                <i><b style={{ width: `${(100 * total) / plans[0].total}%`, animationDelay: `${index * 50}ms` }} /></i>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <h2>Qué horarios se llenan</h2>
        <p className={s.note}>
          {cell
            ? `${cell.start.toLocaleDateString("es-MX", { weekday: "long" })} ${clock(cell.start)}, ${cell.name} con ${cell.coaches.map((coach) => coach.name).join(" + ")}: ${cell.taken.length} de ${SPOTS} lugares.`
            : quiet
              ? `La más vacía es ${quiet.start.toLocaleDateString("es-MX", { weekday: "long" })} a las ${clock(quiet.start)}, con ${quiet.taken.length} de ${SPOTS}. Toca un horario para ver más.`
              : "No hay clases publicadas."}
        </p>
        <div className={s.heatWrap}>
          <table className={s.heat}>
            <thead>
              <tr><th><span className={s.hidden}>Hora</span></th>{days.map((day) => <th key={toISODate(day.date)} scope="col">{day.date.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "")} {day.date.getDate()}</th>)}</tr>
            </thead>
            <tbody>
              {times.map((time) => (
                <tr key={time}>
                  <th scope="row">{clock(new Date(`2000-01-01T${time}`))}</th>
                  {days.map((day) => {
                    const item = day.classes.find((other) => `${String(other.start.getHours()).padStart(2, "0")}:${String(other.start.getMinutes()).padStart(2, "0")}` === time);
                    if (!item) return <td key={toISODate(day.date)} />;
                    const rate = item.taken.length / SPOTS;
                    return (
                      <td key={toISODate(day.date)}>
                        <button
                          type="button"
                          aria-pressed={cell?.key === item.key}
                          data-dark={rate < 0.6}
                          style={{ "--rate": rate } as React.CSSProperties}
                          onClick={() => setCell(item)}
                          onMouseEnter={() => setCell(item)}
                          onFocus={() => setCell(item)}
                        >
                          {item.taken.length}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={s.split}>
        <section>
          <h2>Coaches, próximos 7 días</h2>
          <ul className={s.coaches}>
            {coaches.map(({ coach, count, rate }) => (
              <li key={coach.id}>
                <span className={s.face} style={{ backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : undefined }}>{coach.photo_url ? null : coach.name[0]}</span>
                <strong>{coach.name}</strong>
                <span>{count} {count === 1 ? "clase" : "clases"}</span>
                <span><b>{percent(rate)}</b> lleno</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Últimas ventas</h2>
          <ul className={s.moves}>
            {latest.map((sale) => (
              <li key={sale.id} data-you={sale.you}>
                <div><strong>{sale.client}</strong><span>{sale.items.map((item) => item.label).join(", ")}, {when(sale.at).toLowerCase()}</span></div>
                <b>{money(sale.total)}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
