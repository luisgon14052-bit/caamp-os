"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const [status, setStatus] = useState("Conectando...");

  useEffect(() => {
    async function test() {
      console.log("🚀 Iniciando prueba...");

      const result = await supabase
        .from("coaches")
        .select("*");

      console.log("Resultado completo:", result);

      if (result.error) {
        setStatus("❌ " + result.error.message);
      } else {
        setStatus(`✅ Conectado. ${result.data.length} coaches encontrados`);
      }
    }

    test();
  }, []);

  return (
    <div className="p-10">
      <h1 className="text-4xl font-bold">Dashboard</h1>
      <p>{status}</p>
    </div>
  );
}