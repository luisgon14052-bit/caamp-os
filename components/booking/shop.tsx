"use client";

import { useEffect, useState } from "react";
import { CreditCard, Landmark, RefreshCw, X } from "lucide-react";

import {
  PLANS,
  duration,
  money,
  planOf,
  plural,
  shortDate,
  type OwnedPlan,
  type Plan,
} from "@/lib/booking-plans";
import s from "./booking-demo.module.css";

type ShopProps = {
  owned: OwnedPlan[];
  pending: string | null;
  onDropPending: () => void;
  onChoose: (plan: Plan) => void;
  onStopRenewal: (uid: string) => void;
  onReset: () => void;
};

export function Shop({ owned, pending, onDropPending, onChoose, onStopRenewal, onReset }: ShopProps) {
  return (
    <div className={s.scroll}>
      {pending ? (
        <div className={s.pending}>
          <span>Elige un paquete para apartar {pending}.</span>
          <button type="button" onClick={onDropPending} aria-label="Olvidar este lugar"><X size={18} /></button>
        </div>
      ) : null}

      {owned.map((item) => {
        const plan = planOf(item);
        return (
          <section key={item.uid} className={s.owned}>
            <div>
              <h3>{plan.name}</h3>
              <p>{item.renews ? "Se renueva el" : "Vence el"} {shortDate(item.expires)}</p>
              {item.renews ? (
                <button type="button" onClick={() => onStopRenewal(item.uid)}>Cancelar renovación</button>
              ) : null}
            </div>
            <strong key={item.left}>{item.left ?? "∞"}<span>{item.left === null ? "Ilimitado" : item.left === 1 ? "clase" : "clases"}</span></strong>
          </section>
        );
      })}

      <h2 className={s.heading}>Paquetes</h2>
      <div className={s.packs}>
        {PLANS.filter((plan) => plan.kind === "pack").map((plan, index) => (
          <button key={plan.id} type="button" className={s.pack} style={{ animationDelay: `${index * 50}ms` }} onClick={() => onChoose(plan)}>
            <span>{plan.name}</span>
            <strong>{plan.classes}</strong>
            <span className={s.soft}>{plan.classes === 1 ? "clase" : "clases"}, {duration(plan)}</span>
            <b>{money(plan.price)}</b>
          </button>
        ))}
      </div>

      <h2 className={s.heading}>Membresías</h2>
      {PLANS.filter((plan) => plan.kind === "membership").map((plan, index) => (
        <button key={plan.id} type="button" className={s.member} style={{ animationDelay: `${index * 50 + 150}ms` }} onClick={() => onChoose(plan)}>
          <span>
            <span>{plan.name}</span>
            <strong>{duration(plan)}</strong>
            <span className={s.soft}>{plan.perDay ? `${plan.perDay} reservas por día` : "Sin límite de reservas"}</span>
          </span>
          <b>{money(plan.price)}</b>
        </button>
      ))}
      <button type="button" className={s.reset} onClick={onReset}>Reiniciar demo</button>
    </div>
  );
}

type CheckoutProps = { plan: Plan; onClose: () => void; onPaid: (renews: boolean) => void };

export function Checkout({ plan, onClose, onPaid }: CheckoutProps) {
  const [closing, setClosing] = useState(false);
  const [renews, setRenews] = useState(false);
  const [method, setMethod] = useState<"card" | "transfer">("card");
  const [busy, setBusy] = useState(false);

  function close() {
    if (busy) return;
    setClosing(true);
    setTimeout(onClose, 340);
  }

  return (
    <div className={s.sheetWrap} data-closing={closing}>
      <button type="button" className={s.scrim} onClick={close} aria-label="Cerrar" tabIndex={-1} />
      <div className={s.sheet} role="dialog" aria-label={`Comprar ${plan.name}`}>
        <div className={s.sheetTop}>
          <div>
            <h2>{plan.name}</h2>
            <p className={s.soft}>
              {plan.classes === null
                ? plan.perDay ? `Clases ilimitadas, hasta ${plan.perDay} reservas por día` : "Clases ilimitadas, sin límite de reservas"
                : plural(plan.classes)}
            </p>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar"><X size={22} /></button>
        </div>

        <dl className={s.lines}>
          <div><dt>Vigencia</dt><dd>{renews ? "1 mes" : duration(plan)}</dd></div>
          <div><dt>Total</dt><dd className={s.total}>{money(plan.price)}{renews ? <small> al mes</small> : null}</dd></div>
        </dl>

        {plan.canRenew ? (
          <button type="button" role="switch" aria-checked={renews} className={s.switch} onClick={() => setRenews(!renews)}>
            <RefreshCw size={20} />
            <span>Domiciliar<small>Se cobra solo cada mes. Cancela cuando quieras.</small></span>
            <i />
          </button>
        ) : null}

        <div className={s.methods} role="radiogroup" aria-label="Forma de pago">
          <button type="button" role="radio" aria-checked={method === "card"} onClick={() => setMethod("card")}>
            <CreditCard size={20} /> Tarjeta de prueba
          </button>
          <button type="button" role="radio" aria-checked={method === "transfer"} disabled={renews} onClick={() => setMethod("transfer")}>
            <Landmark size={20} /> Transferencia
          </button>
        </div>

        <div className={s.pay}>
          <button
            type="button"
            data-ready="true"
            data-busy={busy}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(() => onPaid(renews), 1100);
            }}
          >
            {busy ? <i className={s.spinner} aria-label="Procesando" /> : <span>Pagar {money(plan.price)}</span>}
          </button>
        </div>
        <p className={s.fine}>Simulación: no se cobra nada.</p>
      </div>
    </div>
  );
}

/** Cuenta desde cero hasta las clases compradas. */
export function CountUp({ to, delay = 750 }: { to: number; delay?: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 900));
      setValue(Math.round(to * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, delay]);
  return <>{value}</>;
}
