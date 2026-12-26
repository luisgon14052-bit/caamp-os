"use client";

import { useEffect, useState } from "react";
import { Cake, CalendarClock, ExternalLink, Hourglass, ImageIcon, ListOrdered, MessageCircle, Pin, SkipForward, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { PageTitle, primaryClass, secondaryClass } from "@/components/ui/modal";
import { toISODate } from "@/lib/dates";
import { TV_URL } from "@/lib/navigation";
import { getMedia, isBirthday, type Media } from "@/lib/services/media";
import { getTvControl, sendToTv, type TvControl, type TvView } from "@/lib/services/tvControl";

const VIEWS = [
  { view: "class", label: "Próxima clase", icon: CalendarClock },
  { view: "list", label: "Clases de hoy", icon: ListOrdered },
  { view: "progress", label: "Avance de la clase", icon: Hourglass },
  { view: "thanks", label: "Mensajes de clientes", icon: MessageCircle },
  { view: "rain", label: "Lluvia de logos", icon: Sparkles },
] as const;

export default function TvPage() {
  const [control, setControl] = useState<TvControl | null>(null);
  const [ads, setAds] = useState<Media[]>([]);
  const [hold, setHold] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const today = toISODate(new Date());
    Promise.all([getTvControl(), getMedia()])
      .then(([current, media]) => {
        setControl(current);
        setHold(current.hold);
        setAds(
          media.filter(
            (item) =>
              item.active &&
              (!item.starts_on || item.starts_on <= today) &&
              (!item.ends_on || item.ends_on >= today)
          )
        );
      })
      .catch((error) => {
        console.error(error);
        toast.error("No se pudo conectar con la TV. Recarga la página.");
      });
  }, []);

  async function send(view: TvView, label: string, mediaId?: string) {
    const fixed = hold && view !== "next" && view !== "auto";
    setBusy(true);
    try {
      setControl(await sendToTv(view, { mediaId, hold: fixed }));
      if (!fixed) setHold(false);
      toast.success(fixed ? `Fijo en la TV: ${label}` : `Enviado a la TV: ${label}`);
    } catch (error) {
      console.error(error);
      toast.error("No se pudo enviar a la TV. Intenta de nuevo.");
    }
    setBusy(false);
  }

  const fixedLabel = control?.hold
    ? (VIEWS.find((item) => item.view === control.view)?.label ??
      ads.find((item) => item.id === control.media_id)?.name ??
      "Anuncio")
    : null;

  const optionClass = (selected: boolean) =>
    `flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left transition disabled:opacity-50 ${
      selected ? "border-[#00C853] bg-[#00C853]/10" : "border-zinc-700 hover:bg-zinc-800"
    }`;

  return (
    <>
      <PageTitle title="TV" description="Controla lo que sale en la pantalla de recepción.">
        <a href={TV_URL} target="_blank" rel="noreferrer" className={secondaryClass}>
          <ExternalLink size={18} />
          Abrir pantalla
        </a>
      </PageTitle>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-8">
          {fixedLabel ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00C853]/50 bg-[#00C853]/10 p-4">
              <p className="flex items-center gap-3">
                <Pin size={20} className="text-[#00C853]" />
                <span>Fijo en la TV: <strong className="font-medium">{fixedLabel}</strong></span>
              </p>
              <button type="button" disabled={busy} onClick={() => send("auto", "Automático")} className={secondaryClass}>
                Volver a automático
              </button>
            </div>
          ) : null}

          <button
            type="button"
            disabled={busy || !control}
            onClick={() => send("next", "Siguiente")}
            className={`${primaryClass} min-h-16 w-full text-lg`}
          >
            <SkipForward size={22} />
            Saltar a lo siguiente
          </button>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Mostrar ahora</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {VIEWS.map(({ view, label, icon: Icon }) => (
                <button
                  key={view}
                  type="button"
                  disabled={busy || !control}
                  onClick={() => send(view, label)}
                  className={optionClass(Boolean(control?.hold && control.view === view))}
                >
                  <Icon size={20} className="shrink-0 text-zinc-400" />
                  {label}
                </button>
              ))}
              {ads.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={busy || !control}
                  onClick={() => send("ad", item.name, item.id)}
                  className={optionClass(Boolean(control?.hold && control.media_id === item.id))}
                >
                  {isBirthday(item) ? <Cake size={20} className="shrink-0 text-zinc-400" /> : <ImageIcon size={20} className="shrink-0 text-zinc-400" />}
                  <span className="min-w-0 truncate">{isBirthday(item) ? `Cumpleaños de ${item.name}` : item.name}</span>
                </button>
              ))}
            </div>

            <label className="mt-5 flex items-start gap-3">
              <input
                type="checkbox"
                checked={hold}
                onChange={(event) => setHold(event.target.checked)}
                className="mt-0.5 size-5 accent-white"
              />
              <span>
                Dejar fijo lo que elija
                <span className="mt-1 block text-sm text-zinc-400">
                  La cuenta regresiva y los 5 minutos de tolerancia siempre salen, aunque dejes algo fijo.
                </span>
              </span>
            </label>
          </section>
        </div>

        <figure className="mx-auto">
          <iframe
            src={`${TV_URL}/?vertical`}
            title="Vista previa de la pantalla"
            className="aspect-[9/16] h-[64dvh] rounded-2xl border border-zinc-800 bg-black"
          />
          <figcaption className="mt-3 max-w-xs text-sm text-zinc-400">
            Vista previa. Puede ir en otro paso que la TV, pero recibe las mismas órdenes.
          </figcaption>
        </figure>
      </div>
    </>
  );
}
