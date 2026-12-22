"use client";

import { createContext, useContext, useEffect, useState } from "react";

import { Field, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { supabase } from "@/lib/supabase";

type Account = { email: string; signOut: () => void };
const AccountContext = createContext<Account>({ email: "", signOut: () => {} });
export const useAccount = () => useContext(AccountContext);

const signOut = () => {
  supabase.auth.signOut({ scope: "local" });
};

/** Pide sesión para usar el panel. Los permisos reales están en las reglas de Supabase. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  // undefined: todavía no se sabe. null: sin sesión.
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [access, setAccess] = useState<"checking" | "yes" | "no" | "error">("checking");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email?.toLowerCase() ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!email) return;
    let stale = false;
    supabase.rpc("is_staff").then(({ data, error }) => {
      if (!stale) setAccess(error ? "error" : data ? "yes" : "no");
    });
    return () => {
      stale = true;
      setAccess("checking");
    };
  }, [email]);

  if (email === null) return <Login />;
  if (!email || access === "checking") {
    return <main className="flex min-h-dvh items-center justify-center text-zinc-400">Cargando...</main>;
  }
  if (access !== "yes") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
        <p className="max-w-sm text-lg">
          {access === "no"
            ? `${email} todavía no tiene acceso. Pide que te agreguen en Equipo.`
            : "No se pudo revisar tu acceso. Recarga la página."}
        </p>
        <button type="button" onClick={signOut} className={secondaryClass}>Usar otra cuenta</button>
      </main>
    );
  }

  return <AccountContext.Provider value={{ email, signOut }}>{children}</AccountContext.Provider>;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setMessage("");
          const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
          if (error) {
            setMessage(
              error.code === "invalid_credentials"
                ? "El correo o la contraseña no coinciden."
                : "No se pudo entrar. Revisa tu internet e intenta de nuevo."
            );
            setBusy(false);
          }
        }}
      >
        <h1 className="text-4xl font-semibold">CAAMP OS</h1>
        <Field label="Correo">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Contraseña">
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        {message ? <p role="alert" className="text-red-400">{message}</p> : null}
        <button type="submit" disabled={busy} className={`${primaryClass} w-full`}>{busy ? "Entrando..." : "Entrar"}</button>
      </form>
    </main>
  );
}
