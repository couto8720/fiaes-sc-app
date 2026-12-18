import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validarPenaltis } from "@/lib/eliminatoria";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; jogoId: string }> }
) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id, jogoId } = await params;
    const supabase = await createClient();
    const body = await req.json();

    const { golos_equipa_1, golos_equipa_2, estado, data_hora, local_id, equipa_1_id, equipa_2_id } = body;

    // Penáltis: só num empate (desempate da eliminatória); noutro resultado ficam vazios.
    // Um ecrã que não envia penáltis e grava um empate deixa ficar os que já estavam.
    const enviouPenaltis = "penaltis_equipa_1" in body || "penaltis_equipa_2" in body;
    const empate = golos_equipa_1 != null && golos_equipa_1 === golos_equipa_2;
    let penaltis: Partial<ReturnType<typeof validarPenaltis>> = {};
    try {
      if (enviouPenaltis || !empate) penaltis = validarPenaltis(
        golos_equipa_1 ?? null,
        golos_equipa_2 ?? null,
        body.penaltis_equipa_1,
        body.penaltis_equipa_2,
      );
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Penáltis inválidos" }, { status: 400 });
    }

    // Troca das equipas do jogo (opcional): têm de ser 2 equipas diferentes deste torneio.
    const equipas: { equipa_1_id?: string; equipa_2_id?: string } = {};
    if (equipa_1_id !== undefined || equipa_2_id !== undefined) {
      if (typeof equipa_1_id !== "string" || typeof equipa_2_id !== "string" || !equipa_1_id || !equipa_2_id) {
        return NextResponse.json({ error: "Escolha as duas equipas do jogo" }, { status: 400 });
      }
      if (equipa_1_id === equipa_2_id) {
        return NextResponse.json({ error: "Uma equipa não pode jogar contra si própria" }, { status: 400 });
      }
      const { data: doTorneio } = await supabase
        .from("equipas_torneio")
        .select("id")
        .eq("torneio_id", id)
        .in("id", [equipa_1_id, equipa_2_id]);
      if ((doTorneio ?? []).length !== 2) {
        return NextResponse.json({ error: "As equipas escolhidas não pertencem a este torneio" }, { status: 400 });
      }
      equipas.equipa_1_id = equipa_1_id;
      equipas.equipa_2_id = equipa_2_id;
    }

    // O campo pode vir como id de um local ou como nome escrito (ex.: "Campo 1A" num campo dividido
    // para futebol de 7). Pelo nome, usa o local que já existe ou cria um novo.
    let finalLocalId: string | null = null;
    if (typeof local_id === "string" && local_id.trim()) {
      const valor = local_id.trim();
      if (/^[0-9a-f-]{36}$/i.test(valor)) {
        finalLocalId = valor;
      } else {
        if (valor.length > 40) {
          return NextResponse.json({ error: "O nome do campo tem no máximo 40 caracteres" }, { status: 400 });
        }
        const { data: localExistente } = await supabase
          .from("locais")
          .select("id")
          .eq("nome", valor)
          .limit(1)
          .maybeSingle();

        if (localExistente) {
          finalLocalId = localExistente.id;
        } else {
          const { data: novoLocal, error: erroInserirLocal } = await supabase
            .from("locais")
            .insert({ nome: valor })
            .select("id")
            .single();
          if (erroInserirLocal || !novoLocal) {
            console.error("Erro ao criar local:", erroInserirLocal);
            return NextResponse.json({ error: "Não foi possível guardar o campo" }, { status: 500 });
          }
          finalLocalId = novoLocal.id;
        }
      }
    }

    const { error: erroAtualizar } = await supabase
      .from("jogos_torneio")
      .update({
        ...equipas,
        golos_equipa_1,
        golos_equipa_2,
        ...penaltis,
        data_hora,
        local_id: finalLocalId || null,
        estado: estado || "final",
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", jogoId)
      .eq("torneio_id", id);

    if (erroAtualizar) {
      console.error("Erro ao atualizar jogo:", erroAtualizar);
      return NextResponse.json(
        { error: "Erro ao atualizar jogo" },
        { status: 500 }
      );
    }

    return NextResponse.json({ sucesso: true });
  } catch (erro) {
    console.error("Erro na API de atualizar jogo:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
