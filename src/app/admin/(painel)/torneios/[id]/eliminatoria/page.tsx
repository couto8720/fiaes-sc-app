import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { VisualizadorEliminatoria } from "./visualizador";
import { Classificacao } from "./classificacao";

export const metadata: Metadata = { title: "Eliminatória" };
export const instant = false;

export default async function PaginaEliminatoria({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirSessao();
  const supabase = await createClient();

  const { data: torneio } = await supabase
    .from("torneios")
    .select("*")
    .eq("id", id)
    .single();

  if (!torneio) {
    notFound();
  }

  // Buscar fase de eliminação
  const { data: faseEliminatoria } = await supabase
    .from("fases_torneio")
    .select("*")
    .eq("torneio_id", id)
    .eq("tipo", "eliminatoria")
    .maybeSingle();

  // Buscar jogos de eliminação
  const { data: jogos } = await supabase
    .from("jogos_torneio")
    .select(`
      *,
      equipa_1:equipas_torneio!equipa_1_id(id, nome),
      equipa_2:equipas_torneio!equipa_2_id(id, nome)
    `)
    .eq("torneio_id", id)
    .eq("fase_torneio_id", faseEliminatoria?.id ?? "");

  // Buscar equipas apuradas
  const { data: apuramentos } = await supabase
    .from("apuramentos_torneio")
    .select("*, equipa:equipa_id(id, nome)")
    .eq("torneio_id", id);

  // Equipas do torneio (para trocar as equipas de um jogo)
  const { data: equipasTorneio } = await supabase
    .from("equipas_torneio")
    .select("id, nome")
    .eq("torneio_id", id)
    .order("nome");

  // Buscar locais
  const { data: locais } = await supabase
    .from("locais")
    .select("id, nome");

  const mapLocais = (locais || []).reduce(
    (acc, l) => ({ ...acc, [l.id]: l.nome }),
    {} as Record<string, string>
  );

  return (
    <div className="max-w-6xl">
      <Link href={`/admin/torneios/${id}`} className="mb-4 inline-flex items-center text-clube">
        ← Voltar
      </Link>

      <h1 className="mb-2 text-3xl font-black tracking-tight">🏆 Eliminatória</h1>
      <p className="mb-6 text-suave">Meias-finais, final e jogos de classificação</p>

      {!faseEliminatoria || !jogos || jogos.length === 0 ? (
        <div className="rounded-2xl border border-borda-aviso bg-aviso/10 p-6">
          <p className="font-semibold text-aviso">⚠️ A eliminatória ainda não tem jogos</p>
          <p className="mt-2 text-sm text-suave">
            Quando os jogos dos grupos tiverem todos resultado, vá a Qualificação e carregue em
            “Gerar Jogos da Eliminatória”.
          </p>
          <Link
            href={`/admin/torneios/${id}/qualificacao/visualizar`}
            className="mt-4 inline-flex rounded-lg bg-clube px-4 py-2 text-sm font-semibold text-clube-texto transition-opacity hover:opacity-80"
          >
            Ir para Qualificação
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          <VisualizadorEliminatoria
            torneioId={id}
            jogos={(jogos || [])}
            apuramentos={(apuramentos || [])}
            equipas={equipasTorneio || []}
            mapLocais={mapLocais}
          />
          <Classificacao jogos={(jogos || [])} />
        </div>
      )}
    </div>
  );
}
