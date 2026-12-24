"use client";

import { instagramUrl, whatsappUrl } from "@/lib/site";
import { useSite } from "./site-shell";
import s from "./site.module.css";

/** Siempre van los dos: WhatsApp e Instagram. */
export function Contact({ about, dark }: { about: string; dark?: boolean }) {
  const { whatsapp, instagram } = useSite().content;
  return (
    <div className={s.contact}>
      <a href={whatsappUrl(whatsapp, `Hola, quiero información de ${about}.`)} target="_blank" rel="noreferrer" className={dark ? s.dark : s.green}>WhatsApp</a>
      <a href={instagramUrl(instagram)} target="_blank" rel="noreferrer" className={dark ? s.dark : s.light}>Instagram</a>
    </div>
  );
}
