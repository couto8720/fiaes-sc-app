// Passagem da fase de grupos para a eliminatória (sem acesso à base de dados, para se poder testar).

import { classificarGrupo, type JogoParaDesempate, type PontosPorResultado } from "./desempateTorneio.ts";

/** Tipos de regra cujas equipas seguem para a eliminatória. As outras (liga secundária, disputa)
 *  não entram nas meias-finais. */
export const TIPOS_PARA_ELIMINATORIA = ["eliminatoria", "apuramento_direto", "melhores_terceiros"];

type Grupo = { id: string };
type Equipa = { id: string; nome?: string | null; fase_torneio_id: string | null };
type Jogo = JogoParaDesempate & { fase_torneio_id: string | null };
type Regra = { id: string; tipo: string; num_equipas: number; posicoes: number[] | null };

export type Apurada = { equipaId: string; regraId: string; grupoId: string; posicao: number };

/** Jogos dos grupos que ainda não têm resultado. */
export function jogosPorJogar(grupos: Grupo[], jogos: Jogo[]) {
  const ids = new Set(grupos.map((g) => g.id));
  return jogos.filter(
    (j) => j.fase_torneio_id && ids.has(j.fase_torneio_id) && (j.golos_equipa_1 === null || j.golos_equipa_2 === null),
  ).length;
}

/** Equipas apuradas pelas regras, por ordem: primeiro todos os 1.º (grupo A, B, ...), depois os 2.º, etc.
 *  Cada grupo é classificado só com os seus jogos e os pontos do torneio. */
export function apurarEquipas(
  grupos: Grupo[],
  equipas: Equipa[],
  jogos: Jogo[],
  regras: Regra[],
  pontos?: PontosPorResultado,
): Apurada[] {
  const res: Apurada[] = [];
  const ja = new Set<string>();
  grupos.forEach((g) => {
    const classificacao = classificarGrupo(
      equipas.filter((e) => e.fase_torneio_id === g.id),
      jogos.filter((j) => j.fase_torneio_id === g.id),
      pontos,
    );
    for (const regra of regras) {
      if (!TIPOS_PARA_ELIMINATORIA.includes(regra.tipo)) continue;
      const posicoes = [...new Set(regra.posicoes ?? [])].sort((a, b) => a - b).slice(0, regra.num_equipas || undefined);
      for (const posicao of posicoes) {
        const equipa = classificacao[posicao - 1];
        if (!equipa || ja.has(equipa.id)) continue;
        ja.add(equipa.id);
        res.push({ equipaId: equipa.id, regraId: regra.id, grupoId: g.id, posicao });
      }
    }
  });
  const ordemGrupo = new Map(grupos.map((g, i) => [g.id, i]));
  return res.sort((a, b) => a.posicao - b.posicao || ordemGrupo.get(a.grupoId)! - ordemGrupo.get(b.grupoId)!);
}

/** Meias-finais a partir das 4 apuradas (pela ordem de apurarEquipas): 1.ª × 4.ª e 2.ª × 3.ª.
 *  Com os 2 primeiros de 2 grupos (1.º A, 1.º B, 2.º A, 2.º B) dá 1.º A × 2.º B e 1.º B × 2.º A. */
export function emparelharMeias(apuradas: Apurada[]): [string, string][] {
  if (apuradas.length !== 4) {
    throw new Error(`A eliminatória precisa de exatamente 4 equipas apuradas (as regras dão ${apuradas.length})`);
  }
  const [p1, p2, p3, p4] = apuradas;
  return [
    [p1.equipaId, p4.equipaId],
    [p2.equipaId, p3.equipaId],
  ];
}
