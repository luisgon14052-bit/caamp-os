"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import { ONLINE_PRICE, type Slot } from "@/lib/site";
import { money } from "@/lib/booking-plans";
import { NextClass } from "./next-class";
import { PhotoTools, SitePhoto, useSite } from "./site-shell";
import { VideoCard } from "./video-card";
import s from "./site.module.css";

const DOORS: { slot: Slot; href: string; name: string; line: string }[] = [
  { slot: "estudio", href: "/estudio", name: "Estudio", line: "Entrena con nosotros en Hermosillo" },
  { slot: "linea", href: "/en-linea", name: "En línea", line: "Clases completas, donde estés" },
  { slot: "proformance", href: "/proformance", name: "PROFORMANCE", line: "Nuestra certificación" },
];

export const PILLARS = ["Funcional", "Weightlifting", "Bodybuilding", "Secuencias dinámicas"];

const QUESTIONS = [
  ["¿Necesito experiencia para tomar una clase?", "No. Todos los ejercicios tienen una versión más fácil y una más difícil, y tu coach te guía para encontrar la tuya."],
  ["¿Qué diferencia hay entre upper, lower y full body?", "Upper body trabaja espalda, pecho, hombros y brazos. Lower body trabaja glúteos, cuádriceps e isquiotibiales. Full body trabaja todo en la misma clase."],
  ["¿Hasta qué hora puedo llegar?", "Los primeros 5 minutos son de calentamiento. Después se cierra la puerta y ya no se puede entrar."],
  ["¿Puedo cancelar mi lugar?", "Sí, hasta 3 horas antes de la clase. Así alguien más alcanza a tomarlo."],
];

export function Home() {
  const { content, days } = useSite();
  const lineOf = (door: (typeof DOORS)[number]) => (door.slot === "linea" && !content.videos.length ? "Muy pronto, clases nuevas" : door.line);
  return (
    <>
      <section className={s.doors} aria-label="Qué hay en CAAMP">
        {DOORS.map((door) => (
          <div key={door.slot} className={s.door}>
            <Link href={door.href}>
              <SitePhoto slot={door.slot} />
              <span className={s.doorText}>
                <strong>{door.name}</strong>
                <span>{lineOf(door)}</span>
              </span>
              <ArrowRight className={s.doorGo} size={28} aria-hidden="true" />
            </Link>
            <PhotoTools slot={door.slot} name={door.name} />
          </div>
        ))}
      </section>
      <NextClass days={days} />

      <section className={s.method}>
        <div>
          <h1>Entrena fuerte, con&nbsp;método.</h1>
          <p>CAAMP es un estudio de entrenamiento funcional. Evolve, nuestra metodología, junta cuatro formas de entrenar en una sola clase.</p>
        </div>
        <ul>{PILLARS.map((pillar) => <li key={pillar}>{pillar}</li>)}</ul>
      </section>

      <section className={s.band}>
        <div className={s.bandTop}>
          <h2>{content.videos.length ? "Tu clase, a la hora que puedas." : "Muy pronto, clases nuevas en línea."}</h2>
          <Link href="/en-linea" className={s.light}>{content.videos.length ? "Ver todas las clases" : "Conocer más"}</Link>
        </div>
        {content.videos.length ? (
          <>
            <div className={s.rail}>{content.videos.slice(0, 6).map((video) => <VideoCard key={video.id} video={video} />)}</div>
            <p className={s.soft}>{money(ONLINE_PRICE)} por un mes de acceso a todo.</p>
          </>
        ) : null}
      </section>

      <section className={s.split}>
        <div className={s.splitPhoto}>
          <SitePhoto slot="proformance" alt="El equipo de coaches de CAAMP" />
          <PhotoTools slot="proformance" name="PROFORMANCE" />
        </div>
        <div className={s.splitText}>
          <h2>PROFORMANCE</h2>
          <p>La certificación de CAAMP. Aprende la metodología Evolve con el equipo que la da todos los días.</p>
          <Link href="/proformance" className={s.green}>Conocer la certificación</Link>
        </div>
      </section>

      <section className={s.faq}>
        <h2>Antes de tu primera clase</h2>
        <div>
          {QUESTIONS.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<Plus size={22} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
