"use client";

import { useState } from "react";

import { FOCUS } from "@/lib/site";
import { Contact } from "./contact";
import { SitePhoto, useSite } from "./site-shell";
import { VideoCard } from "./video-card";
import s from "./site.module.css";

export function Online() {
  const { content } = useSite();
  const [filter, setFilter] = useState("Todas");
  const filters = ["Todas", ...FOCUS.filter((name) => content.videos.some((video) => video.focus === name))];
  const active = filters.includes(filter) ? filter : "Todas";

  return (
    <>
      <section className={s.hero}>
        <SitePhoto slot="linea" />
        <div>
          <h1>{content.texts.onlineTitle}</h1>
          <p>{content.texts.onlineText}</p>
          <Contact about="las clases en línea" />
        </div>
      </section>
      {content.videos.length ? (
        <section className={s.library}>
          <div className={s.chips} role="group" aria-label="Qué quieres entrenar">
            {filters.map((name) => (
              <button key={name} type="button" aria-pressed={name === active} onClick={() => setFilter(name)}>{name}</button>
            ))}
          </div>
          <div className={s.grid}>
            {content.videos.filter((video) => active === "Todas" || video.focus === active).map((video) => <VideoCard key={video.id} video={video} />)}
          </div>
        </section>
      ) : null}
    </>
  );
}
