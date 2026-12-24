"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, X } from "lucide-react";

import { callOnline, getOnlineClasses, useMember, type OnlineClass } from "@/lib/online/client";
import { ONLINE_PRICE } from "@/lib/online/shared";
import { FOCUS } from "@/lib/site";
import { Contact } from "./contact";
import { SitePhoto, useSite } from "./site-shell";
import s from "./site.module.css";

export function Online() {
  const { content } = useSite();
  const { member } = useMember();
  const router = useRouter();
  const [classes, setClasses] = useState<OnlineClass[]>([]);
  const [filter, setFilter] = useState("Todas");
  const [playing, setPlaying] = useState<OnlineClass | null>(null);
  // Antes de abrir, solo el equipo ve las suscripciones.
  const visible = !!member && (member.status.open || member.staff);
  const canPlay = !!member && (member.access || member.staff);

  useEffect(() => {
    if (visible) getOnlineClasses().then((list) => setClasses(list.filter((item) => item.published)), console.error);
  }, [visible]);

  const filters = ["Todas", ...FOCUS.filter((name) => classes.some((item) => item.focus === name))];
  const active = filters.includes(filter) ? filter : "Todas";

  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="linea" />
        <div>
          <h1>{content.texts.onlineTitle}</h1>
          <p>{content.texts.onlineText}</p>
          {visible ? (
            <div className={s.contact}>
              <Link href="/mi-cuenta" className={s.green}>{member.access ? "Mi cuenta" : `Suscribirme por $${ONLINE_PRICE} al mes`}</Link>
              {member.email || member.access ? null : <Link href="/mi-cuenta" className={s.light}>Ya tengo cuenta</Link>}
            </div>
          ) : <Contact about="las clases en línea" />}
        </div>
      </section>

      {classes.length ? (
        <section className={s.library}>
          <div className={s.chips} role="group" aria-label="Qué quieres entrenar">
            {filters.map((name) => (
              <button key={name} type="button" aria-pressed={name === active} onClick={() => setFilter(name)}>{name}</button>
            ))}
          </div>
          <div className={s.grid}>
            {classes.filter((item) => active === "Todas" || item.focus === active).map((item) => (
              <article key={item.id} className={s.video}>
                <button type="button" onClick={() => (canPlay ? setPlaying(item) : router.push("/mi-cuenta"))} aria-label={`Ver ${item.title} con ${item.coach}`}>
                  <span className={s.cover}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {item.cover ? <img src={item.cover} alt="" loading="lazy" /> : <span className={s.blank} />}
                    <span className={s.play}><Play size={22} fill="currentColor" aria-hidden="true" /></span>
                    <b>{item.minutes} min</b>
                  </span>
                  <strong>{item.title}</strong>
                  <span className={s.soft}>{item.coach}</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {visible ? (
        <section className={s.help}>
          <p>¿Tienes dudas? Escríbenos.</p>
          <Contact about="las clases en línea" />
        </section>
      ) : null}
      {playing ? <Player item={playing} onClose={() => setPlaying(null)} /> : null}
    </>
  );
}

export function Player({ item, onClose }: { item: OnlineClass; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("Cargando...");
  useEffect(() => {
    dialog.current?.showModal();
    callOnline<{ url: string }>("play", { id: item.id }).then((result) => setUrl(result.url), (error: Error) => setMessage(error.message));
  }, [item.id]);
  return (
    <dialog ref={dialog} className={s.player} aria-label={`${item.title} con ${item.coach}`} onClose={onClose}>
      <div className={s.playerTop}>
        <div>
          <h2>{item.title}</h2>
          <p>{[item.coach, `${item.minutes} minutos`].filter(Boolean).join(", ")}{item.gear ? `. Necesitas ${item.gear.toLowerCase()}.` : ""}</p>
        </div>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar"><X size={26} /></button>
      </div>
      <div className={s.screen}>
        {url ? <iframe src={url} title={item.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen /> : <p>{message}</p>}
      </div>
    </dialog>
  );
}
