import { test } from "node:test";
import assert from "node:assert/strict";
import { apurarEquipas, emparelharMeias, jogosPorJogar } from "../src/lib/qualificacao.ts";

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
