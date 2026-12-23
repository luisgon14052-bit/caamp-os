"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Play, X } from "lucide-react";

import { sourceOf, type Video } from "@/lib/site";
import { SitePhoto, useSite } from "./site-shell";
import s from "./site.module.css";

export function VideoCover({ video }: { video: Video }) {
  const cover = sourceOf(video.url)?.cover;
  // eslint-disable-next-line @next/next/no-img-element
  return cover ? <img src={cover} alt="" /> : <SitePhoto slot={video.focus} />;
}

export function VideoCard({ video, onEdit }: { video: Video; onEdit?: () => void }) {
  const { editing } = useSite();
  const [open, setOpen] = useState(false);
  return (
    <article className={s.video}>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Ver ${video.title} con ${video.coach}`}>
        <span className={s.cover}>
          <VideoCover video={video} />
          <span className={s.play}><Play size={22} fill="currentColor" aria-hidden="true" /></span>
          <b>{video.minutes} min</b>
        </span>
        <strong>{video.title}</strong>
        <span className={s.soft}>{video.coach}{video.program ? ", CAAMP 21" : ""}</span>
      </button>
      {editing && onEdit ? (
        <button type="button" className={s.edit} onClick={onEdit} aria-label={`Editar ${video.title} de ${video.coach}`}><Pencil size={17} /> Editar</button>
      ) : null}
      {open ? <Player video={video} onClose={() => setOpen(false)} /> : null}
    </article>
  );
}

function Player({ video, onClose }: { video: Video; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const source = sourceOf(video.url);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={s.player} aria-label={`${video.title} con ${video.coach}`} onClose={onClose}>
      <div className={s.playerTop}>
        <div>
          <h2>{video.title}</h2>
          <p>{video.coach}, {video.minutes} minutos{video.gear ? `. Necesitas ${video.gear.toLowerCase()}.` : ""}</p>
        </div>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar"><X size={26} /></button>
      </div>
      <div className={s.screen}>
        {source?.kind === "frame" ? (
          <iframe src={source.src} title={video.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
        ) : source ? (
          <video src={source.src} controls autoPlay playsInline />
        ) : (
          <>
            <VideoCover video={video} />
            <p>Falta pegar el link de este video.</p>
          </>
        )}
      </div>
    </dialog>
  );
}
