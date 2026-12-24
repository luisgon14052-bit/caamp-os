"use client";

import { RESERVE_URL, mapUrl } from "@/lib/site";
import { Contact } from "./contact";
import { NextClass } from "./next-class";
import { SitePhoto, useSite } from "./site-shell";
import { Timetable } from "./timetable";
import s from "./site.module.css";

export function Studio() {
  const { content, days } = useSite();
  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="estudio" />
        <div>
          <h1>{content.texts.studioTitle}</h1>
          <p>{content.texts.studioText}</p>
          <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.green}>Reservar mi lugar</a>
        </div>
      </section>
      <NextClass days={days} />

      <Timetable days={days} plans={content.plans} />

      <section className={s.place}>
        <h2>Dónde estamos</h2>
        <div>
          <address>{content.address}</address>
          <a href={mapUrl(content.address)} target="_blank" rel="noreferrer" className={s.light}>Cómo llegar</a>
        </div>
        <div>
          <p>¿Tienes dudas? Escríbenos.</p>
          <Contact about="el estudio" />
        </div>
      </section>
    </>
  );
}
