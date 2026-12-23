"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { SECTIONS, appSales, loadAdmin, loadApp, saveAdmin, seedAdmin, type Admin, type AppData, type RoleName, type Section } from "@/lib/admin-demo";
import { loadDemo, type DemoClass, type DemoDay } from "@/lib/booking-demo";
import { LogBook } from "./admin/log";
import { Clients } from "./admin/clients";
import { Home } from "./admin/home";
import { Coaches, Numbers, Reports } from "./admin/reports";
import { Rooms } from "./admin/rooms";
import { Cash, Sell } from "./admin/sell";
import { Settings } from "./admin/settings";
import s from "./admin-demo.module.css";

const VIEWS = { Inicio: Home, Reservas: Rooms, Clientes: Clients, Vender: Sell, Caja: Cash, Bitácora: LogBook, Reportes: Reports, Números: Numbers, Coaches, Ajustes: Settings };

export function AdminDemo() {
  const [data, setData] = useState<{ state: Admin; app: AppData; days: DemoDay[]; all: DemoClass[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [role, setRole] = useState<RoleName>("Dueño");
  const [section, setSection] = useState<Section>("Inicio");
  const [buyer, setBuyer] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    loadDemo()
      .then(({ days, all }) => setData({ state: loadAdmin(all), app: loadApp(), days, all }))
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  // Si el cliente reserva o cancela en otra pestaña, aquí se ve al momento.
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === "caamp-demo-app") setData((current) => current && { ...current, app: loadApp() });
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const state = data?.state;
  useEffect(() => {
    if (state) saveAdmin(state);
  }, [state]);

  const update = useCallback((change: (state: Admin) => Admin) => setData((current) => current && { ...current, state: change(current.state) }), []);
  const sales = useMemo(
    () => (data ? [...data.state.sales, ...appSales(data.app)].filter((sale) => new Date(sale.at).getMonth() === new Date().getMonth()) : []),
    [data]
  );
  const classes = useMemo(() => data?.days.flatMap((day) => day.classes) ?? [], [data?.days]);

  const allowed = SECTIONS.filter((item) => role === "Dueño" || state?.access[role].includes(item));
  const current = allowed.includes(section) ? section : allowed[0];
  const View = current && VIEWS[current];

  function go(next: Section, clientId?: string) {
    setBuyer(clientId ?? null);
    setSection(next);
    window.scrollTo(0, 0);
  }
  function restart() {
    const previous = state;
    update(() => seedAdmin(data!.all));
    setRound(round + 1);
    toast("Datos de la demo reiniciados", { action: { label: "Deshacer", onClick: () => { update((now) => previous ?? now); setRound((value) => value + 1); } } });
  }

  return (
    <main className={s.page}>
      <header className={s.bar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/caamp-logo.png" alt="CAAMP" />
        <span className={s.badge}>Demo<span>: datos inventados</span></span>
        <label className={s.role}><span>Ver como</span>
          <select value={role} onChange={(event) => setRole(event.target.value as RoleName)}><option>Dueño</option><option value="Recepción">Front desk</option><option>Coach</option></select>
        </label>
        <nav aria-label="Vistas de la demo" className={s.exits}>
          <Link href="/reservas">Cliente</Link>
          <Link href="/reservas?vista=coach">Coach</Link>
          <Link href="/dashboard">Salir</Link>
        </nav>
        <nav aria-label="Secciones" className={s.sections}>
          {allowed.map((item) => (
            <button key={item} type="button" aria-current={item === current ? "page" : undefined} onClick={(event) => { go(item); event.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{item}</button>
          ))}
        </nav>
      </header>

      {!data ? (
        <p className={s.loading}>{failed ? "No se pudo cargar el horario. Recarga la página." : "Cargando..."}</p>
      ) : View ? (
        <div key={`${current}-${round}`} className={s.view}>
          {current !== "Inicio" && <h1>{current}</h1>}
          <View state={data.state} update={update} app={data.app} sales={sales} days={data.days} classes={classes} go={go} buyer={buyer} owner={role === "Dueño"} desk={role !== "Coach"} all={data.all} />
        </div>
      ) : (
        <p className={s.loading}>Este puesto no tiene secciones. Actívalas en Ajustes, Equipo.</p>
      )}

      {data && role === "Dueño" && <footer className={s.foot}><p className={s.switchView}>Ver la app como <Link href="/reservas">cliente</Link> o <Link href="/reservas?vista=coach">coach</Link></p><p>Lo que hagas aquí se guarda solo en este navegador.</p><button type="button" onClick={restart}>Reiniciar demo</button></footer>}
    </main>
  );
}
