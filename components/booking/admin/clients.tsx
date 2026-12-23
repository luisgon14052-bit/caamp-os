"use client";

import { useState } from "react";
import { Download, HeartPulse, Plus } from "lucide-react";
import { toast } from "sonner";

import { METHODS, daysTo, downloadCSV, forgiveStrike, payFine, planName, statusOf, toggleFreeze, uid, when, type Client } from "@/lib/admin-demo";
import { money, shortDate } from "@/lib/booking-plans";
import { Panel, EventList, SearchBox, Tabs, Tag, editClient, plain, type ViewProps } from "./shared";
import s from "./admin.module.css";

const FILTERS = ["Todos", "Activo", "Por vencer", "Vencido", "Multa", "Debe", "Congelado", "Sin venir"] as const;
const PAGE = 30;
const DAY = 86400000;

export function Clients({ state, update, go, sales, owner }: ViewProps) {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Todos");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const digits = text.replace(/\D/g, "");
  const list = state.clients.filter((client) => {
    const status = statusOf(client);
    if (filter === "Sin venir" ? client.away < 14 || status === "Congelado" : filter !== "Todos" && status !== filter) return false;
    return !text.trim() || plain(client.name).includes(plain(text.trim())) || (digits.length > 2 && client.phone.replace(/\D/g, "").includes(digits));
  });
  const open = state.clients.find((client) => client.id === openId);
  const history = open ? sales.filter((sale) => sale.clientId === open.id).sort((a, b) => b.at.localeCompare(a.at)) : [];
  const edit = (change: Partial<Client>) => update((current) => editClient(current, open!.id, (client) => ({ ...client, ...change })));

  function freeze() {
    if (!open) return;
    update((current) => editClient(current, open.id, toggleFreeze));
    toast.success(open.frozen ? "Plan reactivado" : "Plan congelado");
  }

  return (
    <>
      <div className={s.tools}>
        <SearchBox value={text} onChange={(value) => { setText(value); setLimit(PAGE); }} label="Buscar por nombre o teléfono" />
        <button type="button" className={s.main} onClick={() => setAdding(true)}><Plus size={19} /> Agregar cliente</button>
        {owner && (
          <button type="button" className={s.plain} onClick={() => downloadCSV("clientes-demo", [["Nombre", "Teléfono", "Estado", "Plan", "Clases", "Vence", "Visitas del mes"], ...list.map((client) => [client.name, client.phone, statusOf(client), planName(state, client.planId), client.left ?? "Ilimitado", shortDate(client.expires), client.visits])])}>
            <Download size={18} /> Descargar
          </button>
        )}
      </div>
      <Tabs label="Filtrar clientes" options={FILTERS} value={filter} onChange={(value) => { setFilter(value); setLimit(PAGE); }} />
      <p className={s.hint}>{list.length} {list.length === 1 ? "cliente" : "clientes"}</p>
      <ul className={s.rows}>
        {list.slice(0, limit).map((client) => (
          <li key={client.id}>
            <button type="button" className={s.person} onClick={() => setOpenId(client.id)}>
              <strong>{client.name}{client.care && <HeartPulse size={16} aria-label="Con lesión o condición" />}</strong>
              <span>{planName(state, client.planId)}</span>
              <span>{client.left === null ? "Ilimitado" : `${client.left} ${client.left === 1 ? "clase" : "clases"}`}</span>
              <Tag status={statusOf(client)} />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className={s.empty}>Nadie coincide con esa búsqueda.</p>}
      {list.length > limit && <button type="button" className={s.more} onClick={() => setLimit(limit + PAGE)}>Ver más</button>}

      {open && (
        <Panel title={open.name} onClose={() => setOpenId(null)}>
          <p className={s.sub}><Tag status={statusOf(open)} /> {open.phone}</p>
          {open.care && <p className={s.alert}><HeartPulse size={20} /> {open.care}</p>}
          {open.fine > 0 && (
            <div className={s.fine}>
              <p><b>Multa de {money(open.fine)}.</b> Juntó {open.strikes} strikes por cancelar tarde y no puede reservar hasta pagarla.</p>
              <div className={s.buttons}>
                {METHODS.slice(0, 3).map((method) => <button key={method} type="button" className={s.main} onClick={() => { update((current) => payFine(current, open, method)); toast.success(`Multa cobrada. ${open.name} ya puede reservar.`); }}>{method}</button>)}
              </div>
            </div>
          )}
          <dl className={s.data}>
            <div><dt>Plan</dt><dd>{planName(state, open.planId)}</dd></div>
            <div><dt>Clases</dt><dd>{open.left === null ? "Ilimitadas" : open.left}</dd></div>
            <div><dt>{daysTo(open.expires) > 0 ? "Vence" : "Venció"}</dt><dd>{shortDate(open.expires)}</dd></div>
            <div><dt>Strikes</dt><dd>{open.strikes} de {state.prefs.strikes}</dd></div>
            <div><dt>Visitas del mes</dt><dd>{open.visits}</dd></div>
            <div><dt>Última visita</dt><dd>{open.away === 0 ? "Hoy" : open.away === 1 ? "Ayer" : `Hace ${open.away} días`}</dd></div>
            <div><dt>Emergencia</dt><dd>{open.emergency || "Falta"}</dd></div>
            <div><dt>Responsiva</dt><dd>{open.waiver ? "Firmada" : "Falta firma"}</dd></div>
            <div><dt>Cliente desde</dt><dd>{shortDate(open.joined)}</dd></div>
          </dl>
          <div className={s.buttons}>
            <button type="button" className={s.main} onClick={() => go("Vender", open.id)}>Vender plan</button>
            {open.left !== null && <button type="button" className={s.plain} onClick={() => edit({ left: open.left! + 1 })}>Regalar 1 clase</button>}
            {open.planId && <button type="button" className={s.plain} onClick={() => edit({ expires: new Date(new Date(open.expires).getTime() + 7 * DAY).toISOString() })}>Dar 7 días más</button>}
            {open.planId && <button type="button" className={s.plain} onClick={freeze}>{open.frozen ? "Reactivar" : "Congelar"}</button>}
          </div>
          <label className={s.label}>Notas del equipo
            <textarea className={s.field} rows={3} value={open.note} onChange={(event) => edit({ note: event.target.value })} />
          </label>
          <h3>Strikes y multas</h3>
          <EventList events={open.events} />
          {owner && open.strikes > 0 && (
            <form className={s.inline} onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const reason = String(new FormData(form).get("reason")).trim();
              if (!reason) return;
              update((current) => forgiveStrike(current, open.id, reason));
              form.reset();
              toast.success("Se quitó 1 strike y quedó en la bitácora");
            }}>
              <input className={s.field} name="reason" required aria-label="Motivo para quitar un strike" placeholder="Motivo" autoComplete="off" />
              <button type="submit" className={s.plain}>Quitar 1 strike</button>
            </form>
          )}
          <h3>Compras del mes</h3>
          {history.length ? (
            <ul className={s.rows}>{history.map((sale) => <li key={sale.id} className={s.line}><span>{sale.items.map((item) => item.label).join(", ")}<small>{when(sale.at)}, {sale.method.toLowerCase()}</small></span><b>{money(sale.total)}</b></li>)}</ul>
          ) : <p className={s.hint}>Sin compras este mes.</p>}
        </Panel>
      )}

      {adding && (
        <Panel title="Agregar cliente" onClose={() => setAdding(false)}>
          <form
            className={s.form}
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const name = String(data.get("name")).trim();
              if (!name) return;
              const now = new Date().toISOString();
              const client: Client = { id: uid(), name, phone: String(data.get("phone")), planId: null, left: 0, expires: now, frozen: false, away: 0, visits: 0, debt: 0, strikes: 0, fine: 0, events: [], waiver: false, care: String(data.get("care")).trim(), emergency: String(data.get("emergency")).trim(), note: "", joined: now };
              update((current) => ({ ...current, clients: [client, ...current.clients] }));
              setAdding(false);
              setOpenId(client.id);
              toast.success("Cliente agregado");
            }}
          >
            <p className={s.hint}>Es una demo: usa datos inventados.</p>
            <label className={s.label}>Nombre y apellido<input className={s.field} name="name" required autoComplete="off" /></label>
            <label className={s.label}>Teléfono<input className={s.field} name="phone" inputMode="tel" autoComplete="off" /></label>
            <label className={s.label}>Lesión o condición<input className={s.field} name="care" autoComplete="off" /></label>
            <label className={s.label}>Contacto de emergencia<input className={s.field} name="emergency" autoComplete="off" /></label>
            <button type="submit" className={s.main}>Guardar cliente</button>
          </form>
        </Panel>
      )}
    </>
  );
}
