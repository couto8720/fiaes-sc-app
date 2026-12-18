import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { VisualizadorQualificacao } from "./visualizador";

export const metadata: Metadata = { title: "Visualizar Qualificação" };
export const instant = false;

export default async function PaginaVisualizarQualificacao({ params }: { params: Promise<{ id: string }> }) {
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

  const [{ data: fases }, { data: equipas }, { data: jogos }, { data: regras }] = await Promise.all([
    supabase
      .from("fases_torneio")
      .select("id, nome, tipo, numero_grupo")
      .eq("torneio_id", id)
      .order("numero_grupo")
      .order("nome"),
    supabase.from("equipas_torneio").select("id, nome, fase_torneio_id").eq("torneio_id", id),
    supabase
      .from("jogos_torneio")
      .select("id, equipa_1_id, equipa_2_id, golos_equipa_1, golos_equipa_2, fase_torneio_id")
      .eq("torneio_id", id),
    supabase.from("regras_qualificacao_torneio").select("*").eq("torneio_id", id).order("ordem"),
  ]);

  const grupos = (fases || []).filter((f) => f.tipo === "grupo");
  const idsEliminatoria = new Set((fases || []).filter((f) => f.tipo === "eliminatoria").map((f) => f.id));
  const temEliminatoria = (jogos || []).some((j) => j.fase_torneio_id && idsEliminatoria.has(j.fase_torneio_id));

  return (
    <div className="max-w-6xl">
      <Link href={`/admin/torneios/${id}`} className="mb-4 inline-flex items-center text-clube">
        ← Voltar
      </Link>

      <h1 className="mb-2 text-3xl font-black tracking-tight">Qualificação do Torneio</h1>
      <p className="mb-6 text-suave">Veja a classificação dos grupos e quais equipas avançaram</p>

      <VisualizadorQualificacao
        torneioId={id}
        grupos={grupos}
        equipas={equipas || []}
        jogos={jogos || []}
        regras={(regras || []).map((r) => ({ ...r, posicoes: (r.posicoes as number[] | null) ?? [] }))}
        pontos={{ vitoria: torneio.vitoria_pontos ?? 3, empate: torneio.empate_pontos ?? 1, derrota: 0 }}
        temEliminatoria={temEliminatoria}
        classificacaoDireta={!!torneio.classificacao_direta}
        opcoesDireta={{
          terceiro: !!torneio.tem_terceiro_lugar,
          quinto: !!torneio.tem_quinto_lugar,
          setimo: !!torneio.tem_setimo_lugar,
        }}
      />
    </div>
  );
}
