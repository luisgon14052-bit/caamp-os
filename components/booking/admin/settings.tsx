"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { SECTIONS, isActive, statusOf, uid, when, type Client, type RoleName, type Section } from "@/lib/admin-demo";
import { duration, money, plural, type Plan } from "@/lib/booking-plans";
import { Panel, Switch, Tabs, editClient, type ViewProps } from "./shared";
import s from "./admin.module.css";

const PAGES = ["Planes", "Productos", "Cupones", "Reglas", "Responsivas", "Equipo", "Avisos"] as const;
const AUDIENCE: Record<string, (client: Client) => boolean> = {
  "Clientes activos": isActive,
  "Por vencer": (client) => statusOf(client) === "Por vencer",
  "Sin venir 14 días": (client) => client.away >= 14,
  "Todos": () => true,
};

export function Settings(props: ViewProps) {
  const [page, setPage] = useState<(typeof PAGES)[number]>("Planes");
  const View = { Planes: Plans, Productos: Products, Cupones: Coupons, Reglas: Rules, Responsivas: Waivers, Equipo: Team, Avisos: Notices }[page];
  return (
    <>
      <Tabs label="Ajustes" options={PAGES} value={page} onChange={setPage} />
      <div key={page} className={s.narrow}><View {...props} /></div>
    </>
  );
}

function Plans({ state, update }: ViewProps) {
  const [editing, setEditing] = useState<Partial<Plan> | null>(null);
  return (
    <>
      <div className={s.tools}>
        <p className={s.hint}>Los que apagas dejan de venderse. Quien ya lo compró lo conserva.</p>
        <button type="button" className={s.main} onClick={() => setEditing({ kind: "pack" })}><Plus size={19} /> Nuevo plan</button>
      </div>
      <ul className={s.rows}>
        {state.plans.map((plan) => (
          <li key={plan.id} className={s.line}>
            <span>{plan.name}<small>{plan.classes === null ? "Ilimitado" : plural(plan.classes)}, {duration(plan)}</small></span>
            <span className={s.actions}>
              <b>{money(plan.price)}</b>
              <button type="button" className={s.plain} aria-label={`Editar ${plan.name}`} onClick={() => setEditing(plan)}>Editar</button>
              <Switch checked={plan.active} onChange={(active) => update((current) => ({ ...current, plans: current.plans.map((other) => (other.id === plan.id ? { ...other, active } : other)) }))}><span className={s.hidden}>Vender {plan.name}</span></Switch>
            </span>
          </li>
        ))}
      </ul>
      {editing && (
        <Panel title={editing.id ? `Editar ${editing.name}` : "Nuevo plan"} onClose={() => setEditing(null)}>
          <form className={s.form} onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const classes = Number(data.get("classes"));
            const days = Number(data.get("days"));
            const plan: Plan = {
              ...(editing as Plan),
              id: editing.id ?? uid(),
              name: String(data.get("name")).trim(),
              kind: classes ? "pack" : "membership",
              classes: classes || null,
              price: Number(data.get("price")),
              // Los planes por meses conservan su duración si no se escriben días.
              ...(days ? { days, months: undefined } : {}),
            };
            if (!plan.days && !plan.months) return void toast.error("Escribe cuántos días dura");
            update((current) => ({ ...current, plans: editing.id ? current.plans.map((other) => (other.id === plan.id ? { ...plan, active: other.active } : other)) : [...current.plans, { ...plan, active: true }] }));
            setEditing(null);
            toast.success("Plan guardado");
          }}>
            <label className={s.label}>Nombre<input className={s.field} name="name" required defaultValue={editing.name} autoComplete="off" /></label>
            <label className={s.label}>Precio<input className={s.field} name="price" type="number" min="1" inputMode="decimal" required defaultValue={editing.price} /></label>
            <label className={s.label}>Clases (vacío es ilimitado)<input className={s.field} name="classes" type="number" min="1" inputMode="numeric" defaultValue={editing.classes ?? ""} /></label>
            <label className={s.label}>Días que dura{editing.months ? ` (ahora ${duration(editing as Plan)})` : ""}<input className={s.field} name="days" type="number" min="1" inputMode="numeric" defaultValue={editing.days ?? ""} /></label>
            <button type="submit" className={s.main}>Guardar plan</button>
          </form>
        </Panel>
      )}
    </>
  );
}

function Products({ state, update }: ViewProps) {
  return (
    <>
      <p className={s.hint}>Precios y existencias de ejemplo. Cada venta descuenta del inventario.</p>
      <ul className={s.rows}>
        {state.products.map((product) => (
          <li key={product.id} className={s.line}>
            <span>{product.name}<small data-low={product.stock < 6}>{product.stock < 6 ? `Quedan ${product.stock}, hay que surtir` : `Quedan ${product.stock}`}</small></span>
            <span className={s.actions}>
              <label className={s.small}><span className={s.hidden}>Precio de {product.name}</span>$<input className={s.field} type="number" min="0" inputMode="decimal" value={product.price || ""} onChange={(event) => update((current) => ({ ...current, products: current.products.map((other) => (other.id === product.id ? { ...other, price: Math.max(0, Number(event.target.value)) } : other)) }))} /></label>
              <button type="button" className={s.plain} aria-label={`Surtir 12 de ${product.name}`} onClick={() => update((current) => ({
                ...current,
                products: current.products.map((other) => (other.id === product.id ? { ...other, stock: other.stock + 12 } : other)),
                stock: [...current.stock, { id: uid(), at: new Date().toISOString(), product: product.name, qty: 12, kind: "Entrada" }],
              }))}>+12</button>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Coupons({ state, update }: ViewProps) {
  return (
    <>
      <ul className={s.rows}>
        {state.coupons.map((coupon) => (
          <li key={coupon.id} className={s.line}>
            <span>{coupon.code}<small>{coupon.percent}% de descuento</small></span>
            <Switch checked={coupon.active} onChange={(active) => update((current) => ({ ...current, coupons: current.coupons.map((other) => (other.id === coupon.id ? { ...other, active } : other)) }))}><span className={s.hidden}>Activar {coupon.code}</span></Switch>
          </li>
        ))}
      </ul>
      <h3>Nuevo cupón</h3>
      <form className={s.form} onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const code = String(data.get("code")).trim().toUpperCase();
        if (state.coupons.some((coupon) => coupon.code === code)) return void toast.error("Ese código ya existe");
        update((current) => ({ ...current, coupons: [...current.coupons, { id: uid(), code, percent: Number(data.get("percent")), active: true }] }));
        form.reset();
        toast.success("Cupón creado");
      }}>
        <label className={s.label}>Código<input className={s.field} name="code" required autoComplete="off" autoCapitalize="characters" /></label>
        <label className={s.label}>Porcentaje<input className={s.field} name="percent" type="number" min="1" max="100" inputMode="numeric" required /></label>
        <button type="submit" className={s.main}>Crear cupón</button>
      </form>
    </>
  );
}

function Rules({ state, update }: ViewProps) {
  const { prefs } = state;
  const set = (change: Partial<typeof prefs>) => update((current) => ({ ...current, prefs: { ...current.prefs, ...change } }));
  const fields = [
    { key: "cancelHours", label: "Horas antes para cancelar sin penalización", max: 48 },
    { key: "strikes", label: "Strikes para la multa", max: 10 },
    { key: "fine", label: "Multa en pesos", max: 5000 },
    { key: "grace", label: "Minutos de tolerancia para que el coach empiece (ejemplo)", max: 15 },
  ] as const;
  return (
    <>
      <p className={s.hint}>Quien cancela con menos de {prefs.cancelHours} horas pierde la clase y lleva un strike. Con {prefs.strikes} strikes paga {money(prefs.fine)} y no puede reservar hasta pagarlos.</p>
      <div className={s.form}>
        {fields.map(({ key, label, max }) => (
          <label key={key} className={s.label}>{label}<input className={s.field} type="number" min={key === "grace" ? 0 : 1} max={max} inputMode="numeric" value={prefs[key] || (key === "grace" ? 0 : "")} onChange={(event) => set({ [key]: Math.min(max, Number(event.target.value)) })} onBlur={() => prefs[key] || key === "grace" || set({ [key]: 1 })} /></label>
        ))}
        <label className={s.label}>Bono por clase llena, por coach (ejemplo)<input className={s.field} type="number" min="0" inputMode="numeric" value={state.bonus || ""} placeholder="0" onChange={(event) => update((current) => ({ ...current, bonus: Math.max(0, Number(event.target.value)) }))} /></label>
      </div>
      <Switch checked={prefs.autoWait} onChange={(autoWait) => set({ autoWait })}>Lista de espera automática<small>Al liberarse un lugar entra la primera persona con plan vigente.</small></Switch>
    </>
  );
}

function Waivers({ state, update }: ViewProps) {
  const missing = state.clients.filter((client) => !client.waiver);
  const [limit, setLimit] = useState(12);
  return (
    <>
      <p className={s.big}>{state.clients.length - missing.length} de {state.clients.length}</p>
      <p className={s.hint}>clientes con responsiva firmada. En la app se firma al registrarse; aquí ves a quién le falta.</p>
      <ul className={s.rows}>
        {missing.slice(0, limit).map((client) => (
          <li key={client.id} className={s.line}>
            <span>{client.name}<small>{client.phone || "Sin teléfono"}</small></span>
            <button type="button" className={s.plain} aria-label={`Marcar firmada, ${client.name}`} onClick={() => update((current) => editClient(current, client.id, (item) => ({ ...item, waiver: true })))}>Ya firmó</button>
          </li>
        ))}
      </ul>
      {missing.length > limit && <button type="button" className={s.more} onClick={() => setLimit(limit + 20)}>Ver más</button>}
    </>
  );
}

function Team({ state, update }: ViewProps) {
  const toggle = (role: "Recepción" | "Coach", section: Section, on: boolean) =>
    update((current) => ({ ...current, access: { ...current.access, [role]: SECTIONS.filter((item) => (item === section ? on : current.access[role].includes(item))) } }));
  return (
    <>
      <h2>Qué puede ver cada quien</h2>
      <p className={s.hint}>Pruébalo con &quot;Ver como&quot;, arriba. El dueño siempre ve todo. Los coaches nunca hacen check-in.</p>
      <table className={s.access}>
        <thead><tr><th scope="col">Sección</th><th scope="col">Front desk</th><th scope="col">Coach</th></tr></thead>
        <tbody>
          {SECTIONS.filter((section) => section !== "Ajustes").map((section) => (
            <tr key={section}>
              <th scope="row">{section}</th>
              {(["Recepción", "Coach"] as const).map((role) => (
                <td key={role}><input type="checkbox" aria-label={`${role === "Coach" ? role : "Front desk"} ve ${section}`} checked={state.access[role].includes(section)} onChange={(event) => toggle(role, section, event.target.checked)} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Personas</h2>
      <ul className={s.rows}>
        {state.staff.map((member) => (
          <li key={member.id} className={s.line}>
            <span>{member.name}</span>
            {member.role === "Dueño" ? <b>Dueño</b> : (
              <select className={s.field} aria-label={`Puesto de ${member.name}`} value={member.role} onChange={(event) => update((current) => ({ ...current, staff: current.staff.map((other) => (other.id === member.id ? { ...other, role: event.target.value as RoleName } : other)) }))}>
                <option value="Recepción">Front desk</option><option>Coach</option>
              </select>
            )}
          </li>
        ))}
      </ul>
      <form className={s.inline} onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const name = String(new FormData(form).get("name")).trim();
        if (!name) return;
        update((current) => ({ ...current, staff: [...current.staff, { id: uid(), name, role: "Recepción" }] }));
        form.reset();
      }}>
        <input className={s.field} name="name" aria-label="Nombre de la persona" placeholder="Agregar persona" required autoComplete="off" />
        <button type="submit" className={s.main}>Agregar</button>
      </form>
    </>
  );
}

function Notices({ state, update }: ViewProps) {
  const [to, setTo] = useState("Clientes activos");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const count = state.clients.filter(AUDIENCE[to]).length;
  return (
    <>
      <form className={s.form} onSubmit={(event) => {
        event.preventDefault();
        update((current) => ({ ...current, notices: [{ id: uid(), at: new Date().toISOString(), title: title.trim(), body: body.trim(), to, count }, ...current.notices] }));
        setTitle("");
        setBody("");
        toast.success("Aviso guardado en la demo. No se mandó a nadie.");
      }}>
        <label className={s.label}>Para<select className={s.field} value={to} onChange={(event) => setTo(event.target.value)}>{Object.keys(AUDIENCE).map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className={s.label}>Título<input className={s.field} required maxLength={40} value={title} onChange={(event) => setTitle(event.target.value)} autoComplete="off" /></label>
        <label className={s.label}>Mensaje<textarea className={s.field} required rows={3} maxLength={140} value={body} onChange={(event) => setBody(event.target.value)} /></label>
        <div className={s.push} aria-label="Así se ve en el celular">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/caamp-logo.png" alt="" />
          <p><strong>{title || "Título del aviso"}</strong>{body || "Aquí se ve tu mensaje."}</p>
        </div>
        <button type="submit" className={s.main}>Probar aviso a {count} {count === 1 ? "cliente" : "clientes"}</button>
        <p className={s.hint}>En la demo no se manda a nadie.</p>
      </form>
      {state.notices.length > 0 && <>
        <h3>Avisos anteriores</h3>
        <ul className={s.rows}>{state.notices.map((notice) => <li key={notice.id} className={s.line}><span>{notice.title}<small>{notice.to}, {notice.count}</small></span><small>{when(notice.at)}</small></li>)}</ul>
      </>}
    </>
  );
}
