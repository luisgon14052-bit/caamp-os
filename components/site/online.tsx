"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Field, Modal, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { money } from "@/lib/booking-plans";
import { BUY_URL, askUrl, FOCUS, ONLINE_PRICE, sourceOf, type Focus, type Video } from "@/lib/site";
import { PhotoTools, SitePhoto, useSite } from "./site-shell";
import { VideoCard } from "./video-card";
import s from "./site.module.css";

const PROGRAM = "CAAMP 21";

export function Online() {
  const { content, editing } = useSite();
  const [filter, setFilter] = useState("Todas");
  const [form, setForm] = useState<Video | "new" | null>(null);
  const has = (name: string) => content.videos.some((video) => (name === PROGRAM ? video.program : video.focus === name));
  const filters = ["Todas", PROGRAM, ...FOCUS].filter((name) => name === "Todas" || has(name));
  const active = filters.includes(filter) ? filter : "Todas";
  const videos = content.videos.filter((video) => active === "Todas" || (active === PROGRAM ? video.program : video.focus === active));

  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="linea" />
        <PhotoTools slot="linea" name="En línea" />
        <div>
          <h1>Entrena con CAAMP donde estés.</h1>
          {content.videos.length ? (
            <>
              <p>{money(ONLINE_PRICE)} por un mes de acceso a todas las clases.</p>
              <a href={BUY_URL} className={s.green}>Empezar hoy</a>
            </>
          ) : (
            <>
              <p>Estamos preparando clases nuevas. Escríbenos y te avisamos cuando abran.</p>
              <a href={askUrl(content.whatsapp, "las clases en línea")} target="_blank" rel="noreferrer" className={s.green}>Quiero que me avisen</a>
            </>
          )}
        </div>
      </section>

      {content.videos.length || editing ? <section className={s.library}>
        <div className={s.chips} role="group" aria-label="Qué quieres entrenar">
          {filters.map((name) => (
            <button key={name} type="button" aria-pressed={name === active} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
        {active === PROGRAM ? <p className={s.note}>Un programa de tres semanas.</p> : null}
        <div className={s.grid}>
          {editing ? (
            <button type="button" className={s.add} onClick={() => setForm("new")}><Plus size={34} />Agregar clase</button>
          ) : null}
          {videos.map((video) => <VideoCard key={video.id} video={video} onEdit={() => setForm(video)} />)}
        </div>
      </section> : null}
      {editing ? (
        <section className={s.library}>
          <h2>Fotos de portada</h2>
          <p className={s.note}>Se usan en las clases que no traen portada propia.</p>
          <div className={s.grid}>
            {FOCUS.map((focus) => (
              <div key={focus} className={s.video}>
                <span className={s.cover}><SitePhoto slot={focus} /><PhotoTools slot={focus} name={focus} /></span>
                <strong>{focus}</strong>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {form ? <VideoForm video={form === "new" ? null : form} onClose={() => setForm(null)} /> : null}
    </>
  );
}

function VideoForm({ video, onClose }: { video: Video | null; onClose: () => void }) {
  const { content, days, save } = useSite();
  const [url, setUrl] = useState(video?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const source = sourceOf(url);
  const coaches = [...new Set([...content.videos.map((item) => item.coach), ...days.flatMap((day) => day.classes.flatMap((item) => item.coaches.map((coach) => coach.name)))])].sort();

  async function run(change: (videos: Video[]) => Video[], message: string) {
    setBusy(true);
    const ok = await save((old) => ({ ...old, videos: change(old.videos) }), message);
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Modal title={video ? "Editar clase" : "Agregar clase"} subtitle="Se publica en cuanto la guardas." onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const text = (name: string) => String(data.get(name)).trim();
          const next: Video = {
            id: video?.id ?? crypto.randomUUID(),
            title: text("title"), coach: text("coach").toUpperCase(), focus: text("focus") as Focus,
            minutes: Number(data.get("minutes")), gear: text("gear"), program: data.has("program"), url: url.trim(),
          };
          run((videos) => (video ? videos.map((item) => (item.id === next.id ? next : item)) : [next, ...videos]), video ? "Cambios guardados" : "Clase agregada");
        }}
      >
        <Field label="Link del video" hint="Pega el link de YouTube (como «Oculto») o de Vimeo.">
          <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} required={!video} placeholder="https://" className={inputClass} />
        </Field>
        {url && !source ? <p role="alert" className="text-red-400">Ese link no es de YouTube ni de Vimeo.</p> : null}
        {source?.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={source.cover} alt="Portada del video" className="aspect-video w-full rounded-xl object-cover" />
        ) : null}
        <Field label="Nombre"><input name="title" required maxLength={40} defaultValue={video?.title} placeholder="Upper push" className={inputClass} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Coach">
            <input name="coach" required list="site-coaches" defaultValue={video?.coach} className={inputClass} />
          </Field>
          <Field label="Minutos"><input name="minutes" type="number" inputMode="numeric" min={1} max={180} required defaultValue={video?.minutes} className={inputClass} /></Field>
        </div>
        <datalist id="site-coaches">{coaches.map((name) => <option key={name} value={name} />)}</datalist>
        <Field label="Enfoque">
          <select name="focus" defaultValue={video?.focus} className={inputClass}>{FOCUS.map((focus) => <option key={focus}>{focus}</option>)}</select>
        </Field>
        <Field label="Qué se necesita (opcional)"><input name="gear" maxLength={60} defaultValue={video?.gear} placeholder="Mancuernas y tapete" className={inputClass} /></Field>
        <label className="flex items-center gap-3 py-1">
          <input type="checkbox" name="program" defaultChecked={video?.program} className="size-5 accent-[#00c853]" />
          Es parte de CAAMP 21
        </label>
        <button type="submit" disabled={busy || (!!url && !source)} className={`${primaryClass} w-full`}>{busy ? "Guardando..." : "Guardar clase"}</button>
        {video ? (
          <button
            type="button"
            disabled={busy}
            className={`${secondaryClass} w-full text-red-400`}
            onClick={() => (confirm ? run((videos) => videos.filter((item) => item.id !== video.id), "Clase quitada") : setConfirm(true))}
          >
            {confirm ? "Sí, quitar esta clase" : "Quitar clase"}
          </button>
        ) : null}
      </form>
    </Modal>
  );
}
