import type { Database } from "@/lib/supabase/database.types";
import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { classificarGrupo } from "@/lib/desempateTorneio";
import { cruzamentos5a8, jogosClassificacaoDireta, type Disputa } from "@/lib/eliminatoria";
import { emparelharMeias } from "@/lib/qualificacao";
import { calcularApuramentos, guardarApuramentos, lerGrupos } from "@/lib/apuramentos";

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

    // Rodada 1 a criar: na classificação direta, 1.º × 1.º, 2.º × 2.º, ...; senão meias-finais e cruzamentos.
    let novos: { equipa1: string; equipa2: string; disputa: Disputa }[];

    if (torneio.classificacao_direta) {
      const dados = await lerGrupos(supabase, id);
      if ("erro" in dados) return erro(dados.erro);
      if (dados.grupos.length !== 2) {
        return erro("A classificação direta precisa de exatamente 2 grupos (fases de grupo) no torneio");
      }
      const [a, b] = dados.grupos.map((g) =>
        classificarGrupo(
          dados.equipas.filter((e) => e.fase_torneio_id === g.id),
          dados.jogos.filter((j) => j.fase_torneio_id === g.id),
          dados.pontos
        )
      );
      try {
        novos = jogosClassificacaoDireta(a, b, {
          terceiro: !!torneio.tem_terceiro_lugar,
          quinto: !!torneio.tem_quinto_lugar,
          setimo: !!torneio.tem_setimo_lugar,
        });
      } catch (e) {
        return erro(e instanceof Error ? e.message : "Grupos inválidos");
      }
      // Sem meias-finais não há equipas "apuradas".
      await supabase.from("apuramentos_torneio").delete().eq("torneio_id", id);
    } else {
      // 1. Classificação dos grupos e equipas apuradas pelas regras (1.º A, 1.º B, 2.º A, 2.º B, ...)
      const resultado = await calcularApuramentos(supabase, id);
      if ("erro" in resultado) return erro(resultado.erro);
      const { apuradas, grupos, equipas, jogos: jogosGrupos, pontos } = resultado;

      // 2. Meias-finais: 1.ª × 4.ª e 2.ª × 3.ª (com 2 grupos: 1.º A × 2.º B e 1.º B × 2.º A)
      let meias: [string, string][];
      try {
        meias = emparelharMeias(apuradas);
      } catch (e) {
        return erro(e instanceof Error ? e.message : "Equipas apuradas inválidas");
      }
      const idsApuradas = new Set(apuradas.map((a) => a.equipaId));

      // 3. Cruzamentos do 5.º ao 8.º lugar (3.º A × 4.º B e 3.º B × 4.º A)
      let cruzamentos: [string, string][] = [];
      if (torneio.tem_quinto_lugar) {
        if (grupos.length !== 2) {
          return erro("O 5.º ao 8.º lugar precisa de exatamente 2 grupos (fases de grupo) no torneio");
        }
        const [a, b] = grupos.map((g) =>
          classificarGrupo(
            equipas.filter((e) => e.fase_torneio_id === g.id),
            jogosGrupos.filter((j) => j.fase_torneio_id === g.id),
            pontos
          )
        );
        try {
          cruzamentos = cruzamentos5a8(a, b);
        } catch (e) {
          return erro(e instanceof Error ? e.message : "Grupos sem equipas suficientes");
        }
        if (cruzamentos.flat().some((equipaId) => idsApuradas.has(equipaId))) {
          return erro("Há equipas apuradas para as meias-finais que também ficaram em 3.º ou 4.º do grupo: reveja as regras de qualificação");
        }
      }

      // 4. Guardar as equipas apuradas
      const erroGuardar = await guardarApuramentos(supabase, id, apuradas);
      if (erroGuardar) return erro(erroGuardar.message, 500);

      novos = [
        ...meias.map(([equipa1, equipa2]) => ({ equipa1, equipa2, disputa: "meia_final" as Disputa })),
        ...cruzamentos.map(([equipa1, equipa2]) => ({ equipa1, equipa2, disputa: "cruzamento_5_8" as Disputa })),
      ];
    }

    // 5. Apagar a fase eliminatória anterior (e os seus jogos)
    const { data: fasesExistentes } = await supabase
      .from("fases_torneio")
      .select("id")
      .eq("torneio_id", id)
      .eq("tipo", "eliminatoria");

    for (const fase of fasesExistentes ?? []) {
      await supabase.from("jogos_torneio").delete().eq("fase_torneio_id", fase.id);
      await supabase.from("fases_torneio").delete().eq("id", fase.id);
    }

    // 6. Criar a fase e os jogos da rodada 1
    const { data: faseNova, error: erroFase } = await supabase
      .from("fases_torneio")
      .insert({ torneio_id: id, nome: "Eliminatória", tipo: "eliminatoria", numero_grupo: null })
      .select()
      .single();

    if (erroFase || !faseNova) return erro(erroFase?.message || "Erro ao criar fase de eliminação", 500);

    const jogos: NovoJogo[] = novos.map((p) => ({
      torneio_id: id,
      fase_torneio_id: faseNova.id,
      equipa_1_id: p.equipa1,
      equipa_2_id: p.equipa2,
      rodada: 1,
      disputa: p.disputa,
      golos_equipa_1: null,
      golos_equipa_2: null,
    }));

    const { data: jogosInseridos, error: erroJogos } = await supabase
      .from("jogos_torneio")
      .insert(jogos)
      .select();

    if (erroJogos || !jogosInseridos || jogosInseridos.length === 0) {
      console.error("Erro ao inserir jogos de eliminação:", erroJogos);
      return erro(erroJogos?.message || "Erro ao criar jogos de eliminação", 500);
    }

    return NextResponse.json({
      sucesso: true,
      mensagem: "Fase de eliminação criada com sucesso",
      faseId: faseNova.id,
      jogos: jogosInseridos.length,
    });
  } catch (e) {
    console.error("Erro na geração de eliminatória:", e);
    return erro("Erro interno", 500);
  }
}
