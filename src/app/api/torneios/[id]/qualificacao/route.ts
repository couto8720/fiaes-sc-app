import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface Regra {
  id?: string;
  nome: string;
  descricao: string;
  tipo: "apuramento_direto" | "disputa" | "liga_secundaria" | "eliminatoria" | "melhores_terceiros";
  criterio: "posicao" | "melhores_terceiros" | "todos_de_posicao" | "manual";
  num_equipas: number;
  posicoes: number[];
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    console.log("🔵 POST /api/qualificacao - ID:", id);

    const supabase = await createClient();
    const body = await req.json();
    const { regras } = body as { regras: Regra[] };

    if (!regras || regras.length === 0) {
      console.log("🔴 Erro: Nenhuma regra fornecida");
      return NextResponse.json({ error: "Nenhuma regra fornecida" }, { status: 400 });
    }

    console.log("📋 Regras recebidas:", regras.length, regras.map(r => r.tipo));

    // Obter torneio
    const { data: torneio, error: erroTorneio } = await supabase
      .from("torneios")
      .select("*")
      .eq("id", id)
      .single();

    if (erroTorneio || !torneio) {
      console.log("🔴 Erro: Torneio não encontrado");
      return NextResponse.json({ error: "Torneio não encontrado" }, { status: 404 });
    }

    console.log("✅ Torneio encontrado:", torneio.nome);

    // Deletar regras antigas
    await supabase.from("regras_qualificacao_torneio").delete().eq("torneio_id", id);
    console.log("🗑️ Regras antigas deletadas");

    // Inserir novas regras
    for (let i = 0; i < regras.length; i++) {
      const regra = regras[i];
      const { error: erroInsert } = await supabase.from("regras_qualificacao_torneio").insert({
        torneio_id: id,
        nome: regra.nome,
        descricao: regra.descricao,
        tipo: regra.tipo,
        criterio: regra.criterio,
        num_equipas: regra.num_equipas,
        posicoes: regra.posicoes,
        ordem: i,
      });

      if (erroInsert) {
        console.error("🔴 Erro ao inserir regra:", erroInsert);
        return NextResponse.json({ error: `Erro ao guardar a regra "${regra.nome}"` }, { status: 500 });
      } else {
        console.log(`✅ Regra ${i + 1} inserida:`, regra.tipo);
      }
    }

    // As equipas apuradas e os jogos da eliminatória só se calculam depois dos grupos acabarem
    // (página Qualificação → "Gerar Jogos de Eliminação").
    return NextResponse.json({ success: true });
  } catch (erro) {
    console.error("Erro na API de qualificação:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
