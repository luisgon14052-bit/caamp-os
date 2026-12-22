"use client";

import { useEffect, useRef, useState } from "react";
import { ImageUp } from "lucide-react";
import { toast } from "sonner";

import { Modal, primaryClass, secondaryClass } from "@/components/ui/modal";

// Mismo recorte que usa la TV de recepción.
const WIDTH = 1080;
const HEIGHT = 1350;

type Props = {
  name: string;
  currentUrl: string | null;
  onClose: () => void;
  onSave: (photo: Blob) => Promise<void>;
};

export function PhotoEditor({ name, currentUrl, onClose, onSave }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const face = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  function open(url: string) {
    const next = new Image();
    next.crossOrigin = "anonymous";
    next.onload = () => {
      setImage(next);
      setZoom(1);
      setCenter({ x: next.naturalWidth / 2, y: 0 });
    };
    next.onerror = () => toast.error("No se pudo abrir la foto. Usa un archivo JPG o PNG.");
    next.src = url;
  }

  useEffect(() => {
    if (currentUrl) open(currentUrl);
  }, [currentUrl]);

  const scale = image
    ? Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight) * zoom
    : 1;
  // El centro nunca deja huecos en los bordes.
  const clamp = (value: number, size: number, frame: number) =>
    Math.min(size - frame / scale / 2, Math.max(frame / scale / 2, value));
  const x = image ? clamp(center.x, image.naturalWidth, WIDTH) : 0;
  const y = image ? clamp(center.y, image.naturalHeight, HEIGHT) : 0;

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!image || !context) return;

    context.fillStyle = "#000";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(
      image,
      WIDTH / 2 - x * scale,
      HEIGHT / 2 - y * scale,
      image.naturalWidth * scale,
      image.naturalHeight * scale
    );
    face.current?.getContext("2d")?.drawImage(canvas.current!, 256, 94, 568, 568, 0, 0, 160, 160);
  }, [image, scale, x, y]);

  function drag(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!event.buttons) return;
    const ratio = WIDTH / event.currentTarget.clientWidth / scale;
    setCenter({ x: x - event.movementX * ratio, y: y - event.movementY * ratio });
  }

  async function save() {
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.current!.toBlob(resolve, "image/jpeg", 0.88)
      );
      if (!blob) throw new Error("Foto vacía");
      await onSave(blob);
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar la foto.");
      setSaving(false);
    }
  }

  return (
    <Modal title={`Foto de ${name}`} subtitle="Arrastra para acomodarla y acércala con la barra." onClose={onClose}>
      <div className="flex items-end justify-center gap-5">
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={drag}
          className="w-56 cursor-grab touch-none rounded-xl bg-zinc-800 active:cursor-grabbing sm:w-64"
        />
        <div className="text-center text-sm text-zinc-400">
          <canvas ref={face} width={160} height={160} className="mb-2 size-20 rounded-full bg-zinc-800" />
          En la lista
        </div>
      </div>

      <label className="mt-6 flex items-center gap-4 text-sm text-zinc-300">
        Zoom
        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          disabled={!image}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="h-8 flex-1 accent-white"
        />
      </label>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <label className={`${secondaryClass} cursor-pointer`}>
          <ImageUp size={18} />
          {image ? "Cambiar foto" : "Elegir foto"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) open(URL.createObjectURL(file));
            }}
          />
        </label>
        <button type="button" onClick={save} disabled={!image || saving} className={primaryClass}>
          {saving ? "Guardando..." : "Guardar foto"}
        </button>
      </div>
    </Modal>
  );
}
