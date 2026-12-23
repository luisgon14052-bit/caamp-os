"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, QrCode, X } from "lucide-react";

import { useAccount } from "@/components/auth/auth-gate";
import { ROWS, type DemoClass } from "@/lib/booking-demo";
import { money, planOf, shortDate, type OwnedPlan } from "@/lib/booking-plans";
import { DAYS, addDays, getMonday, toISODate } from "@/lib/dates";
import type { Coach } from "@/lib/services/coaches";
import { getStaff } from "@/lib/services/staff";
import { QR_PATH, QR_SIZE } from "./demo-qr";
import { CountUp } from "./shop";
import s from "./booking-demo.module.css";

export type CheckIn = { date: string; spot: number; coachId: string | null };

// Historial de ejemplo para que la demo no empiece vacía.
const SAMPLE = {
  total: 87,
  month: 8,
  goal: 12,
  weeks: 5,
  spots: { 4: 19, 5: 11, 12: 9, 3: 8, 11: 8, 6: 6, 13: 6, 10: 5, 18: 4, 2: 3, 17: 3, 19: 2, 14: 2, 1: 1 } as Record<number, number>,
  coaches: [31, 24, 17],
};
const MILESTONES = [25, 50, 100, 200, 365];

export const totalClasses = (checkIns: CheckIn[]) => SAMPLE.total + checkIns.length;

type ProfileProps = {
  coaches: Coach[];
  upcoming: DemoClass[];
  owned: OwnedPlan[];
  checkIns: CheckIn[];
  history: ReactNode;
  strikes: string;
  userName: string;
  onLogout: () => void;
  onCoach: () => void;
  onPass: () => void;
  onBookings: () => void;
  onShop: () => void;
};

export function Profile({ coaches, upcoming, owned, checkIns, history, strikes, userName, onLogout, onCoach, onPass, onBookings, onShop }: ProfileProps) {
  const { email } = useAccount();
  const [staffName, setName] = useState("");
  const name = userName || staffName;

  useEffect(() => {
    getStaff()
      .then((staff) => setName(staff.find((person) => person.email === email)?.name?.split(" ")[0] ?? ""))
      .catch(() => {});
  }, [email]);

  const now = new Date();
  const today = toISODate(now);
  const month = SAMPLE.month + checkIns.length;
  const total = totalClasses(checkIns);
  const next = MILESTONES.find((goal) => goal > total) ?? total + 100;
  const last = [...MILESTONES].reverse().find((goal) => goal <= total) ?? 0;

  const spots = { ...SAMPLE.spots };
  checkIns.forEach((item) => (spots[item.spot] = (spots[item.spot] ?? 0) + 1));
  const favorite = Number(Object.keys(spots).sort((a, b) => spots[Number(b)] - spots[Number(a)])[0]);

  const team = coaches
    .filter((coach) => coach.photo_url)
    .slice(0, 3)
    .map((coach, index) => ({
      coach,
      count: SAMPLE.coaches[index] + checkIns.filter((item) => item.coachId === coach.id).length,
    }));

  const week = DAYS.map((day, index) => {
    const date = addDays(getMonday(), index);
    const iso = toISODate(date);
    const done = checkIns.some((item) => item.date === iso) || (iso < today && index % 3 !== 2);
    return { day, date, done, booked: !done && upcoming.some((item) => toISODate(item.start) === iso), isToday: iso === today };
  });

  return (
    <div className={s.scroll}>
      <section className={s.me}>
        <h2>{name ? `Vas bien, ${name}.` : "Vas muy bien."}</h2>
        <div className={s.vessel} role="img" aria-label={`${month} de ${SAMPLE.goal} clases este mes`}>
          <div key={month} style={{ "--level": `${Math.max(0, 100 - (100 * month) / SAMPLE.goal)}%` } as React.CSSProperties}>
            <svg viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 20 Q75 0 150 20 T300 20 T450 20 T600 20 T750 20 T900 20 T1050 20 T1200 20 V40 H0 Z" />
            </svg>
          </div>
        </div>
        <p className={s.meCount}>
          <strong><CountUp key={month} to={month} delay={200} /></strong>
          <span>de {SAMPLE.goal} clases en {now.toLocaleDateString("es-MX", { month: "long" })}</span>
        </p>
        <button type="button" className={s.pass} onClick={onPass}><QrCode size={22} /> Mi pase de entrada</button>
      </section>

      <section className={s.block}>
        <h3>{SAMPLE.weeks} semanas seguidas</h3>
        <div className={s.week}>
          {week.map((item, index) => (
            <div key={item.day} data-done={item.done} data-booked={item.booked} data-today={item.isToday}>
              <span>{item.day.slice(0, 3)}</span>
              <i style={{ animationDelay: `${300 + index * 70}ms` }}>{item.date.getDate()}</i>
            </div>
          ))}
        </div>
      </section>

      <section className={s.block}>
        <h3>Strikes: {strikes}</h3>
        {history}
      </section>

      <section className={s.block}>
        <h3>El {favorite} es tu lugar</h3>
        <p>Lo has elegido {spots[favorite]} veces.</p>
        <div className={s.heat} aria-hidden="true">
          {ROWS.map((row) => (
            <div key={row[0]}>
              {row.map((spot) => {
                const heat = (spots[spot] ?? 0) / spots[favorite];
                return (
                  <i key={spot} data-favorite={spot === favorite} style={{ "--heat": heat } as React.CSSProperties}>
                    {spot === favorite ? <span>{spot}</span> : null}
                  </i>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {team.length ? (
        <section className={s.block}>
          <h3>Tu equipo</h3>
          <p>Con quienes más has entrenado.</p>
          <div className={s.team}>
            {team.map(({ coach, count }) => (
              <figure key={coach.id} style={{ backgroundImage: `url("${coach.photo_url}")` }}>
                <figcaption><strong>{count}</strong>{coach.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <section className={s.block}>
        <h3>Te faltan {next - total} para las {next}</h3>
        <div className={s.goal}>
          <strong>{total}</strong>
          <i><b style={{ width: `${(100 * (total - last)) / (next - last)}%` }} /></i>
          <strong>{next}</strong>
        </div>
      </section>

      <div className={s.links}>
        <button type="button" onClick={onBookings}>
          <span>Próximas clases</span><span>{upcoming.length || "Ninguna"}</span><ChevronRight size={20} />
        </button>
        <button type="button" onClick={onShop}>
          <span>Mi plan</span><span>{owned.length ? planOf(owned[owned.length - 1]).name : "Sin plan"}</span><ChevronRight size={20} />
        </button>
        {owned.length ? (
          <details>
            <summary><span>Compras</span><span>{owned.length}</span><ChevronRight size={20} /></summary>
            {owned.map((item) => (
              <p key={item.uid}><span>{planOf(item).name}<small>{shortDate(new Date(Number(item.uid.split("-").pop())))}</small></span>{money(planOf(item).price)}</p>
            ))}
          </details>
        ) : null}
      </div>
      <section className={s.otherViews}>
        <h3>Ver la demo como</h3>
        <button type="button" onClick={onCoach}>Coach</button>
        <Link href="/reservas/admin">Administración</Link>
      </section>
      <button type="button" className={s.reset} onClick={onLogout}>Cerrar sesión</button>
      <p className={s.fine}>El historial de este perfil es de ejemplo.</p>
    </div>
  );
}

export function PassSheet({ next, when, onClose, onCheckIn }: { next: DemoClass | null; when: string; onClose: () => void; onCheckIn: () => void }) {
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);

  function close() {
    if (busy) return;
    setClosing(true);
    setTimeout(onClose, 340);
  }

  return (
    <div className={s.sheetWrap} data-closing={closing}>
      <button type="button" className={s.scrim} onClick={close} aria-label="Cerrar" tabIndex={-1} />
      <div className={s.sheet} role="dialog" aria-label="Mi pase">
        <div className={s.sheetTop}>
          <div>
            <h2>Mi pase</h2>
            <p className={s.soft}>{next ? `${next.name}, ${when}` : "Muéstralo al llegar a recepción."}</p>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar"><X size={22} /></button>
        </div>
        <div className={s.qr} data-busy={busy}>
          <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} shapeRendering="crispEdges" role="img" aria-label="Código QR de ejemplo"><path d={QR_PATH} /></svg>
          <i />
        </div>
        <div className={s.pay}>
          <button
            type="button"
            data-busy={busy}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(onCheckIn, 1300);
            }}
          >
            {busy ? <i className={s.spinner} aria-label="Registrando" /> : <span>Simular entrada</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
