"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Search, X } from "lucide-react";

import { when, type Admin, type AppData, type Client, type ClientEvent, type Sale, type Section, type Status } from "@/lib/admin-demo";
import type { DemoClass, DemoDay } from "@/lib/booking-demo";
import { dot } from "@/lib/dates";
import s from "./admin.module.css";

export type ViewProps = {
  state: Admin;
  update: (change: (state: Admin) => Admin) => void;
  app: AppData;
  sales: Sale[];
  days: DemoDay[];
  classes: DemoClass[];
  /** Al ir a Vender se puede llevar al cliente ya elegido. */
  go: (section: Section, clientId?: string) => void;
  buyer: string | null;
  owner: boolean;
  /** Los coaches ven la lista, pero no hacen check-in. */
  desk: boolean;
  /** Clases desde la quincena pasada, para historial y nómina. */
  all: DemoClass[];
};

export const percent = (value: number) => `${Math.round(value * 100)}%`;
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const monthName = (date = new Date()) => date.toLocaleDateString("es-MX", { month: "long" });
export const editClient = (state: Admin, id: string, change: (client: Client) => Client): Admin => ({
  ...state,
  clients: state.clients.map((client) => (client.id === id ? change(client) : client)),
});

const EVENT = { strike: "Strike", fine: "Multa", paid: "Pagada", forgiven: "Quitado" };
export function EventList({ events }: { events: ClientEvent[] }) {
  if (!events.length) return <p className={s.hint}>Sin strikes ni multas.</p>;
  return (
    <ul className={s.rows}>
      {[...events].reverse().map((event, index) => (
        <li key={index} className={s.event}><Tag status={event.kind === "strike" ? "Por vencer" : event.kind === "fine" ? "Multa" : "Activo"}>{EVENT[event.kind]}</Tag><p>{dot(event.text)}<small>{when(event.at)}</small></p></li>
      ))}
    </ul>
  );
}

export function Tag({ status, children }: { status: Status; children?: ReactNode }) {
  return <span className={s.tag} data-status={status}>{children ?? status}</span>;
}

export function Tabs<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className={s.tabs} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <label className={s.search}>
      <Search size={19} aria-hidden />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} />
    </label>
  );
}

export function Switch({ checked, onChange, children, disabled }: { checked: boolean; onChange: (value: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className={s.switch}>
      <span>{children}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={s.panel} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => event.target === ref.current && onClose()}>
      <div>
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose}><X size={22} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function ClientPicker({ clients, onPick, label }: { clients: Client[]; onPick: (client: Client) => void; label: string }) {
  return (
    <select
      className={s.field}
      aria-label={label}
      value=""
      onChange={(event) => {
        const client = clients.find((item) => item.id === event.target.value);
        if (client) onPick(client);
      }}
    >
      <option value="" disabled>{label}</option>
      {[...clients].sort((a, b) => a.name.localeCompare(b.name, "es")).map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
    </select>
  );
}
