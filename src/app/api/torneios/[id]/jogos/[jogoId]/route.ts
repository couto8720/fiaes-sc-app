import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

    let finalLocalId = local_id;

    // Se foi passado um local_id que é um string (nome do local), procurar ou criar
    if (local_id && typeof local_id === "string" && !local_id.match(/^[0-9a-f-]{36}$/i)) {
      // É um nome, não um UUID
      const { data: localExistente } = await supabase
        .from("locais")
        .select("id")
        .eq("nome", local_id)
        .single();

      if (localExistente) {
        finalLocalId = localExistente.id;
      } else {
        // Criar novo local
        const { data: novoLocal, error: erroInserirLocal } = await supabase
          .from("locais")
          .insert({ nome: local_id })
          .select("id")
          .single();

        if (erroInserirLocal || !novoLocal) {
          console.error("Erro ao criar local:", erroInserirLocal);
          finalLocalId = null;
        } else {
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
