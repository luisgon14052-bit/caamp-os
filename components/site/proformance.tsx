"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";

import { Field, Modal, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { INSTAGRAM, whatsappUrl, type SiteEvent } from "@/lib/site";
import { PILLARS } from "./home";
import { PhotoTools, SitePhoto, useSite } from "./site-shell";
import s from "./site.module.css";

export function Proformance() {
  const { content, editing } = useSite();
  const [form, setForm] = useState<SiteEvent | "new" | null>(null);
  const [phone, setPhone] = useState(false);
  const ask = (name: string) => (content.whatsapp ? whatsappUrl(content.whatsapp, `Hola, quiero información de ${name}.`) : INSTAGRAM);

  return (
    <>
      <section className={`${s.hero} ${s.pro}`}>
        <SitePhoto slot="proformance" />
        <PhotoTools slot="proformance" name="PROFORMANCE" />
        <div>
          <h1>PROFORMANCE</h1>
          <p>La certificación de CAAMP. Aprende a dar clases con la metodología que usamos en el estudio.</p>
          <a href={ask("PROFORMANCE")} target="_blank" rel="noreferrer" className={s.green}>Pedir información</a>
          {editing ? <button type="button" className={s.light} onClick={() => setPhone(true)}>{content.whatsapp ? "Cambiar WhatsApp" : "Poner WhatsApp"}</button> : null}
        </div>
      </section>

      <section className={s.dates}>
        <h2>Próximas fechas</h2>
        <div>
          {content.events.map((event) => (
            <article key={event.id}>
              <p className={s.when}>{event.when}</p>
              <div>
                <h3>{event.name}</h3>
                <p>{[event.place, event.price].filter(Boolean).join(", ")}</p>
                {event.note ? <p className={s.soft}>{event.note}</p> : null}
              </div>
              {editing ? (
                <button type="button" className={s.dark} onClick={() => setForm(event)}><Pencil size={17} /> Editar</button>
              ) : (
                <a href={ask(event.name)} target="_blank" rel="noreferrer" className={s.dark}>Apartar lugar</a>
              )}
            </article>
          ))}
          {!content.events.length ? <p className={s.empty}>La siguiente fecha se anuncia pronto. Pide información y te avisamos primero.</p> : null}
          {editing ? <button type="button" className={s.dark} onClick={() => setForm("new")}><Plus size={18} /> Agregar taller o certificación</button> : null}
        </div>
      </section>

      <section className={s.method}>
        <div>
          <h2>Lo que hay detrás de cada clase.</h2>
          <p>Evolve busca progreso constante, conexión con el cuerpo y un rendimiento que se pueda sostener. Se apoya en cuatro pilares.</p>
        </div>
        <ul>{PILLARS.map((pillar) => <li key={pillar}>{pillar}</li>)}</ul>
      </section>
      {form ? <EventForm event={form === "new" ? null : form} onClose={() => setForm(null)} /> : null}
      {phone ? <PhoneForm onClose={() => setPhone(false)} /> : null}
    </>
  );
}

function EventForm({ event, onClose }: { event: SiteEvent | null; onClose: () => void }) {
  const { save } = useSite();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  async function run(change: (events: SiteEvent[]) => SiteEvent[], message: string) {
    setBusy(true);
    const ok = await save((old) => ({ ...old, events: change(old.events) }), message);
    setBusy(false);
    if (ok) onClose();
  }
  return (
    <Modal title={event ? "Editar fecha" : "Agregar fecha"} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(submit) => {
          submit.preventDefault();
          const data = new FormData(submit.currentTarget);
          const text = (name: string) => String(data.get(name)).trim();
          const next = { id: event?.id ?? crypto.randomUUID(), name: text("name"), when: text("when"), place: text("place"), price: text("price"), note: text("note") };
          run((events) => (event ? events.map((item) => (item.id === next.id ? next : item)) : [...events, next]), "Fecha guardada");
        }}
      >
        <Field label="Nombre"><input name="name" required maxLength={60} defaultValue={event?.name ?? "PROFORMANCE"} className={inputClass} /></Field>
        <Field label="Cuándo"><input name="when" required maxLength={40} defaultValue={event?.when} placeholder="20 al 22 de febrero" className={inputClass} /></Field>
        <Field label="Dónde"><input name="place" maxLength={60} defaultValue={event?.place} placeholder="CAAMP Studio" className={inputClass} /></Field>
        <Field label="Precio"><input name="price" maxLength={40} defaultValue={event?.price} placeholder="$0,000" className={inputClass} /></Field>
        <Field label="Algo más (opcional)"><textarea name="note" rows={3} maxLength={300} defaultValue={event?.note} placeholder="Qué incluye, cupo, horario" className={inputClass} /></Field>
        <button type="submit" disabled={busy} className={`${primaryClass} w-full`}>{busy ? "Guardando..." : "Guardar"}</button>
        {event ? (
          <button type="button" disabled={busy} className={`${secondaryClass} w-full text-red-400`} onClick={() => (confirm ? run((events) => events.filter((item) => item.id !== event.id), "Fecha quitada") : setConfirm(true))}>
            {confirm ? "Sí, quitar esta fecha" : "Quitar fecha"}
          </button>
        ) : null}
      </form>
    </Modal>
  );
}

function PhoneForm({ onClose }: { onClose: () => void }) {
  const { content, save } = useSite();
  return (
    <Modal title="WhatsApp" subtitle="A este número llegan los mensajes de PROFORMANCE." onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          const whatsapp = String(new FormData(event.currentTarget).get("phone")).replace(/[^\d+ ]/g, "").trim();
          if (await save((old) => ({ ...old, whatsapp }), "WhatsApp guardado")) onClose();
        }}
      >
        <Field label="Número a 10 dígitos"><input name="phone" type="tel" pattern="[+\d ]{10,16}" title="Escribe 10 dígitos" defaultValue={content.whatsapp} className={inputClass} /></Field>
        <button type="submit" className={`${primaryClass} w-full`}>Guardar</button>
      </form>
    </Modal>
  );
}
