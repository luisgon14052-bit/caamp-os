"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import { METHODS, givePlan, settleRooms, uid, when, type Method, type Sale, type SaleItem } from "@/lib/admin-demo";
import { duration, money, plural } from "@/lib/booking-plans";
import { toISODate } from "@/lib/dates";
import { ClientPicker, Tabs, editClient, type ViewProps } from "./shared";
import s from "./admin.module.css";

export function Sell({ state, update, buyer }: ViewProps) {
  const [clientId, setClientId] = useState(buyer);
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [code, setCode] = useState("");
  const [method, setMethod] = useState<Method>("Terminal");
  const client = state.clients.find((item) => item.id === clientId);
  const coupon = state.coupons.find((item) => item.active && item.code === code.trim().toUpperCase());
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const total = subtotal - discount;
  const hasPlan = cart.some((item) => item.kind === "plan");

  function put(item: SaleItem, max: number) {
    const current = cart.find((other) => other.ref === item.ref);
    if ((current?.qty ?? 0) >= max) return toast.error(item.kind === "plan" ? "Solo un plan por venta" : `No hay más ${item.label} en inventario`);
    if (item.kind === "plan") return setCart([...cart.filter((other) => other.kind !== "plan"), item]);
    setCart(current ? cart.map((other) => (other === current ? { ...other, qty: other.qty + 1 } : other)) : [...cart, item]);
  }
  const less = (item: SaleItem) => setCart(item.qty > 1 ? cart.map((other) => (other === item ? { ...other, qty: other.qty - 1 } : other)) : cart.filter((other) => other !== item));

  function finish() {
    if (!cart.length) return toast.error("Agrega algo a la venta");
    if (hasPlan && !client) return toast.error("Elige a quién le vendes el plan");
    const at = new Date().toISOString();
    const sale: Sale = { id: uid(), at, clientId: client?.id ?? null, client: client?.name ?? "Público en general", items: cart, discount, total, method, paid: true };
    update((current) => {
      let next = {
        ...current,
        sales: [...current.sales, sale],
        products: current.products.map((product) => ({ ...product, stock: product.stock - (cart.find((item) => item.ref === product.id)?.qty ?? 0) })),
        stock: [...current.stock, ...cart.filter((item) => item.kind === "product").map((item) => ({ id: uid(), at, product: item.label, qty: -item.qty, kind: "Venta" as const }))],
      };
      const plan = current.plans.find((other) => cart.some((item) => item.kind === "plan" && item.ref === other.id));
      if (plan && client) next = settleRooms(editClient(next, client.id, (item) => ({ ...givePlan(item, plan), debt: 0 })), client.id);
      return next;
    });
    toast.success(`Venta guardada: ${money(total)}`);
    setCart([]);
    setCode("");
    setClientId(null);
  }

  return (
    <div className={s.sell}>
      <div>
        {(["pack", "membership"] as const).map((kind) => (
          <section key={kind}>
            <h2>{kind === "pack" ? "Paquetes" : "Membresías"}</h2>
            <div className={s.goods}>
              {state.plans.filter((plan) => plan.active && plan.kind === kind).map((plan) => (
                <button key={plan.id} type="button" aria-pressed={cart.some((item) => item.ref === plan.id)} onClick={() => put({ kind: "plan", ref: plan.id, label: plan.name, qty: 1, price: plan.price }, 1)}>
                  <strong>{plan.name}</strong><span>{plan.classes === null ? "Ilimitado" : plural(plan.classes)}, {duration(plan)}</span><b>{money(plan.price)}</b>
                </button>
              ))}
            </div>
          </section>
        ))}
        <section>
          <h2>Productos</h2>
          <div className={s.goods}>
            {state.products.map((product) => (
              <button key={product.id} type="button" disabled={product.stock < 1} aria-pressed={cart.some((item) => item.ref === product.id)} onClick={() => put({ kind: "product", ref: product.id, label: product.name, qty: 1, price: product.price }, product.stock)}>
                <strong>{product.name}</strong><span data-low={product.stock < 6}>{product.stock < 1 ? "Agotado" : `Quedan ${product.stock}`}</span><b>{money(product.price)}</b>
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className={s.cart} aria-label="Venta">
        <h2>Venta</h2>
        {client ? (
          <p className={s.line}><strong>{client.name}</strong><button type="button" className={s.plain} onClick={() => setClientId(null)}>Cambiar</button></p>
        ) : <ClientPicker clients={state.clients} onPick={(item) => setClientId(item.id)} label={hasPlan ? "Elige cliente" : "Elige cliente (opcional)"} />}
        <ul className={s.rows}>
          {cart.map((item) => (
            <li key={item.ref} className={s.line}>
              <span>{item.label}<small>{money(item.price * item.qty)}</small></span>
              <span className={s.qty}>
                <button type="button" aria-label={`Quitar ${item.label}`} onClick={() => less(item)}><Minus size={17} /></button>
                {item.qty}
                {item.kind === "product" && <button type="button" aria-label={`Agregar ${item.label}`} onClick={() => put(item, state.products.find((product) => product.id === item.ref)!.stock)}><Plus size={17} /></button>}
              </span>
            </li>
          ))}
        </ul>
        {!cart.length && <p className={s.hint}>Toca un plan o producto para agregarlo.</p>}
        <label className={s.label}>Cupón<input className={s.field} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" autoCapitalize="characters" /></label>
        {code.trim() && <p className={s.hint} role="status">{coupon ? `${coupon.percent}% de descuento` : "Ese cupón no existe o está apagado"}</p>}
        <Tabs label="Forma de pago" options={METHODS.slice(0, 3)} value={method} onChange={setMethod} />
        {discount > 0 && <p className={s.line}><span>Descuento</span><b>-{money(discount)}</b></p>}
        <p className={s.total}><span>Total</span><b>{money(total)}</b></p>
        <button type="button" className={s.main} onClick={finish}>Finalizar venta</button>
        <p className={s.hint}>No se cobra nada de verdad.</p>
      </aside>
    </div>
  );
}

export function Cash({ state, update }: ViewProps) {
  const today = toISODate(new Date());
  const lastCut = [...state.cuts].reverse().find((cut) => toISODate(new Date(cut.at)) === today);
  const since = (at: string) => toISODate(new Date(at)) === today && (!lastCut || at > lastCut.at);
  const sales = state.sales.filter((sale) => since(sale.at) && sale.paid);
  const cashSales = sales.filter((sale) => sale.method === "Efectivo").reduce((sum, sale) => sum + sale.total, 0);
  const moves = state.cash.filter((move) => since(move.at));
  const expected = state.fund + cashSales + moves.reduce((sum, move) => sum + move.amount, 0);
  const [counted, setCounted] = useState("");
  const difference = counted === "" ? null : Number(counted) - expected;

  return (
    <div className={s.two}>
      <section>
        <p className={s.sub}>{lastCut ? `Desde el último corte, ${when(lastCut.at).toLowerCase()}` : "Hoy, sin corte todavía"}</p>
        <p className={s.big}>{money(expected)}</p>
        <p className={s.hint}>Efectivo que debe haber en caja</p>
        <dl className={s.data}>
          <div><dt>Fondo inicial</dt><dd>{money(state.fund)}</dd></div>
          <div><dt>Ventas en efectivo</dt><dd>{money(cashSales)}</dd></div>
          <div><dt>Entradas</dt><dd>{money(moves.filter((move) => move.amount > 0).reduce((sum, move) => sum + move.amount, 0))}</dd></div>
          <div><dt>Salidas</dt><dd>{money(moves.filter((move) => move.amount < 0).reduce((sum, move) => sum - move.amount, 0))}</dd></div>
          {METHODS.filter((method) => method !== "Efectivo").map((method) => <div key={method}><dt>{method}</dt><dd>{money(sales.filter((sale) => sale.method === method).reduce((sum, sale) => sum + sale.total, 0))}</dd></div>)}
        </dl>

        <h3>Hacer corte</h3>
        <form
          className={s.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (difference === null) return;
            update((current) => ({ ...current, cuts: [...current.cuts, { id: uid(), at: new Date().toISOString(), expected, counted: Number(counted) }], fund: Number(counted) }));
            setCounted("");
            toast.success(difference === 0 ? "Corte guardado. La caja cuadró." : `Corte guardado con ${money(Math.abs(difference))} de ${difference < 0 ? "menos" : "más"}`);
          }}
        >
          <label className={s.label}>¿Cuánto contaste?<input className={s.field} type="number" min="0" step="0.5" inputMode="decimal" required value={counted} onChange={(event) => setCounted(event.target.value)} /></label>
          {difference !== null && <p className={s.check} data-ok={difference === 0} role="status">{difference === 0 ? "Cuadra perfecto" : difference < 0 ? `Faltan ${money(-difference)}` : `Sobran ${money(difference)}`}</p>}
          <button type="submit" className={s.main}>Guardar corte</button>
        </form>
      </section>

      <section>
        <h2>Registrar movimiento</h2>
        <form
          className={s.form}
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const out = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "out";
            const amount = Number(data.get("amount"));
            if (out && amount > expected) return void toast.error("No hay tanto efectivo en caja");
            update((current) => ({ ...current, cash: [...current.cash, { id: uid(), at: new Date().toISOString(), label: String(data.get("label")).trim(), amount: out ? -amount : amount }] }));
            form.reset();
            toast.success(out ? "Salida registrada" : "Entrada registrada");
          }}
        >
          <label className={s.label}>Concepto<input className={s.field} name="label" required autoComplete="off" /></label>
          <label className={s.label}>Monto<input className={s.field} name="amount" type="number" min="1" step="0.5" inputMode="decimal" required /></label>
          <div className={s.buttons}>
            <button type="submit" value="in" className={s.main}>Entrada</button>
            <button type="submit" value="out" className={s.plain}>Salida</button>
          </div>
        </form>
        <h3>Movimientos</h3>
        {moves.length ? <ul className={s.rows}>{[...moves].reverse().map((move) => <li key={move.id} className={s.line}><span>{move.label}<small>{when(move.at)}</small></span><b>{move.amount < 0 ? "-" : "+"}{money(Math.abs(move.amount))}</b></li>)}</ul> : <p className={s.hint}>Nada registrado hoy.</p>}
        {state.cuts.length > 0 && <>
          <h3>Cortes</h3>
          <ul className={s.rows}>{[...state.cuts].reverse().slice(0, 6).map((cut) => <li key={cut.id} className={s.line}><span>{when(cut.at)}<small>Debía haber {money(cut.expected)}</small></span><b>{money(cut.counted)}</b></li>)}</ul>
        </>}
      </section>
    </div>
  );
}
