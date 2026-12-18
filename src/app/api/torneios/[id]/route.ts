import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    const supabase = await createClient();
    const body = await req.json();

    const { nome, descricao, formato, num_grupos, equipas_por_grupo, avancar_por_grupo, classificacao_direta, tem_terceiro_lugar, tem_quinto_lugar, tem_setimo_lugar, vitoria_pontos, empate_pontos, estado } = body;

    const direta = formato === "grupos_eliminatoria" && Boolean(classificacao_direta);

    // Validar
    if (!nome || !formato) {
      return NextResponse.json({ error: "Dados obrigatórios faltam" }, { status: 400 });
    }

    // Atualizar torneio
    const { error: erroAtualizacao } = await supabase
      .from("torneios")
      .update({
        nome,
        descricao,
        formato,
        num_grupos,
        equipas_por_grupo,
        avancar_por_grupo,
        classificacao_direta: direta,
        tem_terceiro_lugar: Boolean(tem_terceiro_lugar),
        tem_quinto_lugar: Boolean(tem_quinto_lugar),
        // Com meias-finais, o 7.º/8.º sai dos cruzamentos do 5.º-8.º: sem eles não há jogo.
        // Sem meias-finais (classificação direta) é o 4.º A × 4.º B, independente do 5.º/6.º.
        tem_setimo_lugar: (direta || Boolean(tem_quinto_lugar)) && Boolean(tem_setimo_lugar),
        vitoria_pontos,
        empate_pontos,
        estado,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", id);

    if (erroAtualizacao) {
      console.error("Erro ao atualizar torneio:", erroAtualizacao);
      return NextResponse.json({ error: "Erro ao atualizar torneio" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (erro) {
    console.error("Erro na API de torneios:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    const supabase = await createClient();

    // Deletar todas as fases associadas (cascade deleta jogos automaticamente)
    await supabase
      .from("fases_torneio")
      .delete()
      .eq("torneio_id", id);

    // Deletar todas as equipas
    await supabase
      .from("equipas_torneio")
      .delete()
      .eq("torneio_id", id);

    // Deletar todos os apuramentos
    await supabase
      .from("apuramentos_torneio")
      .delete()
      .eq("torneio_id", id);

    // Deletar o torneio
    const { error } = await supabase.from("torneios").delete().eq("id", id);

    if (error) {
      console.error("Erro ao deletar torneio:", error);
      return NextResponse.json({ error: "Erro ao deletar torneio" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (erro) {
    console.error("Erro na API de torneios:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
