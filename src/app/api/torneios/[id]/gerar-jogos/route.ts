import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { todosContraTodos } from "@/lib/todosContraTodos";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    const supabase = await createClient();
    const body = await req.json();

    const { fase_torneio_id } = body;

    if (!fase_torneio_id) {
      return NextResponse.json({ error: "fase_torneio_id é obrigatório" }, { status: 400 });
    }

    // Buscar todas as equipas da fase
    const { data: equipas, error: erroEquipas } = await supabase
      .from("equipas_torneio")
      .select("id, nome")
      .eq("torneio_id", id)
      .eq("fase_torneio_id", fase_torneio_id)
      .order("nome");

    if (erroEquipas || !equipas || equipas.length === 0) {
      return NextResponse.json(
        { error: "Sem equipas para gerar jogos" },
        { status: 400 }
      );
    }

    // Apagar jogos antigos da fase
    await supabase
      .from("jogos_torneio")
      .delete()
      .eq("fase_torneio_id", fase_torneio_id);

    // Cada equipa joga uma vez com cada adversária do grupo; com número ímpar de equipas,
    // em cada rodada uma folga (ex.: 3 equipas → 3 rodadas de 1 jogo).
    const jogos = todosContraTodos(equipas).map((j) => ({
      torneio_id: id,
      fase_torneio_id: fase_torneio_id,
      equipa_1_id: j.equipa1.id,
      equipa_2_id: j.equipa2.id,
      estado: "agendado" as const,
      rodada: j.rodada,
    }));

    if (jogos.length === 0) {
      return NextResponse.json(
        { error: "Erro ao gerar jogos" },
        { status: 400 }
      );
    }

    console.log("Tentando inserir", jogos.length, "jogos:", JSON.stringify(jogos.slice(0, 2)));

    // Inserir jogos
    const { data: jogosInseridos, error: erroInserir } = await supabase
      .from("jogos_torneio")
      .insert(jogos)
      .select();

    if (erroInserir) {
      console.error("Erro ao inserir jogos:", erroInserir);
      return NextResponse.json(
        { error: "Erro ao gerar jogos", details: erroInserir.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      sucesso: true,
      jogos_criados: jogosInseridos?.length || 0,
      jogos: jogosInseridos,
    });
  } catch (erro) {
    console.error("Erro na API de gerar jogos:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
