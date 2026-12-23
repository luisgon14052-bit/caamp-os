"use client";

import { useState } from "react";
import { Download, Play, Square } from "lucide-react";
import { toast } from "sonner";

import { audit, downloadCSV, when, type Admin, type ClassLog } from "@/lib/admin-demo";
import { clock, dayLabel, endOf, fortnight, inFortnight, type DemoClass } from "@/lib/booking-demo";
import { STEPS, coachStatus, delayOf, isPenalty, logOf, penalties, toCover } from "@/lib/class-log";
import { dot } from "@/lib/dates";
import { Panel, Tabs, Tag, type ViewProps } from "./shared";
import s from "./admin.module.css";

const people = (item: DemoClass) => item.coaches.map((coach) => coach.name).join(" + ");
const title = (item: DemoClass) => `${item.name} de ${people(item)}, ${dayLabel(item.start).toLowerCase()} ${clock(item.start)}`;
const hour = (iso: string | null) => (iso ? clock(new Date(iso)) : "Sin registro");
const minutes = (count: number) => `${count} ${count === 1 ? "minuto" : "minutos"}`;
const setLog = (state: Admin, item: DemoClass, change: Partial<ClassLog>): Admin => ({ ...state, logs: { ...state.logs, [item.key]: { ...logOf(state, item), ...change } } });

/** Botones de front desk. La hora se toma al primer toque, aunque se confirme después. */
export function ClassClock({ item, state, update, desk }: Pick<ViewProps, "state" | "update" | "desk"> & { item: DemoClass }) {
  const [taken, setTaken] = useState<string | null>(null);
  const log = logOf(state, item);
  const now = new Date();
  const opens = new Date(item.start.getTime() - 15 * 60000);
  const next = !log.start ? "start" : !log.end ? "end" : null;
  const missed = !log.start && endOf(item) < now;
  const delay = delayOf(item, log);
  const preview = taken && next === "start" ? delayOf(item, { ...log, start: taken }) : 0;

  return (
    <div className={s.clock}>
      <dl>
        <div><dt>Inició</dt><dd>{log.start ? clock(new Date(log.start)) : "--:--"}</dd></div>
        <div><dt>Finalizó</dt><dd>{log.end ? clock(new Date(log.end)) : "--:--"}</dd></div>
      </dl>
      {log.start && <p className={s.hint} data-late={isPenalty(state, item, log)}>{delay ? `Empezó ${minutes(delay)} tarde` : "Empezó a tiempo"}</p>}
      {!desk || !next ? null : missed ? (
        <p className={s.hint}>No se registró el inicio. Lo puede agregar administración.</p>
      ) : now < opens ? (
        <p className={s.hint}>El botón se activa 15 minutos antes, {dayLabel(opens).toLowerCase()} a las {clock(opens)}</p>
      ) : taken ? (
        <div className={s.confirm}>
          <p>{next === "start" ? `¿Inició a las ${clock(new Date(taken))}?${preview > state.prefs.grace ? ` Son ${minutes(preview)} tarde: penalización para ${people(item)}.` : ""}` : `¿Finalizó a las ${clock(new Date(taken))}?`}</p>
          <button type="button" className={s.plain} onClick={() => setTaken(null)}>No</button>
          <button type="button" className={s.main} onClick={() => {
            update((current) => setLog(current, item, { [next]: taken }));
            setTaken(null);
            toast.success(next === "start" ? `Inicio registrado: ${clock(new Date(taken))}` : `Fin registrado: ${clock(new Date(taken))}`);
          }}>Confirmar</button>
        </div>
      ) : (
        <button type="button" className={s.main} onClick={() => setTaken(new Date().toISOString())}>
          {next === "start" ? <><Play size={18} fill="currentColor" /> Clase inició</> : <><Square size={16} fill="currentColor" /> Clase finalizó</>}
        </button>
      )}
    </div>
  );
}

const VIEWS = ["Clases", "Coaches", "Cambios"] as const;

export function LogBook({ state, update, all, owner }: ViewProps) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Clases");
  const [back, setBack] = useState(0);
  const [editing, setEditing] = useState<DemoClass | null>(null);
  const [asking, setAsking] = useState<{ text: string; button: string; apply: (state: Admin) => Admin } | null>(null);
  const period = fortnight(back);
  const labels = [fortnight().label, fortnight(1).label];
  const now = new Date();
  const rows = all.filter((item) => inFortnight(item, period) && (item.start < now || state.logs[item.key])).map((item) => ({ item, log: logOf(state, item) })).reverse();
  const coaches = [...new Map(all.flatMap((item) => item.coaches).map((coach) => [coach.id, coach])).values()]
    .map((coach) => ({ coach, id: String(coach.id), status: coachStatus(state, all, String(coach.id)), list: penalties(state, all, String(coach.id), period) }))
    .sort((a, b) => b.status.level - a.status.level || b.list.length - a.list.length);

  return (
    <>
      <Tabs label="Bitácora" options={VIEWS} value={view} onChange={setView} />
      {view !== "Cambios" && <Tabs label="Quincena" options={labels} value={labels[back]} onChange={(value) => setBack(labels.indexOf(value))} />}

      {view === "Clases" && <>
        <div className={s.tools}>
          <p className={s.hint}>{rows.length} clases. Penaliza empezar más de {minutes(state.prefs.grace)} tarde.</p>
          {owner && <button type="button" className={s.plain} onClick={() => downloadCSV("bitacora-demo", [["Clase", "Coach", "Programada", "Inició", "Finalizó", "Minutos tarde", "Penalización"], ...rows.map(({ item, log }) => [item.name, people(item), `${item.start.toLocaleDateString("es-MX")} ${clock(item.start)}`, hour(log.start), hour(log.end), delayOf(item, log), isPenalty(state, item, log) ? "Sí" : "No"])])}><Download size={18} /> Descargar</button>}
        </div>
        <ul className={s.rows}>
          {rows.map(({ item, log }) => {
            const late = isPenalty(state, item, log);
            const forgiven = late && item.coaches.every((coach) => log.forgiven.includes(String(coach.id)));
            return (
              <li key={item.key} className={s.log}>
                <div><strong>{item.start.toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }).replace(".", "")}, {clock(item.start)}</strong><span>{item.name}, {people(item)}</span></div>
                <p><span>Inició</span>{hour(log.start)}</p>
                <p><span>Finalizó</span>{hour(log.end)}</p>
                <Tag status={!log.start ? "Vencido" : forgiven ? "Vencido" : late ? "Multa" : "Activo"}>{!log.start ? "Falta" : forgiven ? "Quitada" : late ? `${delayOf(item, log)} min tarde` : "A tiempo"}</Tag>
                {owner && <button type="button" className={s.plain} aria-label={`Corregir ${title(item)}`} onClick={() => setEditing(item)}>Corregir</button>}
              </li>
            );
          })}
        </ul>
        {!rows.length && <p className={s.empty}>Todavía no hay clases en esta quincena.</p>}
      </>}

      {view === "Coaches" && <>
        <ol className={s.steps}>{STEPS.map((step, index) => <li key={step}><b>{index + 1}</b>{step}</li>)}</ol>
        <p className={s.hint}>El conteo vuelve a cero cada quincena.</p>
        <ul className={s.rows}>
          {coaches.map(({ coach, id, status, list }) => {
            const cover = toCover(status, all, id);
            return (
              <li key={id} className={s.standing}>
                <div className={s.coach}>
                  <span className={s.face} style={{ backgroundImage: coach.photo_url ? `url("${coach.photo_url}")` : undefined }}>{coach.photo_url ? null : coach.name[0]}</span>
                  <div><strong>{coach.name}</strong><span>{list.length} {list.length === 1 ? "penalización" : "penalizaciones"}</span></div>
                  <Tag status={status.level > 1 ? "Multa" : status.level ? "Por vencer" : "Activo"}>{status.title}</Tag>
                </div>
                {status.level > 1 && <p className={s.hint}>{status.detail}{cover.length ? ` Necesita suplente en ${cover.length} ${cover.length === 1 ? "clase" : "clases"}: ${cover.slice(0, 4).map((item) => `${item.start.toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }).replace(".", "")} ${clock(item.start)}`).join(", ")}${cover.length > 4 ? "..." : ""}` : ""}</p>}
                {list.map(({ item, delay }) => (
                  <p key={item.key} className={s.line}>
                    <span>{title(item)}<small>Empezó {minutes(delay)} tarde</small></span>
                    {owner && <button type="button" className={s.plain} aria-label={`Quitar penalización a ${coach.name}`} onClick={() => setAsking({ text: `Quitar a ${coach.name} la penalización de ${title(item)}`, button: "Quitar penalización", apply: (current) => setLog(current, item, { forgiven: [...logOf(current, item).forgiven, id] }) })}>Quitar</button>}
                  </p>
                ))}
                {owner && status.key && <button type="button" className={s.main} onClick={() => setAsking({ text: `Reincorporar a ${coach.name}`, button: "Reincorporar", apply: (current) => ({ ...current, reinstated: [...current.reinstated, status.key!] }) })}>Reincorporar</button>}
              </li>
            );
          })}
        </ul>
      </>}

      {view === "Cambios" && (state.audit.length ? (
        <ul className={s.rows}>{state.audit.map((entry) => <li key={entry.id} className={s.event}><p>{dot(entry.text)}<small>Motivo: {entry.reason}</small><small>Administración, {when(entry.at).toLowerCase()}</small></p></li>)}</ul>
      ) : <p className={s.empty}>Sin cambios. Aquí queda todo lo que administración corrige o quita, con su motivo.</p>)}

      {editing && <EditLog item={editing} state={state} update={update} onClose={() => setEditing(null)} />}
      {asking && (
        <Panel title={asking.button} onClose={() => setAsking(null)}>
          <form className={s.form} onSubmit={(event) => {
            event.preventDefault();
            const reason = String(new FormData(event.currentTarget).get("reason")).trim();
            if (!reason) return;
            update((current) => audit(asking.apply(current), asking.text, reason));
            setAsking(null);
            toast.success("Listo. Quedó en Cambios.");
          }}>
            <p>{dot(asking.text)}</p>
            <label className={s.label}>Motivo<input className={s.field} name="reason" required autoComplete="off" /></label>
            <button type="submit" className={s.main}>{asking.button}</button>
          </form>
        </Panel>
      )}
    </>
  );
}

const toField = (iso: string | null) => (iso ? new Date(iso).toTimeString().slice(0, 5) : "");

function EditLog({ item, state, update, onClose }: Pick<ViewProps, "state" | "update"> & { item: DemoClass; onClose: () => void }) {
  const log = logOf(state, item);
  function read(value: FormDataEntryValue | null, before: string | null) {
    const text = String(value ?? "");
    if (!text) return null;
    // Sin cambios se conservan los segundos originales.
    if (text === toField(before)) return before;
    const [hours, mins] = text.split(":").map(Number);
    const date = new Date(item.start);
    date.setHours(hours, mins, 0, 0);
    return date.toISOString();
  }
  return (
    <Panel title="Corregir horas" onClose={onClose}>
      <form className={s.form} onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const reason = String(data.get("reason")).trim();
        const start = read(data.get("start"), log.start);
        const end = read(data.get("end"), log.end);
        if (!reason) return;
        if (end && (!start || end <= start)) return void toast.error("La hora de fin debe ser después del inicio");
        const changes = [start !== log.start && `inicio ${hour(log.start)} a ${hour(start)}`, end !== log.end && `fin ${hour(log.end)} a ${hour(end)}`].filter(Boolean);
        if (!changes.length) return void toast.error("No cambiaste ninguna hora");
        update((current) => audit(setLog(current, item, { start, end }), `Corrigió ${title(item)}: ${changes.join(", ")}`, reason));
        onClose();
        toast.success("Horas corregidas. Quedó en Cambios.");
      }}>
        <p>{title(item)}</p>
        <label className={s.label}>Inició<input className={s.field} type="time" name="start" defaultValue={toField(log.start)} /></label>
        <label className={s.label}>Finalizó<input className={s.field} type="time" name="end" defaultValue={toField(log.end)} /></label>
        <label className={s.label}>Motivo<input className={s.field} name="reason" required autoComplete="off" /></label>
        <button type="submit" className={s.main}>Guardar corrección</button>
      </form>
    </Panel>
  );
}
