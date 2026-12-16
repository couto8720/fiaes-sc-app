import type { Database } from "@/lib/supabase/database.types";
import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { identificarJogos, vencedorPerdedor, ROTULO_DISPUTA, type Disputa } from "@/lib/eliminatoria";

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

    const { meias, cruzamentos } = identificarJogos(jogos ?? []);

    // 2. Vencedores e derrotados da rodada 1 (meias-finais e, se houver, cruzamentos do 5.º-8.º)
    if (meias.length !== 2) return erro("Meias-finais não encontradas");
    const decide = (lista: typeof meias, nome: string) => {
      const res = lista.map(vencedorPerdedor);
      if (res.some((r) => r === null)) {
        throw new Error(
          `Há ${nome} sem resultado ou empatados. Na eliminatória o resultado tem de ter um vencedor (por exemplo, já com os penáltis).`
        );
      }
      return res as { vencedor: string; perdedor: string }[];
    };

    let resMeias: { vencedor: string; perdedor: string }[];
    let resCruzamentos: { vencedor: string; perdedor: string }[] = [];
    try {
      resMeias = decide(meias, "meias-finais");
      if (cruzamentos.length === 2) resCruzamentos = decide(cruzamentos, "cruzamentos do 5.º-8.º");
    } catch (e) {
      return erro(e instanceof Error ? e.message : "Resultados em falta");
    }

    // 3. Jogos da rodada 2
    const jogo = (equipa1: string, equipa2: string, disputa: Disputa): NovoJogo => ({
      torneio_id: id,
      fase_torneio_id: fase.id,
      equipa_1_id: equipa1,
      equipa_2_id: equipa2,
      rodada: 2,
      disputa,
      golos_equipa_1: null,
      golos_equipa_2: null,
    });

    const novos: NovoJogo[] = [jogo(resMeias[0].vencedor, resMeias[1].vencedor, "final")];
    if (torneio.tem_terceiro_lugar) {
      novos.push(jogo(resMeias[0].perdedor, resMeias[1].perdedor, "terceiro"));
    }
    if (resCruzamentos.length === 2) {
      novos.push(jogo(resCruzamentos[0].vencedor, resCruzamentos[1].vencedor, "quinto"));
      if (torneio.tem_setimo_lugar) {
        novos.push(jogo(resCruzamentos[0].perdedor, resCruzamentos[1].perdedor, "setimo"));
      }
    }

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
