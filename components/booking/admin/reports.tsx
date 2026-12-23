"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { EXPENSES, METHODS, PAST, downloadCSV, isActive, paidTotal, payRows, payroll, planName, roomOf, uid, when } from "@/lib/admin-demo";
import { SPOTS, clock, fortnight, inFortnight } from "@/lib/booking-demo";
import { money } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { Tabs, monthName, type ViewProps } from "./shared";
import s from "./admin.module.css";

const REPORTS = ["Ventas", "Planes", "Por recuperar", "Ranking", "Clases", "Inventario"] as const;
const PERIODS = ["Hoy", "7 días", "Mes"] as const;

function Table({ name, head, rows, limit = 40 }: { name: string; head: string[]; rows: (string | number)[][]; limit?: number }) {
  return (
    <>
      <div className={s.tools}>
        <p className={s.hint}>{rows.length} {rows.length === 1 ? "resultado" : "resultados"}{rows.length > limit ? `, se muestran ${limit}` : ""}</p>
        <button type="button" className={s.plain} disabled={!rows.length} onClick={() => downloadCSV(name, [head, ...rows])}><Download size={18} /> Descargar</button>
      </div>
      <div className={s.scrollX}>
        <table className={s.table}>
          <thead><tr>{head.map((title) => <th key={title} scope="col">{title}</th>)}</tr></thead>
          <tbody>{rows.slice(0, limit).map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}

export function Reports({ state, sales, all, app }: ViewProps) {
  const [report, setReport] = useState<(typeof REPORTS)[number]>("Ventas");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("Mes");
  const now = new Date();
  const from = period === "Hoy" ? toISODate(now) : period === "7 días" ? toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)) : "";
  const shown = sales.filter((sale) => toISODate(new Date(sale.at)) >= from).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <Tabs label="Reporte" options={REPORTS} value={report} onChange={setReport} />
      {report === "Ventas" && <>
        <Tabs label="Periodo" options={PERIODS} value={period} onChange={setPeriod} />
        <p className={s.big}>{money(paidTotal(shown))}</p>
        <dl className={s.data}>{METHODS.map((method) => <div key={method}><dt>{method}</dt><dd>{money(paidTotal(shown.filter((sale) => sale.method === method)))}</dd></div>)}</dl>
        <Table name="ventas-demo" head={["Fecha", "Cliente", "Qué compró", "Pago", "Total"]} rows={shown.map((sale) => [when(sale.at), sale.client, sale.items.map((item) => (item.qty > 1 ? `${item.qty} ${item.label}` : item.label)).join(", "), sale.method, money(sale.total)])} />
      </>}
      {report === "Planes" && <Table name="planes-demo" head={["Plan", "Vendidos este mes", "Total sin descuento", "Clientes activos"]} rows={state.plans.map((plan) => {
        const items = sales.flatMap((sale) => sale.items).filter((item) => item.kind === "plan" && item.ref === plan.id);
        return { plan, count: items.length, total: items.reduce((sum, item) => sum + item.price, 0) };
      }).sort((a, b) => b.total - a.total).map(({ plan, count, total }) => [plan.name, count, money(total), state.clients.filter((client) => client.planId === plan.id && isActive(client)).length])} />}
      {report === "Por recuperar" && <Table name="por-recuperar-demo" head={["Cliente", "Teléfono", "Sin venir", "Último plan"]} rows={state.clients.filter((client) => client.away >= 14).sort((a, b) => a.away - b.away).map((client) => [client.name, client.phone, `${client.away} días`, planName(state, client.planId)])} />}
      {report === "Ranking" && <Table name="ranking-demo" head={["Lugar", "Cliente", "Visitas del mes", "Plan"]} limit={20} rows={[...state.clients].filter((client) => client.visits).sort((a, b) => b.visits - a.visits).map((client, index) => [index + 1, client.name, client.visits, planName(state, client.planId)])} />}
      {report === "Clases" && <Table name="clases-demo" head={["Clase", "Coach", "Llegaron", "Faltaron", "Cancelaron a tiempo", "Cancelaron tarde", "Clase llena"]} rows={all.filter((item) => inFortnight(item, fortnight())).map((item) => ({ item, ...roomOf(state, app, item) })).filter((row) => row.ended).reverse().map(({ item, room, seats, cancels, full }) => {
        const late = cancels.filter((cancel) => cancel.late).length;
        return [`${item.start.toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }).replace(".", "")} ${clock(item.start)}, ${item.name}`, item.coaches.map((coach) => coach.name).join(" + "), room.here.length, seats.length - room.here.length, cancels.length - late, late, full ? "Sí" : "No"];
      })} />}
      {report === "Inventario" && <>
        <dl className={s.data}>{state.products.map((product) => <div key={product.id}><dt>{product.name}</dt><dd>{product.stock}</dd></div>)}</dl>
        <Table name="inventario-demo" head={["Fecha", "Producto", "Movimiento", "Cantidad"]} rows={[...state.stock].sort((a, b) => b.at.localeCompare(a.at)).map((move) => [when(move.at), move.product, move.kind, move.qty])} />
      </>}
    </>
  );
}

export function Numbers({ state, update, sales, all, app }: ViewProps) {
  const pay = payroll(state, app, all.filter((item) => item.start.getMonth() === new Date().getMonth())).reduce((sum, coach) => sum + coach.total, 0);
  const items = sales.flatMap((sale) => sale.items);
  const plansTotal = paidTotal(sales.filter((sale) => sale.items.some((item) => item.kind === "plan")));
  const own = paidTotal(sales);
  const platforms = state.platforms.Wellhub + state.platforms.Totalpass;
  const expenses = state.expenses.reduce((sum, item) => sum + item.amount, 0);
  const income = own + platforms;
  const profit = income - expenses - pay;
  const bars = [
    { label: "Entró", value: income, tone: "in" },
    { label: "Gastos", value: expenses, tone: "out" },
    { label: "Coaches", value: pay, tone: "out" },
    { label: profit < 0 ? "Pérdida" : "Queda", value: Math.abs(profit), tone: profit < 0 ? "bad" : "in" },
  ];

  return (
    <>
      <p className={s.sub}>Utilidad de {monthName()}, hasta hoy</p>
      <p className={s.big}>{profit < 0 ? "-" : ""}{money(Math.abs(profit))}</p>
      <p className={s.hint}>{income ? `De cada $100 que entran, te quedan $${Math.round((100 * profit) / income)}.` : "Sin ingresos este mes."} Antes de impuestos y comisiones bancarias. Gastos y tarifas de ejemplo.</p>
      <ul className={s.bars}>{bars.map((bar) => <li key={bar.label}><span>{bar.label}</span><i><b data-tone={bar.tone} style={{ width: `${(100 * bar.value) / Math.max(...bars.map((other) => other.value), 1)}%` }} /></i><strong>{money(bar.value)}</strong></li>)}</ul>

      <div className={s.two}>
        <section>
          <h2>Ingresos</h2>
          <ul className={s.rows}>
            <li className={s.line}><span>Paquetes y membresías</span><b>{money(plansTotal)}</b></li>
            <li className={s.line}><span>Productos y multas<small>{items.filter((item) => item.kind === "product").reduce((sum, item) => sum + item.qty, 0)} piezas vendidas en total</small></span><b>{money(own - plansTotal)}</b></li>
          </ul>
          <h3>Plataformas</h3>
          <p className={s.hint}>Se escriben a mano mientras no haya conexión con ellas.</p>
          {(["Wellhub", "Totalpass"] as const).map((name) => (
            <label key={name} className={s.label}>{name}
              <input className={s.field} type="number" min="0" inputMode="decimal" value={state.platforms[name] || ""} placeholder="0" onChange={(event) => update((current) => ({ ...current, platforms: { ...current.platforms, [name]: Math.max(0, Number(event.target.value)) } }))} />
            </label>
          ))}
        </section>
        <section>
          <h2>Gastos</h2>
          <ul className={s.rows}>
            {state.expenses.map((item) => (
              <li key={item.id} className={s.line}>
                <span>{item.category}{item.label && <small>{item.label}</small>}</span>
                <span className={s.actions}><b>{money(item.amount)}</b>
                  <button type="button" className={s.plain} aria-label={`Quitar ${item.category}`} onClick={() => {
                    update((current) => ({ ...current, expenses: current.expenses.filter((other) => other.id !== item.id) }));
                    toast(`${item.category} se quitó`, { action: { label: "Deshacer", onClick: () => update((current) => ({ ...current, expenses: [...current.expenses, item] })) } });
                  }}>Quitar</button>
                </span>
              </li>
            ))}
          </ul>
          <h3>Registrar gasto</h3>
          <form className={s.form} onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            update((current) => ({ ...current, expenses: [...current.expenses, { id: uid(), category: String(data.get("category")), label: String(data.get("label")).trim(), amount: Number(data.get("amount")) }] }));
            form.reset();
            toast.success("Gasto registrado");
          }}>
            <label className={s.label}>Tipo<select className={s.field} name="category">{EXPENSES.map((name) => <option key={name}>{name}</option>)}</select></label>
            <label className={s.label}>Detalle (opcional)<input className={s.field} name="label" autoComplete="off" /></label>
            <label className={s.label}>Monto<input className={s.field} name="amount" type="number" min="1" step="0.01" inputMode="decimal" required /></label>
            <button type="submit" className={s.main}>Guardar gasto</button>
          </form>
        </section>
      </div>
      <p className={s.hint}>El mes pasado se vendieron {money(PAST[4])} en total.</p>
    </>
  );
}

export function Coaches({ state, update, app, all }: ViewProps) {
  const [back, setBack] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const period = fortnight(back);
  const classes = all.filter((item) => inFortnight(item, period));
  const list = payroll(state, app, classes);
  const labels = [fortnight().label, fortnight(1).label];
  return (
    <>
      <Tabs label="Quincena" options={labels} value={labels[back]} onChange={(value) => { setBack(labels.indexOf(value)); setOpenId(null); }} />
      <p className={s.big}>{money(list.reduce((sum, coach) => sum + coach.total, 0))}</p>
      <p className={s.hint}>{back ? "Nómina de la quincena pasada." : "Nómina de esta quincena, hasta hoy."} Usa tu horario publicado; la tarifa y el bono son de ejemplo. En una clase duo se paga a los dos.</p>
      <div className={s.tools}>
        <label className={s.small}>Bono por clase llena $<input className={s.field} type="number" min="0" inputMode="decimal" value={state.bonus || ""} placeholder="0" onChange={(event) => update((current) => ({ ...current, bonus: Math.max(0, Number(event.target.value)) }))} /></label>
        <button type="button" className={s.plain} onClick={() => downloadCSV("nomina-demo", [["Coach", "Clases", "Clases llenas", "Por clase", "Bonos", "Total"], ...list.map((coach) => [coach.name, coach.count, coach.full, coach.rate, coach.full * state.bonus, coach.total])])}><Download size={18} /> Descargar</button>
      </div>
      <ul className={s.rows}>
        {list.map((coach) => (
          <li key={coach.id}>
            <div className={s.coach}>
              <span className={s.face} style={{ backgroundImage: coach.photo ? `url("${coach.photo}")` : undefined }}>{coach.photo ? null : coach.name[0]}</span>
              <div><strong>{coach.name}</strong><span>{coach.count} {coach.count === 1 ? "clase" : "clases"}, {coach.full} {coach.full === 1 ? "llena" : "llenas"}</span></div>
              <label>Por clase<input className={s.field} type="number" min="0" inputMode="decimal" value={coach.rate || ""} placeholder="0" onChange={(event) => update((current) => ({ ...current, rates: { ...current.rates, [coach.id]: Math.max(0, Number(event.target.value)) } }))} /></label>
              <button type="button" className={s.plain} aria-expanded={openId === coach.id} aria-label={`Clases de ${coach.name}`} onClick={() => setOpenId(openId === coach.id ? null : coach.id)}>{money(coach.total)}</button>
            </div>
            {openId === coach.id && (
              <Table name={`clases-${coach.name.toLowerCase()}-demo`} head={["Clase", "Lugares", "Canceló tarde", "Bono", "Pago"]} rows={payRows(state, app, classes, coach.id).filter((row) => row.ended).map((row) => [`${row.item.start.toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }).replace(".", "")} ${clock(row.item.start)}`, `${row.seats} de ${SPOTS}`, row.late, row.full ? money(state.bonus) : "-", money(row.pay)])} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
