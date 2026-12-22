"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

import { SPOTS, clock, loadDemoDays, type DemoClass, type DemoDay } from "@/lib/booking-demo";
import { PLANS, money, planOf, type OwnedPlan } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import s from "./admin-demo.module.css";

// Cifras inventadas para la demo. Los precios, el horario y los coaches sí son los del estudio.
const SOLD: Record<string, number> = { taste: 38, week: 14, winter: 41, quick: 46, five: 22, mcv: 61, quarter: 9, half: 3, year: 2 };
const PAST = [214300, 241800, 268500, 301200, 335400];
const TASKS = [
  { id: "p1", group: "Pago rechazado", name: "Iván Castro", detail: "MCV Ilimitado, $1,850", action: "Reintentar" },
  { id: "p2", group: "Pago rechazado", name: "Regina Mora", detail: "MCV Ilimitado, $1,850", action: "Reintentar" },
  { id: "e1", group: "Vence esta semana", name: "Lucía Vega", detail: "Quick Train, le quedan 3 clases", action: "Recordar" },
  { id: "e2", group: "Vence esta semana", name: "Pablo Ortiz", detail: "Trimestre, vence el jueves", action: "Recordar" },
  { id: "e3", group: "Vence esta semana", name: "Daniela Cruz", detail: "Winter Pass, le quedan 5 clases", action: "Recordar" },
  { id: "a1", group: "Lleva 14 días sin venir", name: "Marco Peña", detail: "Venía 4 veces por semana", action: "Escribirle" },
  { id: "a2", group: "Lleva 14 días sin venir", name: "Carla Núñez", detail: "Venía 3 veces por semana", action: "Escribirle" },
];
const MOVES = [
  { name: "Valeria Gil", what: "Quick Train", amount: 1450, when: "Hace 12 min" },
  { name: "Hugo Rivas", what: "Taste Class", amount: 200, when: "Hace 40 min" },
  { name: "Inés Duarte", what: "MCV Ilimitado", amount: 1850, when: "Hace 1 h" },
  { name: "Emilio Cano", what: "Winter Pass", amount: 999, when: "Hace 3 h" },
];

const short = (value: number) => `$${Math.round(value / 1000)}k`;
const percent = (value: number) => `${Math.round(value * 100)}%`;
const full = (items: DemoClass[]) => (items.length ? items.reduce((sum, item) => sum + item.taken.length, 0) / (items.length * SPOTS) : 0);

export function AdminDemo() {
  const [days, setDays] = useState<DemoDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [mine, setMine] = useState<OwnedPlan[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [month, setMonth] = useState(5);
  const [cell, setCell] = useState<DemoClass | null>(null);

  useEffect(() => {
    loadDemoDays()
      .then((next) => {
        try {
          setMine(JSON.parse(localStorage.getItem("caamp-demo-app") ?? "null")?.owned ?? []);
        } catch {}
        setDays(next);
      })
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  const plans = useMemo(
    () =>
      PLANS.map((plan) => {
        const count = (SOLD[plan.id] ?? 0) + mine.filter((item) => item.planId === plan.id).length;
        return { plan, count, total: count * plan.price };
      }).sort((a, b) => b.total - a.total),
    [mine]
  );
  const income = plans.reduce((sum, item) => sum + item.total, 0);

  const months = useMemo(() => {
    const now = new Date();
    return [...PAST, income].map((value, index) => ({
      value,
      date: new Date(now.getFullYear(), now.getMonth() - 5 + index, 1),
    }));
  }, [income]);
  const top = Math.max(...months.map((item) => item.value));
  const growth = income / PAST[4] - 1;
  const name = (date: Date, style: "short" | "long") => date.toLocaleDateString("es-MX", { month: style }).replace(".", "");

  const classes = days?.flatMap((day) => day.classes) ?? [];
  const times = [...new Set(classes.map((item) => `${String(item.start.getHours()).padStart(2, "0")}:${String(item.start.getMinutes()).padStart(2, "0")}`))].sort();
  const coaches = [...new Map(classes.flatMap((item) => item.coaches).map((coach) => [coach.id, coach])).values()]
    .map((coach) => {
      const own = classes.filter((item) => item.coaches.some((other) => other.id === coach.id));
      return { coach, count: own.length, rate: full(own) };
    })
    .sort((a, b) => b.count - a.count || b.rate - a.rate);
  const quiet = [...classes].sort((a, b) => a.taken.length - b.taken.length)[0];
  const open = TASKS.filter((task) => !sent.includes(task.id)).length;
  const rejected = TASKS.filter((task) => task.id.startsWith("p") && !sent.includes(task.id)).length;
  const shown = months[month];

  return (
    <main className={s.page}>
      <header className={s.bar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/caamp-logo.png" alt="CAAMP" />
        <span className={s.badge}>Demo: ventas y clientes inventados</span>
        <nav aria-label="Vistas de la demo">
          <Link href="/reservas">Cliente</Link>
          <Link href="/reservas?vista=coach">Coach</Link>
          <Link href="/dashboard">Salir</Link>
        </nav>
      </header>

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
        <div><dt>Clientes activos</dt><dd>{214 + (mine.length ? 1 : 0)}</dd><dd>17 nuevos este mes</dd></div>
        <div><dt>Ocupación, próximos 7 días</dt><dd>{days ? percent(full(classes)) : "..."}</dd><dd>{classes.length} clases en el horario</dd></div>
        <div><dt>Por cobrar</dt><dd>{money(rejected * 1850)}</dd><dd>{rejected === 0 ? "Todo al corriente" : rejected === 1 ? "1 pago rechazado" : `${rejected} pagos rechazados`}</dd></div>
      </dl>

      <div className={s.split}>
        <section>
          <h2>Por atender <span>{open}</span></h2>
          <ul className={s.tasks}>
            {TASKS.map((task) => {
              const done = sent.includes(task.id);
              return (
                <li key={task.id} data-done={done}>
                  <div>
                    <small data-alert={task.group === "Pago rechazado"}>{task.group}</small>
                    <strong>{task.name}</strong>
                    <span>{task.detail}</span>
                  </div>
                  <button type="button" disabled={done} onClick={() => setSent([...sent, task.id])}>
                    {done ? <><Check size={17} strokeWidth={3} /> Listo</> : task.action}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h2>Qué se vende en {name(months[5].date, "long")}</h2>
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
              : failed ? "No se pudo cargar el horario. Recarga la página." : "Cargando horario..."}
        </p>
        <div className={s.heatWrap}>
          <table className={s.heat}>
            <thead>
              <tr><th><span className={s.hidden}>Hora</span></th>{days?.map((day) => <th key={toISODate(day.date)} scope="col">{day.date.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "")} {day.date.getDate()}</th>)}</tr>
            </thead>
            <tbody>
              {times.map((time) => (
                <tr key={time}>
                  <th scope="row">{clock(new Date(`2000-01-01T${time}`))}</th>
                  {days!.map((day) => {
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
            {[...mine].reverse().map((item) => (
              <li key={item.uid} data-you="true">
                <div><strong>Tu compra en la demo</strong><span>{planOf(item).name}, recién</span></div>
                <b>{money(planOf(item).price)}</b>
              </li>
            ))}
            {MOVES.map((item) => (
              <li key={item.name}>
                <div><strong>{item.name}</strong><span>{item.what}, {item.when.toLowerCase()}</span></div>
                <b>{money(item.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
