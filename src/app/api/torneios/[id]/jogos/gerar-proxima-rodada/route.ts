import type { Database } from "@/lib/supabase/database.types";
import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jogosRodada2, ROTULO_DISPUTA, type Disputa } from "@/lib/eliminatoria";

type NovoJogo = Database["public"]["Tables"]["jogos_torneio"]["Insert"];

const erro = (mensagem: string, status = 400) => NextResponse.json({ error: mensagem }, { status });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data: torneio } = await supabase.from("torneios").select("*").eq("id", id).single();
    if (!torneio) return erro("Torneio não encontrado", 404);

    // 1. Fase de eliminação e os seus jogos
    const { data: fase } = await supabase
      .from("fases_torneio")
      .select("id")
      .eq("torneio_id", id)
      .eq("tipo", "eliminatoria")
      .single();

    if (!fase) return erro("Fase de eliminação não encontrada");

    const { data: jogos } = await supabase
      .from("jogos_torneio")
      .select("id, equipa_1_id, equipa_2_id, golos_equipa_1, golos_equipa_2, rodada, disputa")
      .eq("torneio_id", id)
      .eq("fase_torneio_id", fase.id)
      .order("criado_em");

    if ((jogos ?? []).some((j) => j.rodada === 2)) return erro("Os jogos da rodada 2 já existem");

    // 2. Final e 3.º/4.º (meias-finais); 5.º/6.º e 7.º/8.º (cruzamentos, se houver)
    let pares: ReturnType<typeof jogosRodada2>;
    try {
      pares = jogosRodada2(jogos ?? [], {
        terceiro: !!torneio.tem_terceiro_lugar,
        setimo: !!torneio.tem_setimo_lugar,
      });
    } catch (e) {
      return erro(e instanceof Error ? e.message : "Resultados em falta");
    }

    // 3. Jogos da rodada 2
    const novos: NovoJogo[] = pares.map((p) => ({
      torneio_id: id,
      fase_torneio_id: fase.id,
      equipa_1_id: p.equipa1,
      equipa_2_id: p.equipa2,
      rodada: 2,
      disputa: p.disputa,
      golos_equipa_1: null,
      golos_equipa_2: null,
    }));

    const { error: erroJogos } = await supabase.from("jogos_torneio").insert(novos);
    if (erroJogos) {
      console.error("Erro ao inserir jogos da rodada 2:", erroJogos);
      return erro(erroJogos.message || "Erro ao criar jogos da rodada 2", 500);
    }

    const nomes = novos.map((n) => ROTULO_DISPUTA[n.disputa as Disputa]).join(", ");
    return NextResponse.json({
      sucesso: true,
      mensagem: `Jogos criados: ${nomes}`,
      jogos: novos.length,
    });
  } catch (e) {
    console.error("Erro na geração de próxima rodada:", e);
    return erro("Erro interno", 500);
  }
}
