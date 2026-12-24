"use client";

import { Contact } from "./contact";
import { SitePhoto, useSite } from "./site-shell";
import s from "./site.module.css";

export function Proformance() {
  const { content } = useSite();
  const { texts } = content;
  return (
    <>
      <section className={`${s.hero} ${s.pro}`}>
        <SitePhoto slot="proformance" />
        <div>
          <h1>PROFORMANCE</h1>
          <p>{texts.proText}</p>
          <Contact about="PROFORMANCE" />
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
              <Contact about={event.name} dark />
            </article>
          ))}
          {!content.events.length ? <p className={s.empty}>{texts.proEmpty}</p> : null}
        </div>
      </section>

      <section className={s.method}>
        <div>
          <h2>{texts.proMethodTitle}</h2>
          <p>{texts.proMethodText}</p>
        </div>
        <ul>{content.pillars.map((pillar) => <li key={pillar}>{pillar}</li>)}</ul>
      </section>
    </>
  );
}
