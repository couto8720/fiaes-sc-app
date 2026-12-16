import type { Database } from "@/lib/supabase/database.types";
import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { classificarGrupo } from "@/lib/desempateTorneio";
import { cruzamentos5a8, type Disputa } from "@/lib/eliminatoria";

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

    // 1. Equipas apuradas para as meias-finais
    const { data: apuramentos, error: erroApuramentos } = await supabase
      .from("apuramentos_torneio")
      .select("id, equipa_id, equipa:equipa_id(id, nome)")
      .eq("torneio_id", id)
      .order("id");

    if (erroApuramentos) return erro(erroApuramentos.message);
    const apuradas = (apuramentos ?? []).map((a) => a.equipa).filter((e) => e !== null);
    if (apuradas.length < 4) return erro("É necessário ter 4 equipas apuradas para gerar a eliminatória");

    // 2. Classificação de cada grupo (para emparelhar as meias e para o 5.º-8.º lugar)
    const { data: grupos } = await supabase
      .from("fases_torneio")
      .select("id, nome, numero_grupo")
      .eq("torneio_id", id)
      .eq("tipo", "grupo")
      .order("numero_grupo")
      .order("nome");

    const pontos = {
      vitoria: torneio.vitoria_pontos ?? 3,
      empate: torneio.empate_pontos ?? 1,
      derrota: 0,
    };

    let classificacoes: { id: string; nome: string }[][] = [];
    let jogosGruposPorJogar = 0;
    if (grupos && grupos.length === 2) {
      const ids = grupos.map((g) => g.id);
      const [{ data: equipas }, { data: jogosGrupos }] = await Promise.all([
        supabase.from("equipas_torneio").select("id, nome, fase_torneio_id").in("fase_torneio_id", ids),
        supabase
          .from("jogos_torneio")
          .select("equipa_1_id, equipa_2_id, golos_equipa_1, golos_equipa_2, fase_torneio_id")
          .in("fase_torneio_id", ids),
      ]);
      jogosGruposPorJogar = (jogosGrupos ?? []).filter(
        (j) => j.golos_equipa_1 === null || j.golos_equipa_2 === null
      ).length;
      classificacoes = grupos.map((g) =>
        classificarGrupo(
          (equipas ?? []).filter((e) => e.fase_torneio_id === g.id),
          (jogosGrupos ?? []).filter((j) => j.fase_torneio_id === g.id),
          pontos
        )
      );
    }

    // 3. Meias-finais: 1.º A × 2.º B e 1.º B × 2.º A quando as apuradas são os 2 primeiros de 2 grupos;
    //    senão, a ordem das equipas apuradas (1.ª × 3.ª e 2.ª × 4.ª).
    const idsApuradas = new Set(apuradas.map((e) => e.id));
    const [a, b] = classificacoes;
    const doisPrimeiros =
      apuradas.length === 4 &&
      a?.length >= 2 &&
      b?.length >= 2 &&
      [a[0], a[1], b[0], b[1]].every((e) => idsApuradas.has(e.id));
    const meias: [string, string][] = doisPrimeiros
      ? [
          [a[0].id, b[1].id],
          [b[0].id, a[1].id],
        ]
      : [
          [apuradas[0].id, apuradas[2].id],
          [apuradas[1].id, apuradas[3].id],
        ];

    // 4. Cruzamentos do 5.º ao 8.º lugar (3.º A × 4.º B e 3.º B × 4.º A)
    let cruzamentos: [string, string][] = [];
    if (torneio.tem_quinto_lugar) {
      if (classificacoes.length !== 2) {
        return erro("O 5.º ao 8.º lugar precisa de exatamente 2 grupos (fases de grupo) no torneio");
      }
      if (jogosGruposPorJogar > 0) {
        return erro(`Há ${jogosGruposPorJogar} jogo(s) dos grupos sem resultado: a classificação dos grupos ainda não está fechada`);
      }
      try {
        cruzamentos = cruzamentos5a8(a, b);
      } catch (e) {
        return erro(e instanceof Error ? e.message : "Grupos sem equipas suficientes");
      }
      if (cruzamentos.flat().some((equipaId) => idsApuradas.has(equipaId))) {
        return erro("Há equipas apuradas para as meias-finais que também ficaram em 3.º ou 4.º do grupo: reveja as regras de qualificação");
      }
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

    const jogo = ([equipa1, equipa2]: [string, string], disputa: Disputa): NovoJogo => ({
      torneio_id: id,
      fase_torneio_id: faseNova.id,
      equipa_1_id: equipa1,
      equipa_2_id: equipa2,
      rodada: 1,
      disputa,
      golos_equipa_1: null,
      golos_equipa_2: null,
    });

    const jogos = [
      ...meias.map((p) => jogo(p, "meia_final")),
      ...cruzamentos.map((p) => jogo(p, "cruzamento_5_8")),
    ];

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
