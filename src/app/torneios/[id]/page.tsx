import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Titulo } from "@/components/Esqueleto";
import { TabsTorneioCliente } from "./tabs";

export const metadata: Metadata = { title: "Detalhes do Torneio" };
export const instant = false;

export default async function PaginaDetalhesTorneio({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/torneios" className="text-clube underline-offset-2 hover:underline">
          ← Torneios
        </Link>
      </div>
      <Suspense fallback={<div className="animate-pulse">Carregando...</div>}>
        <ConteudoTorneio id={id} />
      </Suspense>
    </>
  );
}

async function ConteudoTorneio({ id }: { id: string }) {
  const supabase = await createClient();

  const { data: torneio } = await supabase.from("torneios").select("*").eq("id", id).single();

  if (!torneio) {
    notFound();
  }

  const { data: equipas } = await supabase
    .from("equipas_torneio")
    .select("*")
    .eq("torneio_id", id)
    .order("nome");

  const { data: fases } = await supabase
    .from("fases_torneio")
    .select("id, nome, tipo, tipo_jogo, numero_grupo")
    .eq("torneio_id", id);

  const { data: jogos } = await supabase
    .from("jogos_torneio")
    .select("*")
    .eq("torneio_id", id)
    .order("data_hora", { ascending: true, nullsFirst: false });

  // Nomes dos campos (locais) usados nos jogos deste torneio.
  const idsLocais = Array.from(new Set((jogos || []).map((j) => j.local_id).filter((l): l is string => !!l)));
  const { data: locais } = idsLocais.length
    ? await supabase.from("locais").select("id, nome").in("id", idsLocais)
    : { data: [] as { id: string; nome: string }[] };

  const equipasMap = new Map((equipas || []).map((e) => [e.id, e.nome]));
  const locaisMap = new Map((locais || []).map((l) => [l.id, l.nome]));

  const formatoTexto: Record<string, string> = {
    grupos: "Em grupos",
    eliminatoria: "Eliminatória",
    grupos_eliminatoria: "Grupos + Eliminatória",
    suico: "Sistema Suíço",
  };

  const estadoTexto: Record<string, string> = {
    planejamento: "Planeamento",
    em_curso: "Em curso",
    finalizado: "Finalizado",
  };

  const estadoCor: Record<string, string> = {
    planejamento: "bg-laranja/15 text-laranja",
    em_curso: "bg-ao-vivo/15 text-ao-vivo",
    finalizado: "bg-vitoria/15 text-vitoria",
  };

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <Titulo>{torneio.nome}</Titulo>
          <span
            className={`inline-flex items-center rounded-lg px-3 py-1 text-sm font-semibold ${estadoCor[torneio.estado as keyof typeof estadoCor]}`}
          >
            {estadoTexto[torneio.estado as keyof typeof estadoTexto]}
          </span>
        </div>

        {torneio.descricao && <p className="mb-4 text-sm text-suave">{torneio.descricao}</p>}
      </div>

      <TabsTorneioCliente
        torneio={torneio}
        equipas={(equipas || [])}
        jogos={(jogos || [])}
        fases={fases || []}
        equipasMap={equipasMap}
        locaisMap={locaisMap}
        formatoTexto={formatoTexto}
      />
    </div>
  );
}
