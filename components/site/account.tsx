"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { callOnline, useMember, type Member } from "@/lib/online/client";
import { ONLINE_PRICE } from "@/lib/online/shared";
import { supabase } from "@/lib/supabase";
import { Contact } from "./contact";
import s from "./site.module.css";

const longDate = (date: string) => new Date(date).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

export function Account() {
  const { member, failed, refresh } = useMember();
  if (failed) return <Box title="Mi cuenta"><p>No se pudo cargar tu cuenta. Recarga la página.</p></Box>;
  if (!member) return <Box title="Mi cuenta"><p>Cargando...</p></Box>;
  if (!member.email) return <SignIn onDone={refresh} />;
  return <Plan member={member} refresh={refresh} />;
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={s.account}>
      <h1>{title}</h1>
      {children}
    </section>
  );
}

/** Sin contraseña: llega un código al correo. */
function SignIn({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\s/g, "");
    setBusy(true);
    setMessage("");
    const { error } = sent ? await supabase.auth.verifyOtp({ email, token: code, type: "email" }) : await supabase.auth.signInWithOtp({ email });
    if (error) {
      console.error(error);
      setMessage(
        sent ? "Ese código no es válido o ya venció. Revísalo o pide otro."
          : error.status === 429 ? "Pediste varios códigos seguidos. Espera un minuto e intenta de nuevo."
          : "No se pudo enviar el código. Revisa tu correo e intenta de nuevo."
      );
    } else if (sent) onDone();
    else setSent(true);
    setBusy(false);
  }

  return (
    <Box title={sent ? "Revisa tu correo" : "Entra a tu cuenta"}>
      <p>{sent ? `Te mandamos un código a ${email}. Si no lo ves, busca en correo no deseado.` : "Escribe tu correo y te mandamos un código. Si es tu primera vez, tu cuenta se crea sola."}</p>
      <form onSubmit={submit} key={String(sent)}>
        {sent ? (
          <label>Código<input name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={10} /></label>
        ) : (
          <label>Correo<input name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value.trim())} /></label>
        )}
        {message ? <p role="alert" className={s.alert}>{message}</p> : null}
        <button type="submit" disabled={busy} className={s.green}>{busy ? "Un momento..." : sent ? "Entrar" : "Enviarme el código"}</button>
        {sent ? <button type="button" className={s.plain} onClick={() => { setSent(false); setMessage(""); }}>Usar otro correo o pedir otro código</button> : null}
      </form>
    </Box>
  );
}

function Plan({ member, refresh }: { member: Member; refresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const checked = useRef(false);
  const { status, access, subs } = member;
  const current = subs.find((sub) => ["active", "trialing"].includes(sub.status));
  const late = subs.find((sub) => ["past_due", "unpaid", "paused"].includes(sub.status));

  // Al volver de pagar, confirma con Stripe y limpia la dirección.
  useEffect(() => {
    if (checked.current || !new URLSearchParams(location.search).has("pago")) return;
    checked.current = true;
    history.replaceState(null, "", location.pathname);
    callOnline("sync").then(refresh, (error: Error) => setMessage(error.message));
  }, [refresh]);

  async function go(path: "checkout" | "portal") {
    setBusy(true);
    setMessage("");
    try {
      location.href = (await callOnline<{ url: string }>(path)).url;
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
      refresh();
    }
  }

  const alert = message ? <p role="alert" className={s.alert}>{message}</p> : null;
  const leave = (
    <p className={s.soft}>
      Entraste como {member.email}.{" "}
      <button type="button" className={s.plain} onClick={() => supabase.auth.signOut({ scope: "local" }).then(refresh)}>Salir</button>
    </p>
  );

  if (!status.open && !member.staff) {
    return <Box title="Muy pronto"><p>Las clases en línea todavía no abren. Escríbenos y te avisamos.</p><Contact about="las clases en línea" />{leave}</Box>;
  }
  return (
    <Box title={access ? "Estás dentro" : late ? "Tu pago no pasó" : "CAAMP en línea"}>
      {status.testing ? <p className={s.test}>Modo de prueba. No se cobra de verdad.</p> : null}
      {access && current ? (
        <>
          <p>{current.period_end ? (current.ends_on_period ? `Cancelaste tu suscripción. Puedes entrenar hasta el ${longDate(current.period_end)}.` : `Se renueva sola el ${longDate(current.period_end)} por $${ONLINE_PRICE}.`) : null}</p>
          {alert}
          <Link href="/en-linea" className={s.green}>Ver las clases</Link>
          <button type="button" disabled={busy} className={s.light} onClick={() => go("portal")}>Cambiar tarjeta o cancelar</button>
        </>
      ) : late ? (
        <>
          <p>Actualiza tu tarjeta para volver a ver las clases.</p>
          {alert}
          <button type="button" disabled={busy} className={s.green} onClick={() => go("portal")}>{busy ? "Un momento..." : "Actualizar tarjeta"}</button>
        </>
      ) : (
        <>
          <p className={s.amount}><strong>${ONLINE_PRICE}</strong> al mes</p>
          <p>Todas las clases de Evolve, donde estés. Se cobra cada mes de forma automática y puedes cancelar cuando quieras.</p>
          {alert}
          <button type="button" disabled={busy || !status.payments} className={s.green} onClick={() => go("checkout")}>{busy ? "Un momento..." : "Suscribirme"}</button>
          {!status.payments ? <p className={s.soft}>Los pagos todavía no están conectados.</p> : null}
        </>
      )}
      {leave}
    </Box>
  );
}
