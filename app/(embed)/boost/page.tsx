"use client";

import { useEffect } from "react";

import { BOOST_ANDROID, BOOST_IOS } from "@/lib/site";
import s from "@/components/site/site.module.css";

/** En el celular abre directo la tienda. En computadora deja escoger. */
export default function BoostPage() {
  useEffect(() => {
    const agent = navigator.userAgent;
    if (/android/i.test(agent)) location.replace(BOOST_ANDROID);
    else if (/iphone|ipad|ipod/i.test(agent)) location.replace(BOOST_IOS);
  }, []);

  return (
    <main className={`${s.site} ${s.boost}`}>
      <span className={s.logo} role="img" aria-label="CAAMP" />
      <h1>Reserva en la app Boost.</h1>
      <p>Descárgala, busca CAAMP y aparta tu lugar.</p>
      <a href={BOOST_IOS} className={s.green}>Descargar para iPhone</a>
      <a href={BOOST_ANDROID} className={s.light}>Descargar para Android</a>
    </main>
  );
}
