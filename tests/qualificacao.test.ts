import { test } from "node:test";
import assert from "node:assert/strict";
import { apurarEquipas, emparelharMeias, jogosPorJogar } from "../src/lib/qualificacao.ts";
import {
  classificacaoFinal,
  cruzamentos5a8,
  identificarJogos,
  jogosRodada2,
  type JogoEliminatoria,
} from "../src/lib/eliminatoria.ts";
import { classificarGrupo } from "../src/lib/desempateTorneio.ts";

// Os dados do torneio de teste "sub-7": grupo A (A, B, C, D) e grupo B (F, J, L, M).
const grupos = [{ id: "GA" }, { id: "GB" }];
const equipas = [
  ..."ABCD".split("").map((n) => ({ id: n, nome: n, fase_torneio_id: "GA" })),
  ..."FJLM".split("").map((n) => ({ id: n, nome: n, fase_torneio_id: "GB" })),
];
const j = (fase: string, a: string, ga: number | null, gb: number | null, b: string) => ({
  fase_torneio_id: fase,
  equipa_1_id: a,
  equipa_2_id: b,
  golos_equipa_1: ga,
  golos_equipa_2: gb,
});
const jogosGrupos = [
  j("GA", "A", 1, 0, "D"),
  j("GA", "B", 2, 2, "C"),
  j("GA", "A", 0, 2, "C"),
  j("GA", "D", 2, 3, "B"),
  j("GA", "A", 0, 2, "B"),
  j("GA", "C", 0, 0, "D"),
  j("GB", "F", 1, 1, "M"),
  j("GB", "J", 2, 1, "L"),
  j("GB", "F", 2, 2, "L"),
  j("GB", "M", 3, 1, "J"),
  j("GB", "F", 1, 2, "J"),
  j("GB", "L", 1, 1, "M"),
];
const regra = { id: "R", tipo: "apuramento_direto", num_equipas: 2, posicoes: [1, 2] };

test("apura os 2 primeiros de cada grupo, por ordem 1.º A, 1.º B, 2.º A, 2.º B", () => {
  const apuradas = apurarEquipas(grupos, equipas, jogosGrupos, [regra]);
  assert.deepEqual(
    apuradas.map((a) => `${a.equipaId}:${a.posicao}`),
    ["B:1", "J:1", "C:2", "M:2"],
  );
});

test("meias-finais: 1.º A × 2.º B e 1.º B × 2.º A", () => {
  const meias = emparelharMeias(apurarEquipas(grupos, equipas, jogosGrupos, [regra]));
  assert.deepEqual(meias, [
    ["B", "M"],
    ["J", "C"],
  ]);
});

test("jogos da eliminatória não contam para a classificação do grupo", () => {
  // Uma goleada de D sobre B na eliminatória não pode mudar o grupo A.
  const comEliminatoria = [...jogosGrupos, j("ELIM", "D", 9, 0, "B")];
  const apuradas = apurarEquipas(grupos, equipas, comEliminatoria, [regra]);
  assert.deepEqual(apuradas.map((a) => a.equipaId), ["B", "J", "C", "M"]);
});

test("regras de liga secundária não entram na eliminatória", () => {
  const apuradas = apurarEquipas(grupos, equipas, jogosGrupos, [
    regra,
    { id: "S", tipo: "liga_secundaria", num_equipas: 2, posicoes: [3, 4] },
  ]);
  assert.equal(apuradas.length, 4);
});

test("usa os pontos do torneio", () => {
  // Grupo B com 3 pontos por vitória: J 6, M 5. Com 1 ponto por vitória e 1 por empate: M 3, J 2.
  const apuradas = apurarEquipas(grupos, equipas, jogosGrupos, [regra], { vitoria: 1, empate: 1, derrota: 0 });
  assert.deepEqual(apuradas.filter((a) => a.grupoId === "GB").map((a) => a.equipaId), ["M", "J"]);
});

test("conta os jogos dos grupos sem resultado", () => {
  assert.equal(jogosPorJogar(grupos, [...jogosGrupos, j("GA", "A", null, null, "B"), j("ELIM", "B", null, null, "J")]), 1);
});

test("meias-finais pedem exatamente 4 apuradas", () => {
  assert.throws(() => emparelharMeias([]), /4 equipas/);
});

test("torneio completo: grupos → meias e cruzamentos → final, 3.º, 5.º e 7.º → 1.º ao 8.º", () => {
  // Grupo A: B, C, A, D. Grupo B: J, M, F, L.
  const [ga, gb] = grupos.map((g) =>
    classificarGrupo(
      equipas.filter((e) => e.fase_torneio_id === g.id),
      jogosGrupos.filter((x) => x.fase_torneio_id === g.id),
    ),
  );
  assert.deepEqual(ga.map((e) => e.id), ["B", "C", "A", "D"]);
  assert.deepEqual(gb.map((e) => e.id), ["J", "M", "F", "L"]);

  // Rodada 1: meias 1.º A × 2.º B, 1.º B × 2.º A; cruzamentos 3.º A × 4.º B, 3.º B × 4.º A
  const meias = emparelharMeias(apurarEquipas(grupos, equipas, jogosGrupos, [regra]));
  const cruz = cruzamentos5a8(ga, gb);
  assert.deepEqual(meias, [["B", "M"], ["J", "C"]]);
  assert.deepEqual(cruz, [["A", "L"], ["F", "D"]]);

  let n = 0;
  const jogo = ([a, b]: string[], ga: number, gb: number, rodada: number, disputa: string): JogoEliminatoria => ({
    id: `e${++n}`, equipa_1_id: a, equipa_2_id: b, golos_equipa_1: ga, golos_equipa_2: gb, rodada, disputa,
  });
  // B e C ganham as meias; A e D ganham os cruzamentos
  const r1 = [
    jogo(meias[0], 2, 1, 1, "meia_final"),
    jogo(meias[1], 0, 1, 1, "meia_final"),
    jogo(cruz[0], 3, 0, 1, "cruzamento_5_8"),
    jogo(cruz[1], 1, 2, 1, "cruzamento_5_8"),
  ];

  // Rodada 2
  const r2 = jogosRodada2(r1, { terceiro: true, setimo: true });
  assert.deepEqual(
    r2.map((p) => `${p.disputa}:${p.equipa1}×${p.equipa2}`),
    ["final:B×C", "terceiro:M×J", "quinto:A×D", "setimo:L×F"],
  );

  // Resultados da rodada 2 e classificação final
  const resultados: Record<string, [number, number]> = { final: [1, 0], terceiro: [0, 2], quinto: [5, 4], setimo: [4, 3] };
  const todos = [...r1, ...r2.map((p) => jogo([p.equipa1, p.equipa2], ...resultados[p.disputa], 2, p.disputa))];
  const final = classificacaoFinal(identificarJogos(todos));
  assert.deepEqual(
    final.sort((a, b) => a.posicao - b.posicao).map((f) => `${f.posicao}:${f.equipaId}`),
    ["1:B", "2:C", "3:J", "4:M", "5:A", "6:D", "7:L", "8:F"],
  );
});

test("rodada 2 sem 3.º e 7.º lugar, e recusa empates", () => {
  const j = (a: string, b: string, ga: number | null, gb: number | null, disputa: string): JogoEliminatoria => ({
    id: a + b, equipa_1_id: a, equipa_2_id: b, golos_equipa_1: ga, golos_equipa_2: gb, rodada: 1, disputa,
  });
  const meias = [j("B", "M", 1, 0, "meia_final"), j("J", "C", 0, 1, "meia_final")];
  assert.deepEqual(jogosRodada2(meias, { terceiro: false, setimo: false }).map((p) => p.disputa), ["final"]);
  assert.throws(
    () => jogosRodada2([meias[0], j("J", "C", 1, 1, "meia_final")], { terceiro: true, setimo: true }),
    /empatados/,
  );
  assert.throws(
    () => jogosRodada2([...meias, j("A", "L", 2, 0, "cruzamento_5_8"), j("F", "D", null, null, "cruzamento_5_8")], { terceiro: true, setimo: true }),
    /cruzamentos/,
  );
});
