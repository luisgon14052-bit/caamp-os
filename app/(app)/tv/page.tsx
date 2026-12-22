"use client";

import { ExternalLink } from "lucide-react";

import { PageTitle, secondaryClass } from "@/components/ui/modal";
import { TV_URL } from "@/lib/navigation";

export default function TvPage() {
  return (
    <>
      <PageTitle title="TV" description="Así se ve ahora la pantalla de recepción.">
        <a href={TV_URL} target="_blank" rel="noreferrer" className={secondaryClass}>
          <ExternalLink size={18} />
          Abrir pantalla
        </a>
      </PageTitle>
      <iframe
        src={`${TV_URL}/?vertical`}
        title="Pantalla de recepción"
        className="mx-auto aspect-[9/16] h-[70dvh] rounded-2xl border border-zinc-800 bg-black"
      />
    </>
  );
}
