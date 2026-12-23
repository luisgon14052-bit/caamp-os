"use client";

import { RESERVE_URL } from "@/lib/site";
import { NextClass } from "./next-class";
import { PhotoTools, SitePhoto, useSite } from "./site-shell";
import { Timetable } from "./timetable";
import s from "./site.module.css";

export function Studio() {
  const { days } = useSite();
  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="estudio" />
        <PhotoTools slot="estudio" name="Estudio" />
        <div>
          <h1>Nos vemos adentro.</h1>
          <p>20 lugares por clase. Llega en los primeros 5 minutos, después cerramos la puerta.</p>
          <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.green}>Reservar mi lugar</a>
        </div>
      </section>
      <NextClass days={days} />

      <Timetable days={days} />
    </>
  );
}
