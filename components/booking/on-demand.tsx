"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";

import { clock, dayLabel } from "@/lib/booking-demo";
import { addDays } from "@/lib/dates";
import { ONLINE_PRICE } from "@/lib/online/shared";
import type { Coach } from "@/lib/services/coaches";
import o from "./on-demand.module.css";
import s from "./booking-demo.module.css";

export type Clip = { id: string; title: string; focus: string; minutes: number; gear: string; coach: Coach | null };
/** Lo que guarda la demo: si pagó, si pidió aviso del live y en qué segundo va de cada clase. */
export type OnlineState = { active: boolean; reminder: boolean; progress: Record<string, number> };
export const ONLINE_EMPTY: OnlineState = { active: false, reminder: false, progress: {} };

const SAMPLES = [
  { id: "push", title: "Push day", focus: "Upper body", minutes: 45, gear: "Mancuernas" },
  { id: "glutes", title: "Glutes", focus: "Lower body", minutes: 40, gear: "Mancuernas y banda" },
  { id: "core", title: "All about the core", focus: "Core", minutes: 20, gear: "Tapete" },
  { id: "full", title: "Full body", focus: "Full body", minutes: 50, gear: "Mancuernas" },
  { id: "pull", title: "Pull day", focus: "Upper body", minutes: 45, gear: "Mancuernas" },
  { id: "quads", title: "Quads", focus: "Lower body", minutes: 40, gear: "Mancuernas" },
];
const FILTERS = ["Todas", ...new Set(SAMPLES.map((clip) => clip.focus))];

/** Clases de ejemplo con los coaches del horario. */
export const sampleClips = (coaches: Coach[]): Clip[] => {
  const withPhoto = coaches.filter((coach) => coach.photo_url);
  return SAMPLES.map((clip, index) => ({ ...clip, coach: withPhoto[index % withPhoto.length] ?? null }));
};

const cover = (coach: Coach | null) => ({ backgroundImage: coach?.photo_url ? `url("${coach.photo_url}")` : undefined });
const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

type Props = { clips: Clip[]; state: OnlineState; onChange: (state: OnlineState) => void; onOpen: (clip: Clip) => void; onSubscribe: () => void };

export function OnDemand({ clips, state, onChange, onOpen, onSubscribe }: Props) {
  const [filter, setFilter] = useState("Todas");
  const [asking, setAsking] = useState(false);
  const live = addDays(new Date(), 1);
  live.setHours(7, 0, 0, 0);
  const host = clips[2]?.coach ?? null;
  const started = clips.filter((clip) => state.progress[clip.id] > 0);
  const shown = clips.filter((clip) => filter === "Todas" || clip.focus === filter);

  return (
    <div className={s.scroll}>
      <h2 className={s.heading}>On demand</h2>

      {!state.active ? (
        <div className={o.offer}>
          <p><strong>${ONLINE_PRICE}</strong> al mes</p>
          <p>Todas las clases grabadas y en vivo, donde estés.</p>
          <button type="button" onClick={onSubscribe}>Suscribirme</button>
        </div>
      ) : null}

      <article className={o.live}>
        <span className={o.photo} style={cover(host)} />
        <div>
          <span className={o.tag}>Próximo live</span>
          <h3>Core en vivo</h3>
          <p>{dayLabel(live)}, {clock(live)}{host ? ` con ${host.name}` : ""}</p>
          <button type="button" aria-pressed={state.reminder} onClick={() => (state.active ? onChange({ ...state, reminder: !state.reminder }) : onSubscribe())}>
            {state.reminder ? <BellRing size={18} /> : <Bell size={18} />}
            {state.reminder ? "Te avisamos 10 minutos antes" : "Avisarme"}
          </button>
        </div>
      </article>

      {started.length ? (
        <>
          <h3 className={o.title}>Seguir viendo</h3>
          {started.map((clip) => <Row key={clip.id} clip={clip} seconds={state.progress[clip.id]} onOpen={() => onOpen(clip)} />)}
        </>
      ) : null}

      <div className={o.filters} role="group" aria-label="Qué quieres entrenar">
        {FILTERS.map((name) => <button key={name} type="button" aria-pressed={name === filter} onClick={() => setFilter(name)}>{name}</button>)}
      </div>
      <div className={o.grid} key={filter}>
        {shown.map((clip, index) => (
          <button key={clip.id} type="button" style={{ animationDelay: `${index * 45}ms` }} onClick={() => onOpen(clip)} aria-label={`${clip.title}${clip.coach ? ` con ${clip.coach.name}` : ""}, ${clip.minutes} minutos`}>
            <span className={o.photo} style={cover(clip.coach)}><b>{clip.minutes} min</b></span>
            <strong>{clip.title}</strong>
            <span className={s.soft}>{clip.coach?.name}</span>
          </button>
        ))}
      </div>

      {state.active ? (
        <div className={o.plan}>
          <p>Tu suscripción se renueva sola cada mes por ${ONLINE_PRICE}.</p>
          {asking ? (
            <div>
              <button type="button" onClick={() => setAsking(false)}>Conservar</button>
              <button type="button" onClick={() => { setAsking(false); onChange({ ...state, active: false, reminder: false }); }}>Sí, cancelar</button>
            </div>
          ) : <button type="button" onClick={() => setAsking(true)}>Cancelar suscripción</button>}
        </div>
      ) : null}
      <p className={s.fine}>Clases de ejemplo. Aquí van a salir las que subas en CAAMP OS.</p>
    </div>
  );
}

function Row({ clip, seconds, onOpen }: { clip: Clip; seconds: number; onOpen: () => void }) {
  const total = clip.minutes * 60;
  return (
    <button type="button" className={o.row} onClick={onOpen}>
      <span className={o.photo} style={cover(clip.coach)} />
      <span>
        <strong>{clip.title}</strong>
        <span className={s.soft}>Te faltan {Math.max(1, Math.ceil((total - seconds) / 60))} min</span>
        <i><i style={{ width: `${(seconds / total) * 100}%` }} /></i>
      </span>
      <Play size={20} fill="currentColor" aria-hidden="true" />
    </button>
  );
}

export function OnlineCheckout({ clip, onClose, onPaid }: { clip: Clip | null; onClose: () => void; onPaid: () => void }) {
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (busy) return;
    setClosing(true);
    setTimeout(onClose, 340);
  };
  return (
    <div className={s.sheetWrap} data-closing={closing}>
      <button type="button" className={s.scrim} onClick={close} aria-label="Cerrar" tabIndex={-1} />
      <div className={s.sheet} role="dialog" aria-label="Suscribirme a CAAMP on demand">
        <div className={s.sheetTop}>
          <div>
            <h2>CAAMP on demand</h2>
            <p className={s.soft}>{clip ? `Suscríbete para ver ${clip.title}.` : "Clases grabadas y en vivo, donde estés."}</p>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar"><X size={22} /></button>
        </div>
        <dl className={s.lines}>
          <div><dt>Se cobra</dt><dd>Cada mes</dd></div>
          <div><dt>Total</dt><dd className={s.total}>${ONLINE_PRICE}<small> al mes</small></dd></div>
        </dl>
        <div className={s.pay}>
          <button type="button" data-ready="true" data-busy={busy} disabled={busy} onClick={() => { setBusy(true); setTimeout(onPaid, 1100); }}>
            {busy ? <i className={s.spinner} aria-label="Procesando" /> : <span>Suscribirme</span>}
          </button>
        </div>
        <p className={s.fine}>Simulación: no se cobra nada. Cancela cuando quieras.</p>
      </div>
    </div>
  );
}

export function ClipPlayer({ clip, from, onClose }: { clip: Clip; from: number; onClose: (seconds: number) => void }) {
  const total = clip.minutes * 60;
  const [seconds, setSeconds] = useState(from);
  const [playing, setPlaying] = useState(true);
  const finished = seconds >= total;
  const jump = (by: number) => setSeconds((now) => Math.min(total, Math.max(0, now + by)));

  useEffect(() => {
    if (!playing || finished) return;
    const timer = setInterval(() => setSeconds((now) => Math.min(total, now + 1)), 1000);
    return () => clearInterval(timer);
  }, [playing, finished, total]);

  return (
    <div className={o.player} role="dialog" aria-label={clip.title}>
      <span className={o.screen} style={cover(clip.coach)} data-playing={playing && !finished} />
      <button type="button" className={s.back} onClick={() => onClose(finished ? 0 : seconds)} aria-label="Cerrar"><X size={22} /></button>
      <div className={o.controls}>
        <h2>{clip.title}</h2>
        <p>{[clip.coach?.name, clip.gear].filter(Boolean).join(". ")}</p>
        <input type="range" min={0} max={total} value={seconds} onChange={(event) => setSeconds(Number(event.target.value))} aria-label="Avance de la clase" style={{ "--done": `${(seconds / total) * 100}%` } as React.CSSProperties} />
        <div className={o.times}><span>{time(seconds)}</span><span>{time(total)}</span></div>
        <div className={o.buttons}>
          <button type="button" onClick={() => jump(-15)} aria-label="Regresar 15 segundos"><RotateCcw size={26} /></button>
          <button type="button" className={o.main} onClick={() => (finished ? setSeconds(0) : setPlaying(!playing))} aria-label={finished ? "Ver otra vez" : playing ? "Pausar" : "Reproducir"}>
            {finished ? <RotateCcw size={30} /> : playing ? <Pause size={30} fill="currentColor" /> : <Play size={30} fill="currentColor" />}
          </button>
          <button type="button" onClick={() => jump(15)} aria-label="Adelantar 15 segundos"><RotateCw size={26} /></button>
        </div>
        <p className={o.sample}>Ejemplo, todavía sin video real.</p>
      </div>
    </div>
  );
}
