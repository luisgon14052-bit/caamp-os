"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import type { BlockId, Slot, Texts } from "@/lib/site";
import { NextClass } from "./next-class";
import { SitePhoto, useSite } from "./site-shell";
import { VideoCard } from "./video-card";
import s from "./site.module.css";

const DOORS: { slot: Slot; href: string; name: string; line: keyof Texts }[] = [
  { slot: "estudio", href: "/estudio", name: "Estudio", line: "doorStudio" },
  { slot: "linea", href: "/en-linea", name: "En línea", line: "doorOnline" },
  { slot: "proformance", href: "/proformance", name: "PROFORMANCE", line: "doorPro" },
];

export function Home() {
  const { content, days } = useSite();
  const { texts } = content;

  const blocks: Record<BlockId, React.ReactNode> = {
    method: (
      <section key="method" className={s.method}>
        <div>
          <h1>{texts.methodTitle}</h1>
          <p>{texts.methodText}</p>
        </div>
        <ul>{content.pillars.map((pillar) => <li key={pillar}>{pillar}</li>)}</ul>
      </section>
    ),
    online: (
      <section key="online" className={s.band}>
        <div className={s.bandTop}>
          <h2>{texts.bandTitle}</h2>
          <Link href="/en-linea" className={s.light}>Conocer más</Link>
        </div>
        {content.videos.length ? <div className={s.rail}>{content.videos.slice(0, 6).map((video) => <VideoCard key={video.id} video={video} />)}</div> : null}
      </section>
    ),
    pro: (
      <section key="pro" className={s.split}>
        <div className={s.splitPhoto}><SitePhoto slot="proformance" alt="PROFORMANCE" /></div>
        <div className={s.splitText}>
          <h2>PROFORMANCE</h2>
          <p>{texts.proTeaser}</p>
          <Link href="/proformance" className={s.green}>Conocer la certificación</Link>
        </div>
      </section>
    ),
    faq: content.faq.length ? (
      <section key="faq" className={s.faq}>
        <h2>{texts.faqTitle}</h2>
        <div>
          {content.faq.map(({ q, a }, index) => (
            <details key={index}>
              <summary>{q}<Plus size={22} aria-hidden="true" /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    ) : null,
  };

  return (
    <>
      <section className={s.doors} aria-label="Qué hay en CAAMP">
        {DOORS.map((door) => (
          <div key={door.slot} className={s.door}>
            <Link href={door.href}>
              <SitePhoto slot={door.slot} />
              <span className={s.doorText}>
                <strong>{door.name}</strong>
                <span>{texts[door.line]}</span>
              </span>
              <ArrowRight className={s.doorGo} size={28} aria-hidden="true" />
            </Link>
          </div>
        ))}
      </section>
      <NextClass days={days} />
      <div className={s.blocks}>{content.home.filter((block) => block.on).map((block) => blocks[block.id])}</div>
    </>
  );
}
