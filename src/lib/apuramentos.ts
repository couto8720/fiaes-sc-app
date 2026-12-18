// Lê da base de dados o que é preciso para apurar as equipas dos grupos e guarda os apuramentos.
import type { createClient } from "@/lib/supabase/server";
import { apurarEquipas, jogosPorJogar, type Apurada } from "@/lib/qualificacao";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export type ResultadoApuramento =
  | { erro: string }
  | {
      apuradas: Apurada[];
      grupos: { id: string; nome: string }[];
      equipas: { id: string; nome: string; fase_torneio_id: string | null }[];
      jogos: {
        equipa_1_id: string | null;
        equipa_2_id: string | null;
        golos_equipa_1: number | null;
        golos_equipa_2: number | null;
        fase_torneio_id: string | null;
      }[];
      pontos: { vitoria: number; empate: number; derrota: number };
    };

export type DadosGrupos = Exclude<ResultadoApuramento, { erro: string }>;

/** Lê os grupos (fases de grupo por ordem), as suas equipas e jogos e os pontos do torneio.
 *  Dá erro se não houver grupos ou se faltarem resultados de jogos dos grupos. */
export async function lerGrupos(
  supabase: Cliente,
  torneioId: string,
): Promise<{ erro: string } | Omit<DadosGrupos, "apuradas">> {
  const [{ data: torneio }, { data: grupos }] = await Promise.all([
    supabase.from("torneios").select("vitoria_pontos, empate_pontos").eq("id", torneioId).single(),
    supabase
      .from("fases_torneio")
      .select("id, nome, numero_grupo")
      .eq("torneio_id", torneioId)
      .eq("tipo", "grupo")
      .order("numero_grupo")
      .order("nome"),
  ]);
  if (!torneio) return { erro: "Torneio não encontrado" };
  if (!grupos || grupos.length === 0) return { erro: "Nenhuma fase de grupos encontrada" };

  const ids = grupos.map((g) => g.id);
  const [{ data: equipas }, { data: jogos }] = await Promise.all([
    supabase.from("equipas_torneio").select("id, nome, fase_torneio_id").in("fase_torneio_id", ids),
    supabase
      .from("jogos_torneio")
      .select("equipa_1_id, equipa_2_id, golos_equipa_1, golos_equipa_2, fase_torneio_id")
      .in("fase_torneio_id", ids),
  ]);

  const faltam = jogosPorJogar(grupos, jogos ?? []);
  if (faltam > 0) {
    return { erro: `Há ${faltam} jogo(s) dos grupos sem resultado: a classificação dos grupos ainda não está fechada` };
  }

  return {
    grupos,
    equipas: equipas ?? [],
    jogos: jogos ?? [],
    pontos: { vitoria: torneio.vitoria_pontos ?? 3, empate: torneio.empate_pontos ?? 1, derrota: 0 },
  };
}

/** Classifica cada grupo (só com os seus jogos) e aplica as regras de qualificação.
 *  Dá erro se faltarem regras, grupos ou resultados de jogos dos grupos. */
export async function calcularApuramentos(supabase: Cliente, torneioId: string): Promise<ResultadoApuramento> {
  const { data: regras } = await supabase
    .from("regras_qualificacao_torneio")
    .select("*")
    .eq("torneio_id", torneioId)
    .order("ordem");
  if (!regras || regras.length === 0) return { erro: "Nenhuma regra de qualificação configurada" };

  const dados = await lerGrupos(supabase, torneioId);
  if ("erro" in dados) return dados;

  const apuradas = apurarEquipas(
    dados.grupos,
    dados.equipas,
    dados.jogos,
    regras.map((r) => ({ ...r, posicoes: (r.posicoes as number[] | null) ?? [] })),
    dados.pontos,
  );
  if (apuradas.length === 0) {
    return { erro: "Nenhuma equipa apurada: as regras têm de ser do tipo apuramento direto ou eliminatória, por posição" };
  }

  return { ...dados, apuradas };
}

/** Substitui os apuramentos do torneio. Devolve o erro, se houver. */
export async function guardarApuramentos(supabase: Cliente, torneioId: string, apuradas: Apurada[]) {
  const { error: erroApagar } = await supabase.from("apuramentos_torneio").delete().eq("torneio_id", torneioId);
  if (erroApagar) return erroApagar;
  const { error } = await supabase
    .from("apuramentos_torneio")
    .insert(apuradas.map((a) => ({ torneio_id: torneioId, equipa_id: a.equipaId, regra_id: a.regraId })));
  return error;
}
