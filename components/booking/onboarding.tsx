"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Mail } from "lucide-react";

import s from "./booking-demo.module.css";

/**
 * Registro de ejemplo. Lo que se escribe vive solo en esta pantalla:
 * no se guarda ni se manda a ningún lado (la demo solo recuerda el nombre).
 */
const EMPTY = {
  email: "",
  first: "",
  last: "",
  phone: "",
  birth: "",
  tutor: "",
  tutorPhone: "",
  sosName: "",
  sosRelation: "",
  sosPhone: "",
  health: [] as string[],
  healthNote: "",
  healthOk: false,
  goal: "",
  level: "",
  terms: false,
  privacy: false,
  photos: false,
};
type Form = typeof EMPTY;

const SAMPLE: Partial<Form> = {
  email: "sofia@ejemplo.com",
  first: "Sofía",
  last: "Ramírez",
  phone: "6620000000",
  birth: "1996-04-18",
  sosName: "Marta Ramírez",
  sosRelation: "Mamá o papá",
  sosPhone: "6620000001",
  health: ["Rodilla"],
  healthNote: "Me molesta al hacer saltos.",
  healthOk: true,
  goal: "Ganar fuerza",
  level: "Ya entreno",
};

const HEALTH = ["Rodilla", "Espalda", "Hombro", "Cirugía reciente", "Corazón o presión", "Asma", "Embarazo o posparto", "Otra"];
const NONE = "Ninguna";
const STEPS = ["data", "sos", "health", "goal", "sign"] as const;
type Step = "welcome" | "email" | "code" | (typeof STEPS)[number];

const phoneOk = (value: string) => value.replace(/\D/g, "").length === 10;

function age(birth: string) {
  const [y, m, d] = birth.split("-").map(Number);
  const now = new Date();
  return now.getFullYear() - y - (now < new Date(now.getFullYear(), m - 1, d) ? 1 : 0);
}

export type NewPerson = { name: string; health: string[]; note: string };

export function Onboarding({ onDone }: { onDone: (person: NewPerson | null) => void }) {
  const [step, setStep] = useState<Step>("welcome");
  const [returning, setReturning] = useState(false);
  const [connecting, setConnecting] = useState("");
  const [form, setForm] = useState<Form>(EMPTY);
  const [signed, setSigned] = useState(false);
  const [error, setError] = useState("");
  const scroll = useRef<HTMLFormElement>(null);

  const set = (change: Partial<Form>) => {
    setForm((current) => ({ ...current, ...change }));
    setError("");
  };
  const go = (next: Step) => {
    setStep(next);
    setError("");
    scroll.current?.scrollTo(0, 0);
  };

  const minor = Boolean(form.birth) && age(form.birth) < 18;
  const index = STEPS.indexOf(step as (typeof STEPS)[number]);

  function afterLogin() {
    if (returning) onDone(null);
    else go("data");
  }

  function connect(provider: string) {
    setConnecting(provider);
    setTimeout(() => {
      setConnecting("");
      afterLogin();
    }, 1100);
  }

  function problem() {
    if (step === "data") {
      if (!form.first.trim() || !form.last.trim()) return "Escribe tu nombre y apellido.";
      if (!phoneOk(form.phone)) return "El celular lleva 10 dígitos.";
      if (!form.birth || age(form.birth) < 0 || age(form.birth) > 110) return "Revisa tu fecha de nacimiento.";
      if (minor && (!form.tutor.trim() || !phoneOk(form.tutorPhone))) return "Falta el nombre y celular de tu mamá, papá o tutor.";
    }
    if (step === "sos") {
      if (!form.sosName.trim() || !form.sosRelation) return "Dinos quién es y qué es de ti.";
      if (!phoneOk(form.sosPhone)) return "El celular lleva 10 dígitos.";
      if (form.sosPhone.replace(/\D/g, "") === form.phone.replace(/\D/g, "")) return "Usa un número distinto al tuyo.";
    }
    if (step === "health") {
      if (!form.health.length) return "Elige una opción. Si no tienes nada, marca Ninguna.";
      if (!form.health.includes(NONE) && !form.healthOk) return "Necesitamos tu autorización para guardar datos de salud.";
    }
    if (step === "sign") {
      if (!form.terms || !form.privacy) return "Acepta los términos y el aviso de privacidad.";
      if (!signed) return "Falta tu firma.";
    }
    return "";
  }

  function next(event: React.FormEvent) {
    event.preventDefault();
    const message = problem();
    if (message) return setError(message);
    if (step === "sign") return onDone({ name: `${form.first.trim()} ${form.last.trim()}`, health: form.health, note: form.healthNote.trim() });
    go(STEPS[index + 1]);
  }

  function back() {
    if (step === "email" || step === "data") go("welcome");
    else if (step === "code") go("email");
    else go(STEPS[index - 1]);
  }

  if (step === "welcome") {
    return (
      <div className={s.welcomeScreen}>
        <div className={s.welcomeMark} aria-hidden="true"><i /></div>
        <div className={s.welcomeText}>
          <h2>{returning ? <>Qué bueno<br />verte.</> : <>Train.<br />Evolve.<br />Belong.</>}</h2>
          <div className={s.logins}>
            {["Apple", "Google"].map((provider) => (
              <button key={provider} type="button" data-kind={provider} disabled={Boolean(connecting)} onClick={() => connect(provider)}>
                {connecting === provider ? <i className={s.spinner} aria-label="Conectando" /> : `Continuar con ${provider}`}
              </button>
            ))}
            <button type="button" disabled={Boolean(connecting)} onClick={() => go("email")}><Mail size={20} /> Continuar con correo</button>
          </div>
          <button type="button" className={s.textLink} onClick={() => setReturning(!returning)}>
            {returning ? "No tengo cuenta, quiero registrarme" : "Ya tengo cuenta"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={s.steps} ref={scroll} onSubmit={next} noValidate>
      <div className={s.stepTop}>
        <button type="button" onClick={back} aria-label="Regresar"><ArrowLeft size={22} /></button>
        {index >= 0 ? (
          <div className={s.progress} role="img" aria-label={`Paso ${index + 1} de ${STEPS.length}`}>
            {STEPS.map((item, i) => <i key={item} data-on={i <= index} />)}
          </div>
        ) : null}
        {index >= 0 && index < 4 ? (
          <button type="button" className={s.fill} onClick={() => set(SAMPLE)}>Llenar ejemplo</button>
        ) : <span />}
      </div>

      <div className={s.stepBody} key={step}>
        {step === "email" ? (
          <>
            <h2>¿Cuál es tu correo?</h2>
            <p>Te mandamos un código para entrar. Sin contraseñas que recordar.</p>
            <Input label="Correo" type="email" value={form.email} onChange={(email) => set({ email })} autoComplete="off" />
          </>
        ) : null}

        {step === "code" ? <Code email={form.email} onDone={afterLogin} /> : null}

        {step === "data" ? (
          <>
            <h2>Cuéntanos de ti</h2>
            <div className={s.two}>
              <Input label="Nombre" value={form.first} onChange={(first) => set({ first })} />
              <Input label="Apellido" value={form.last} onChange={(last) => set({ last })} />
            </div>
            <Input label="Celular" type="tel" value={form.phone} onChange={(phone) => set({ phone })} hint="Para avisarte de cambios en tus clases." />
            <Input label="Fecha de nacimiento" type="date" value={form.birth} onChange={(birth) => set({ birth })} />
            {minor ? (
              <div className={s.minor}>
                <p>Eres menor de edad. Tu mamá, papá o tutor firma contigo.</p>
                <Input label="Nombre de tu mamá, papá o tutor" value={form.tutor} onChange={(tutor) => set({ tutor })} />
                <Input label="Su celular" type="tel" value={form.tutorPhone} onChange={(tutorPhone) => set({ tutorPhone })} />
              </div>
            ) : null}
          </>
        ) : null}

        {step === "sos" ? (
          <>
            <h2>¿A quién llamamos en una emergencia?</h2>
            <p>Solo lo usamos si te pasa algo en el estudio.</p>
            <Input label="Nombre" value={form.sosName} onChange={(sosName) => set({ sosName })} />
            <Chips label="Es tu" options={["Mamá o papá", "Pareja", "Hermano o hermana", "Amigo o amiga"]} value={[form.sosRelation]} onToggle={(sosRelation) => set({ sosRelation })} />
            <Input label="Su celular" type="tel" value={form.sosPhone} onChange={(sosPhone) => set({ sosPhone })} />
          </>
        ) : null}

        {step === "health" ? (
          <>
            <h2>¿Algo que tu coach deba saber?</h2>
            <p>Lesiones o condiciones, para adaptar tus ejercicios.</p>
            <Chips
              options={[...HEALTH, NONE]}
              value={form.health}
              onToggle={(item) =>
                set({
                  health:
                    item === NONE
                      ? [NONE]
                      : form.health.includes(item)
                        ? form.health.filter((other) => other !== item)
                        : [...form.health.filter((other) => other !== NONE), item],
                })
              }
            />
            {form.health.length && !form.health.includes(NONE) ? (
              <>
                <Input label="Cuéntanos más (opcional)" value={form.healthNote} onChange={(healthNote) => set({ healthNote })} />
                <Agree checked={form.healthOk} onChange={(healthOk) => set({ healthOk })}>
                  Autorizo a CAAMP a guardar estos datos de salud y compartirlos con mis coaches para cuidar mi entrenamiento.
                </Agree>
              </>
            ) : null}
          </>
        ) : null}

        {step === "goal" ? (
          <>
            <h2>¿Qué buscas en CAAMP?</h2>
            <Chips options={["Ganar fuerza", "Mejorar condición", "Sentirme mejor", "Entrenar en comunidad"]} value={[form.goal]} onToggle={(goal) => set({ goal })} />
            <Chips label="Tu experiencia" options={["Voy empezando", "Estoy regresando", "Ya entreno"]} value={[form.level]} onToggle={(level) => set({ level })} />
          </>
        ) : null}

        {step === "sign" ? (
          <>
            <h2>Lee, acepta y firma</h2>
            <div className={s.waiver} tabIndex={0}>
              <strong>Carta responsiva (texto de ejemplo)</strong>
              <p>Entiendo que entrenar implica esfuerzo físico y riesgos, como lesiones musculares o caídas.</p>
              <p>La información que di sobre mi salud es verdadera. Avisaré a mi coach si algo cambia o si siento dolor.</p>
              <p>Si di datos de salud, autorizo con mi firma que CAAMP los guarde y los comparta con mis coaches.</p>
              <p>Seguiré las indicaciones de los coaches y usaré bien el equipo.</p>
              <p>Conozco la tolerancia de 5 minutos: después, no se puede entrar a la clase.</p>
              <p>Autorizo a CAAMP a llamar a mi contacto y a servicios de emergencia si lo necesito.</p>
              <p>Este texto es una muestra. La versión final la debe preparar un abogado.</p>
            </div>
            <Agree checked={form.terms} onChange={(terms) => set({ terms })}>Acepto los términos y condiciones y la carta responsiva.</Agree>
            <Agree checked={form.privacy} onChange={(privacy) => set({ privacy })}>Leí el aviso de privacidad y acepto el uso de mis datos.</Agree>
            <Agree checked={form.photos} onChange={(photos) => set({ photos })}>Pueden usar fotos y videos donde yo salga. <em>Opcional</em></Agree>
            <Signature
              name={minor ? form.tutor : `${form.first} ${form.last}`}
              tutor={minor}
              onChange={(value) => {
                setSigned(value);
                setError("");
              }}
            />
          </>
        ) : null}
      </div>

      {step === "email" ? (
        <div className={s.stepAction}>
          {error ? <p role="alert">{error}</p> : null}
          <button type="button" onClick={() => (/^\S+@\S+\.\S+$/.test(form.email) ? go("code") : setError("Revisa tu correo."))}>Mandar código</button>
        </div>
      ) : null}
      {index >= 0 ? (
        <div className={s.stepAction} data-static={step === "sign"}>
          {error ? <p role="alert">{error}</p> : null}
          <button type="submit" data-ready={step === "sign"}>{step === "sign" ? "Firmar y entrar" : "Continuar"}</button>
          {step === "goal" ? <button type="button" className={s.skip} onClick={() => go("sign")}>Omitir</button> : null}
        </div>
      ) : null}
    </form>
  );
}

function Input({ label, hint, value, onChange, type = "text", autoComplete = "off" }: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className={s.input}>
      <span>{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        inputMode={type === "tel" ? "tel" : type === "email" ? "email" : undefined}
        maxLength={type === "tel" ? 14 : 80}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function Chips({ label, options, value, onToggle }: { label?: string; options: string[]; value: string[]; onToggle: (option: string) => void }) {
  return (
    <fieldset className={s.chips}>
      {label ? <legend>{label}</legend> : null}
      {options.map((option, index) => (
        <button key={option} type="button" aria-pressed={value.includes(option)} style={{ animationDelay: `${index * 35}ms` }} onClick={() => onToggle(option)}>
          {option}
        </button>
      ))}
    </fieldset>
  );
}

function Agree({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: React.ReactNode }) {
  return (
    <label className={s.agree}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <i><Check size={17} strokeWidth={3.5} /></i>
      <span>{children}</span>
    </label>
  );
}

/** Código simulado: se escribe solo, no llega ningún correo. */
function Code({ email, onDone }: { email: string; onDone: () => void }) {
  const [typed, setTyped] = useState(0);
  const done = useRef(onDone);

  useEffect(() => {
    const timers = [1, 2, 3, 4].map((count) => setTimeout(() => setTyped(count), 700 + count * 260));
    timers.push(setTimeout(() => done.current(), 2600));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <>
      <h2>Escribe el código</h2>
      <p>En la app real llegaría a {email}. Aquí se llena solo.</p>
      <div className={s.code} data-done={typed === 4} aria-hidden="true">
        {[2, 1, 0, 5].map((digit, index) => <span key={index} data-on={typed > index}>{typed > index ? digit : ""}</span>)}
      </div>
    </>
  );
}

function Signature({ name, tutor, onChange }: { name: string; tutor: boolean; onChange: (signed: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const length = useRef(0);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const element = canvas.current!;
    const ratio = window.devicePixelRatio || 1;
    element.width = element.clientWidth * ratio;
    element.height = element.clientHeight * ratio;
    const context = element.getContext("2d")!;
    context.scale(ratio, ratio);
    context.lineWidth = 3;
    context.lineCap = context.lineJoin = "round";
    context.strokeStyle = "#000";
  }, []);

  const point = (event: React.PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  return (
    <div className={s.signature}>
      <div>
        <span>{tutor ? "Firma de tu mamá, papá o tutor" : "Firma aquí con tu dedo"}</span>
        {empty ? null : (
          <button
            type="button"
            onClick={() => {
              canvas.current!.getContext("2d")!.clearRect(0, 0, 2000, 2000);
              length.current = 0;
              setEmpty(true);
              onChange(false);
            }}
          >
            Borrar
          </button>
        )}
      </div>
      <canvas
        ref={canvas}
        aria-label="Espacio para firmar"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          last.current = point(event);
          setEmpty(false);
        }}
        onPointerMove={(event) => {
          if (!last.current) return;
          const to = point(event);
          const context = canvas.current!.getContext("2d")!;
          context.beginPath();
          context.moveTo(last.current.x, last.current.y);
          context.lineTo(to.x, to.y);
          context.stroke();
          length.current += Math.hypot(to.x - last.current.x, to.y - last.current.y);
          last.current = to;
        }}
        onPointerUp={() => {
          last.current = null;
          if (length.current > 60) onChange(true);
        }}
      />
      <small>{name.trim()}, {new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}</small>
    </div>
  );
}
