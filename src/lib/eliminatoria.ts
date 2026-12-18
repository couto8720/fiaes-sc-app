// Regras da fase eliminatória dos torneios (sem acesso à base de dados, para se poder testar).
//
// Rodada 1: meias-finais (1.º A × 2.º B e 1.º B × 2.º A, ou a ordem das equipas apuradas) e,
//           com o 5.º-8.º lugar, os cruzamentos 3.º A × 4.º B e 3.º B × 4.º A.
// Rodada 2: final e 3.º/4.º (derrotados das meias); 5.º/6.º (vencedores dos cruzamentos)
//           e 7.º/8.º (derrotados dos cruzamentos).

export type Disputa = "meia_final" | "final" | "terceiro" | "cruzamento_5_8" | "quinto" | "setimo";

export const ROTULO_DISPUTA: Record<Disputa, string> = {
  meia_final: "Meia-final",
  final: "Final",
  terceiro: "3.º/4.º lugar",
  cruzamento_5_8: "Cruzamento 5.º-8.º",
  quinto: "5.º/6.º lugar",
  setimo: "7.º/8.º lugar",
};

export type JogoEliminatoria = {
  id: string;
  equipa_1_id: string | null;
  equipa_2_id: string | null;
  golos_equipa_1: number | null;
  golos_equipa_2: number | null;
  rodada: number | null;
  disputa?: string | null;
};

export type JogosIdentificados<J extends JogoEliminatoria> = {
  meias: J[];
  cruzamentos: J[];
  final?: J;
  terceiro?: J;
  quinto?: J;
  setimo?: J;
};

/** Separa os jogos da eliminatória pelo que cada um decide. Os jogos criados antes da coluna
 *  "disputa" (a null) seguem a regra antiga: rodada 1 = meias; rodada 2 = 3.º/4.º e depois a final. */
export function identificarJogos<J extends JogoEliminatoria>(jogos: J[]): JogosIdentificados<J> {
  const com = (d: Disputa) => jogos.filter((j) => j.disputa === d);
  const antigos = jogos.filter((j) => !j.disputa);
  const antigosR2 = antigos.filter((j) => j.rodada === 2);
  return {
    meias: [...com("meia_final"), ...antigos.filter((j) => j.rodada === 1)],
    cruzamentos: com("cruzamento_5_8"),
    final: com("final")[0] ?? (antigosR2.length >= 2 ? antigosR2[1] : undefined),
    terceiro: com("terceiro")[0] ?? (antigosR2.length >= 2 ? antigosR2[0] : undefined),
    quinto: com("quinto")[0],
    setimo: com("setimo")[0],
  };
}

export const temResultado = (j: JogoEliminatoria) => j.golos_equipa_1 !== null && j.golos_equipa_2 !== null;

/** Vencedor e derrotado de um jogo. null se ainda não tem resultado ou se está empatado
 *  (na eliminatória o resultado tem de ter um vencedor, por exemplo já com os penáltis). */
export function vencedorPerdedor(j: JogoEliminatoria): { vencedor: string; perdedor: string } | null {
  if (!temResultado(j) || !j.equipa_1_id || !j.equipa_2_id) return null;
  if (j.golos_equipa_1 === j.golos_equipa_2) return null;
  return j.golos_equipa_1! > j.golos_equipa_2!
    ? { vencedor: j.equipa_1_id, perdedor: j.equipa_2_id }
    : { vencedor: j.equipa_2_id, perdedor: j.equipa_1_id };
}

/** Jogos da rodada 2 a partir dos jogos da rodada 1: final e (se houver) 3.º/4.º com as meias-finais;
 *  5.º/6.º e (se houver) 7.º/8.º com os cruzamentos. Erro se algum jogo da rodada 1 não tiver vencedor. */
export function jogosRodada2(
  jogos: JogoEliminatoria[],
  opcoes: { terceiro: boolean; setimo: boolean },
): { equipa1: string; equipa2: string; disputa: Disputa }[] {
  const { meias, cruzamentos } = identificarJogos(jogos);
  if (meias.length !== 2) throw new Error("Meias-finais não encontradas");
  const decide = (lista: JogoEliminatoria[], nome: string) => {
    const res = lista.map(vencedorPerdedor);
    if (res.some((r) => r === null)) {
      throw new Error(
        `Há ${nome} sem resultado ou empatados. Na eliminatória o resultado tem de ter um vencedor (por exemplo, já com os penáltis).`
      );
    }
    return res as { vencedor: string; perdedor: string }[];
  };
  const m = decide(meias, "meias-finais");
  const novos: { equipa1: string; equipa2: string; disputa: Disputa }[] = [
    { equipa1: m[0].vencedor, equipa2: m[1].vencedor, disputa: "final" },
  ];
  if (opcoes.terceiro) novos.push({ equipa1: m[0].perdedor, equipa2: m[1].perdedor, disputa: "terceiro" });
  if (cruzamentos.length === 2) {
    const c = decide(cruzamentos, "cruzamentos do 5.º-8.º");
    novos.push({ equipa1: c[0].vencedor, equipa2: c[1].vencedor, disputa: "quinto" });
    if (opcoes.setimo) novos.push({ equipa1: c[0].perdedor, equipa2: c[1].perdedor, disputa: "setimo" });
  }
  return novos;
}

/** Cruzamentos do 5.º ao 8.º lugar a partir das classificações (já ordenadas) de 2 grupos. */
export function cruzamentos5a8(grupoA: { id: string }[], grupoB: { id: string }[]): [string, string][] {
  if (grupoA.length < 4 || grupoB.length < 4) {
    throw new Error("Para o 5.º ao 8.º lugar cada grupo precisa de pelo menos 4 equipas");
  }
  return [
    [grupoA[2].id, grupoB[3].id],
    [grupoB[2].id, grupoA[3].id],
  ];
}

/** Classificação final (1.º ao 8.º) com os jogos que já têm vencedor. Posições sem jogo decidido ficam de fora. */
export function classificacaoFinal(j: JogosIdentificados<JogoEliminatoria>): { posicao: number; equipaId: string }[] {
  const res: { posicao: number; equipaId: string }[] = [];
  const junta = (jogo: JogoEliminatoria | undefined, posicao: number) => {
    const vp = jogo && vencedorPerdedor(jogo);
    if (!vp) return;
    res.push({ posicao, equipaId: vp.vencedor }, { posicao: posicao + 1, equipaId: vp.perdedor });
  };
  junta(j.final, 1);
  junta(j.terceiro, 3);
  junta(j.quinto, 5);
  junta(j.setimo, 7);
  return res;
}
