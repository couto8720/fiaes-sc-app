import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classificacaoFinal,
  cruzamentos5a8,
  identificarJogos,
  vencedorPerdedor,
  jogosRodada2,
  textoPenaltis,
  validarPenaltis,
  type JogoEliminatoria,
} from "../src/lib/eliminatoria.ts";
import { classificarGrupo } from "../src/lib/desempateTorneio.ts";

let n = 0;
const jogo = (
  a: string,
  b: string,
  ga: number | null,
  gb: number | null,
  rodada: number,
  disputa: string | null,
): JogoEliminatoria => ({
  id: `j${++n}`,
  equipa_1_id: a,
  equipa_2_id: b,
  golos_equipa_1: ga,
  golos_equipa_2: gb,
  rodada,
  disputa,
});

test("cruzamentos: 3.º A × 4.º B e 3.º B × 4.º A", () => {
  const A = ["A1", "A2", "A3", "A4"].map((id) => ({ id }));
  const B = ["B1", "B2", "B3", "B4"].map((id) => ({ id }));
  assert.deepEqual(cruzamentos5a8(A, B), [
    ["A3", "B4"],
    ["B3", "A4"],
  ]);
});

test("cruzamentos: grupo com menos de 4 equipas dá erro", () => {
  assert.throws(() => cruzamentos5a8([{ id: "A1" }, { id: "A2" }, { id: "A3" }], [1, 2, 3, 4].map((i) => ({ id: `B${i}` }))));
});

test("empate na eliminatória não tem vencedor", () => {
  assert.equal(vencedorPerdedor(jogo("A", "B", 1, 1, 1, "meia_final")), null);
  assert.equal(vencedorPerdedor(jogo("A", "B", null, null, 1, "meia_final")), null);
  assert.deepEqual(vencedorPerdedor(jogo("A", "B", 0, 2, 1, "meia_final")), { vencedor: "B", perdedor: "A" });
});

test("identifica os jogos pela coluna disputa", () => {
  const jogos = [
    jogo("A1", "B2", 1, 0, 1, "meia_final"),
    jogo("B1", "A2", 1, 0, 1, "meia_final"),
    jogo("A3", "B4", 2, 0, 1, "cruzamento_5_8"),
    jogo("B3", "A4", 0, 1, 1, "cruzamento_5_8"),
    jogo("A1", "B1", 3, 1, 2, "final"),
    jogo("B2", "A2", 0, 1, 2, "terceiro"),
    jogo("A3", "A4", 1, 2, 2, "quinto"),
    jogo("B4", "B3", 2, 0, 2, "setimo"),
  ];
  const id = identificarJogos(jogos);
  assert.equal(id.meias.length, 2);
  assert.equal(id.cruzamentos.length, 2);
  assert.equal(id.final?.disputa, "final");
  assert.deepEqual(
    classificacaoFinal(id).map((l) => l.equipaId),
    ["A1", "B1", "A2", "B2", "A4", "A3", "B4", "B3"],
  );
});

test("jogos antigos (sem disputa): rodada 1 = meias, rodada 2 = 3.º/4.º e depois final", () => {
  const jogos = [
    jogo("A", "C", 1, 0, 1, null),
    jogo("B", "D", 1, 0, 1, null),
    jogo("C", "D", 2, 1, 2, null),
    jogo("A", "B", 0, 1, 2, null),
  ];
  const id = identificarJogos(jogos);
  assert.equal(id.meias.length, 2);
  assert.deepEqual(
    classificacaoFinal(id).map((l) => [l.posicao, l.equipaId]),
    [[1, "B"], [2, "A"], [3, "C"], [4, "D"]],
  );
});

test("classificação final só com jogos decididos", () => {
  const id = identificarJogos([
    jogo("A", "B", 2, 1, 2, "final"),
    jogo("C", "D", null, null, 2, "terceiro"),
  ]);
  assert.deepEqual(classificacaoFinal(id).map((l) => l.posicao), [1, 2]);
});

test("classificarGrupo calcula pontos e golos e ignora jogos de fora do grupo", () => {
  const equipas = [{ id: "A" }, { id: "B" }, { id: "C" }];
  const jogos = [
    { equipa_1_id: "A", equipa_2_id: "B", golos_equipa_1: 2, golos_equipa_2: 0 },
    { equipa_1_id: "B", equipa_2_id: "C", golos_equipa_1: 1, golos_equipa_2: 1 },
    { equipa_1_id: "C", equipa_2_id: "A", golos_equipa_1: null, golos_equipa_2: null },
    { equipa_1_id: "A", equipa_2_id: "X", golos_equipa_1: 9, golos_equipa_2: 0 },
  ];
  const c = classificarGrupo(equipas, jogos);
  assert.deepEqual(
    c.map((l) => [l.id, l.pontos, l.gm, l.gs]),
    [["A", 3, 2, 0], ["C", 1, 1, 1], ["B", 1, 1, 3]],
  );
});

test("penáltis: empate decidido nos penáltis tem vencedor", () => {
  const empate = { ...jogo("A", "B", 1, 1, 1, "meia_final"), penaltis_equipa_1: 3, penaltis_equipa_2: 4 };
  assert.deepEqual(vencedorPerdedor(empate), { vencedor: "B", perdedor: "A" });
  assert.equal(textoPenaltis(empate), "3-4 g.p.");
  assert.equal(vencedorPerdedor({ ...empate, penaltis_equipa_1: null, penaltis_equipa_2: null }), null);
  assert.equal(textoPenaltis(jogo("A", "B", 2, 1, 1, "final")), "");
});

test("penáltis: a 2.ª rodada usa o vencedor dos penáltis", () => {
  const r1 = [
    { ...jogo("A", "B", 0, 0, 1, "meia_final"), penaltis_equipa_1: 5, penaltis_equipa_2: 4 },
    jogo("C", "D", 1, 2, 1, "meia_final"),
  ];
  assert.deepEqual(
    jogosRodada2(r1, { terceiro: true, setimo: true }).map((p) => `${p.disputa}:${p.equipa1}×${p.equipa2}`),
    ["final:A×D", "terceiro:B×C"],
  );
});

test("penáltis: validação ao guardar", () => {
  const nenhum = { penaltis_equipa_1: null, penaltis_equipa_2: null };
  assert.deepEqual(validarPenaltis(2, 2, 4, 3), { penaltis_equipa_1: 4, penaltis_equipa_2: 3 });
  assert.deepEqual(validarPenaltis(2, 1, 4, 3), nenhum); // sem empate, os penáltis não contam
  assert.deepEqual(validarPenaltis(1, 1, null, ""), nenhum); // empate ainda sem penáltis
  assert.deepEqual(validarPenaltis(null, null, 4, 3), nenhum);
  assert.throws(() => validarPenaltis(1, 1, 3, 3), /empatados/);
  assert.throws(() => validarPenaltis(1, 1, 3, null), /duas equipas/);
  assert.throws(() => validarPenaltis(1, 1, -1, 2), /duas equipas/);
});
