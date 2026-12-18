import { sessaoStaffApi } from "@/lib/sessao";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calcularApuramentos, guardarApuramentos } from "@/lib/apuramentos";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const sessaoStaff = await sessaoStaffApi();
  if (!sessaoStaff) return NextResponse.json({ error: "Sem acesso" }, { status: 401 });

  try {
    const { id } = await params;
    const supabase = await createClient();

    const resultado = await calcularApuramentos(supabase, id);
    if ("erro" in resultado) return NextResponse.json({ error: resultado.erro }, { status: 400 });

    const erroGuardar = await guardarApuramentos(supabase, id, resultado.apuradas);
    if (erroGuardar) {
      console.error("Erro ao inserir apuramentos:", erroGuardar);
      return NextResponse.json({ error: "Erro ao aplicar qualificação" }, { status: 500 });
    }

    return NextResponse.json({ sucesso: true, equipasApuradas: resultado.apuradas.length });
  } catch (erro) {
    console.error("Erro na aplicação de qualificação:", erro);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
