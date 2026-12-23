import type { AppCancel, Prefs } from "@/lib/admin-demo";
import { money, shortDate } from "@/lib/booking-plans";
import { dot } from "@/lib/dates";
import s from "./booking-demo.module.css";

type Props = { cancels: AppCancel[]; fines: { at: string; amount: number }[]; prefs: Prefs };

/** Numera los strikes en orden; al pagar una multa el conteo vuelve a cero. */
function eventsOf({ cancels, fines, prefs }: Props) {
  let count = 0;
  return [
    ...cancels.filter((cancel) => cancel.late).map((cancel) => ({ at: cancel.at, reason: cancel.reason ?? "Cancelaste tarde", amount: 0 })),
    ...fines.map((fine) => ({ at: fine.at, reason: "", amount: fine.amount })),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .flatMap((event) => {
      if (event.amount) {
        count = 0;
        return [{ label: `Pagaste ${money(event.amount)}`, kind: "paid", text: "Vuelves a cero strikes y ya puedes reservar", at: event.at }];
      }
      count++;
      const strike = { label: `Strike ${count}`, kind: "strike", text: event.reason, at: event.at };
      return count === prefs.strikes ? [strike, { label: `Multa de ${money(prefs.fine)}`, kind: "fine", text: `Por juntar ${prefs.strikes} strikes`, at: event.at }] : [strike];
    })
    .reverse();
}

/** Cada strike y multa del cliente, con la razón. */
export function StrikeHistory(props: Props) {
  const { prefs } = props;
  const events = eventsOf(props);
  if (!events.length) return <p className={s.soft}>Vas limpio. Un strike se pone al cancelar con menos de {prefs.cancelHours} horas; con {prefs.strikes} hay una multa de {money(prefs.fine)}.</p>;
  return (
    <ul className={s.history}>
      {events.map((event, index) => (
        <li key={index} data-kind={event.kind}><strong>{event.label}</strong><p>{dot(event.text)}</p><small>{shortDate(event.at)}</small></li>
      ))}
    </ul>
  );
}
