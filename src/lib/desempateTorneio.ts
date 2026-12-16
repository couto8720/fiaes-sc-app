// Ordem da classificação dos grupos dos torneios.
// Com pontos iguais desempata por:
//   1. confronto direto (pontos só nos jogos entre as equipas empatadas)
//   2. diferença de golos (todos os jogos do grupo)
//   3. golos marcados (todos os jogos do grupo)
// Se continuarem empatadas, fica a ordem alfabética do nome, para a tabela não mudar entre cargas.

export type JogoParaDesempate = {
  equipa_1_id: string | null;
  equipa_2_id: string | null;
  golos_equipa_1: number | null;
  golos_equipa_2: number | null;
};

export type LinhaClassificacao = {
  id: string;
  nome?: string | null;
  pontos: number;
  gm: number;
  gs: number;
};

export type PontosPorResultado = { vitoria: number; empate: number; derrota: number };

const PONTOS_PADRAO: PontosPorResultado = { vitoria: 3, empate: 1, derrota: 0 };

/** Pontos de cada equipa contando só os jogos (com resultado) entre as equipas dadas. */
function pontosConfrontoDireto(ids: Set<string>, jogos: JogoParaDesempate[], pontos: PontosPorResultado) {
  const total = new Map<string, number>([...ids].map((id) => [id, 0]));
  for (const j of jogos) {
    if (!j.equipa_1_id || !j.equipa_2_id) continue;
    if (!ids.has(j.equipa_1_id) || !ids.has(j.equipa_2_id)) continue;
    if (j.golos_equipa_1 === null || j.golos_equipa_2 === null) continue;
    const [p1, p2] =
      j.golos_equipa_1 > j.golos_equipa_2
        ? [pontos.vitoria, pontos.derrota]
        : j.golos_equipa_1 < j.golos_equipa_2
          ? [pontos.derrota, pontos.vitoria]
          : [pontos.empate, pontos.empate];
    total.set(j.equipa_1_id, total.get(j.equipa_1_id)! + p1);
    total.set(j.equipa_2_id, total.get(j.equipa_2_id)! + p2);
  }
  return total;
}

function porDgGmNome<T extends LinhaClassificacao>(a: T, b: T) {
  const dg = b.gm - b.gs - (a.gm - a.gs);
  if (dg !== 0) return dg;
  if (b.gm !== a.gm) return b.gm - a.gm;
  return (a.nome ?? "").localeCompare(b.nome ?? "");
}

/** Agrupa linhas consecutivas (já ordenadas) com o mesmo valor. */
function blocos<T>(linhas: T[], valor: (l: T) => number): T[][] {
  const res: T[][] = [];
  for (const l of linhas) {
    const ultimo = res[res.length - 1];
    if (ultimo && valor(ultimo[0]) === valor(l)) ultimo.push(l);
    else res.push([l]);
  }
  return res;
}

/** Ordena equipas empatadas em pontos. Se o confronto direto separar parte delas, volta a ser
 *  aplicado (só com os jogos entre essas) às que continuarem empatadas. */
function desempatar<T extends LinhaClassificacao>(
  empatadas: T[],
  jogos: JogoParaDesempate[],
  pontos: PontosPorResultado,
): T[] {
  if (empatadas.length < 2) return empatadas;
  const cd = pontosConfrontoDireto(new Set(empatadas.map((l) => l.id)), jogos, pontos);
  const ordenadas = [...empatadas].sort((a, b) => cd.get(b.id)! - cd.get(a.id)!);
  const grupos = blocos(ordenadas, (l) => cd.get(l.id)!);
  // O confronto direto não separou ninguém: passa aos critérios seguintes.
  if (grupos.length === 1) return [...empatadas].sort(porDgGmNome);
  return grupos.flatMap((g) => desempatar(g, jogos, pontos));
}

/** Calcula pontos e golos de cada equipa (só jogos com resultado entre equipas da lista) e ordena. */
export function classificarGrupo<E extends { id: string; nome?: string | null }>(
  equipas: E[],
  jogos: JogoParaDesempate[],
  pontos: PontosPorResultado = PONTOS_PADRAO,
): (E & { pontos: number; gm: number; gs: number })[] {
  const linhas = equipas.map((e) => ({ ...e, pontos: 0, gm: 0, gs: 0 }));
  const de = new Map(linhas.map((l) => [l.id, l]));
  const doGrupo = jogos.filter(
    (j) => j.equipa_1_id && j.equipa_2_id && de.has(j.equipa_1_id) && de.has(j.equipa_2_id),
  );
  for (const j of doGrupo) {
    if (j.golos_equipa_1 === null || j.golos_equipa_2 === null) continue;
    const a = de.get(j.equipa_1_id!)!;
    const b = de.get(j.equipa_2_id!)!;
    a.gm += j.golos_equipa_1; a.gs += j.golos_equipa_2;
    b.gm += j.golos_equipa_2; b.gs += j.golos_equipa_1;
    if (j.golos_equipa_1 > j.golos_equipa_2) { a.pontos += pontos.vitoria; b.pontos += pontos.derrota; }
    else if (j.golos_equipa_1 < j.golos_equipa_2) { b.pontos += pontos.vitoria; a.pontos += pontos.derrota; }
    else { a.pontos += pontos.empate; b.pontos += pontos.empate; }
  }
  return ordenarClassificacao(linhas, doGrupo, pontos);
}

/** Devolve uma cópia das linhas ordenada pelos critérios de classificação dos torneios. */
export function ordenarClassificacao<T extends LinhaClassificacao>(
  linhas: T[],
  jogos: JogoParaDesempate[],
  pontos: PontosPorResultado = PONTOS_PADRAO,
): T[] {
  const porPontos = [...linhas].sort((a, b) => b.pontos - a.pontos);
  return blocos(porPontos, (l) => l.pontos).flatMap((g) => desempatar(g, jogos, pontos));
}
