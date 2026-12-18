import { test } from "node:test";
import assert from "node:assert/strict";
import { todosContraTodos } from "../src/lib/todosContraTodos.ts";
import {
  classificacaoFinal,
  identificarJogos,
  jogosClassificacaoDireta,
  type JogoEliminatoria,
} from "../src/lib/eliminatoria.ts";
import { classificarGrupo } from "../src/lib/desempateTorneio.ts";

for (const n of [3, 4, 5, 6]) {
  test(`todos contra todos: ${n} equipas jogam uma vez com cada adversária e uma vez por rodada`, () => {
    const equipas = "ABCDEF".slice(0, n).split("");
    const jogos = todosContraTodos(equipas);
    assert.equal(jogos.length, (n * (n - 1)) / 2);
    const pares = new Set(jogos.map((j) => [j.equipa1, j.equipa2].sort().join("")));
    assert.equal(pares.size, jogos.length, "nenhum jogo repetido");
    const rodadas = n % 2 === 0 ? n - 1 : n;
    assert.equal(Math.max(...jogos.map((j) => j.rodada)), rodadas);
    for (let r = 1; r <= rodadas; r++) {
      const naRodada = jogos.filter((j) => j.rodada === r).flatMap((j) => [j.equipa1, j.equipa2]);
      assert.equal(new Set(naRodada).size, naRodada.length, `ninguém joga 2 vezes na rodada ${r}`);
    }
  });
}

test("todos contra todos: grupo de 3 tem os 3 jogos diferentes", () => {
  assert.deepEqual(
    todosContraTodos(["A", "B", "C"]).map((j) => `${j.rodada}:${j.equipa1}${j.equipa2}`),
    ["1:BC", "2:AC", "3:AB"],
  );
});

const TODOS = { terceiro: true, quinto: true, setimo: true };

test("classificação direta: 1.º × 1.º final, 2.º × 2.º 3.º lugar, 3.º × 3.º 5.º lugar", () => {
  const a = [{ id: "A1" }, { id: "A2" }, { id: "A3" }];
  const b = [{ id: "B1" }, { id: "B2" }, { id: "B3" }];
  assert.deepEqual(
    jogosClassificacaoDireta(a, b, { terceiro: true, quinto: true, setimo: false }).map(
      (j) => `${j.disputa}:${j.equipa1}×${j.equipa2}`,
    ),
    ["final:A1×B1", "terceiro:A2×B2", "quinto:A3×B3"],
  );
  assert.deepEqual(
    jogosClassificacaoDireta([...a, { id: "A4" }], [...b, { id: "B4" }], TODOS).map((j) => j.disputa),
    ["final", "terceiro", "quinto", "setimo"],
  );
});

test("classificação direta: cada botão liga o seu jogo", () => {
  const a = [{ id: "A1" }, { id: "A2" }, { id: "A3" }, { id: "A4" }];
  const b = [{ id: "B1" }, { id: "B2" }, { id: "B3" }, { id: "B4" }];
  const nenhum = { terceiro: false, quinto: false, setimo: false };
  assert.deepEqual(jogosClassificacaoDireta(a, b, nenhum).map((j) => j.disputa), ["final"]);
  // 7.º/8.º sem 5.º/6.º: é o 4.º × 4.º
  assert.deepEqual(
    jogosClassificacaoDireta(a, b, { ...nenhum, setimo: true }).map((j) => `${j.disputa}:${j.equipa1}×${j.equipa2}`),
    ["final:A1×B1", "setimo:A4×B4"],
  );
});

test("classificação direta: grupos de 3 não têm 7.º/8.º", () => {
  const a = [{ id: "A1" }, { id: "A2" }, { id: "A3" }];
  const b = [{ id: "B1" }, { id: "B2" }, { id: "B3" }];
  assert.throws(() => jogosClassificacaoDireta(a, b, TODOS), /7\.º\/8\.º lugar precisa de pelo menos 4/);
  assert.throws(
    () => jogosClassificacaoDireta(a, b.slice(0, 2), { terceiro: true, quinto: true, setimo: false }),
    /5\.º\/6\.º lugar precisa/,
  );
});

test("torneio de 2 grupos de 3: grupos → classificação direta → 1.º ao 6.º", () => {
  const grupo = (nomes: string[], res: [number, number][]) => {
    const calendario = todosContraTodos(nomes);
    const jogos = calendario.map((j, i) => ({
      equipa_1_id: j.equipa1,
      equipa_2_id: j.equipa2,
      golos_equipa_1: res[i][0],
      golos_equipa_2: res[i][1],
    }));
    return classificarGrupo(nomes.map((id) => ({ id, nome: id })), jogos);
  };
  // Grupo A: B×C 1-0, A×C 2-0, A×B 1-1 → A 4 pts, B 4 pts (A melhor DG), C 0
  const a = grupo(["A", "B", "C"], [[1, 0], [2, 0], [1, 1]]);
  const b = grupo(["D", "E", "F"], [[0, 2], [3, 1], [0, 1]]);
  assert.deepEqual(a.map((e) => e.id), ["A", "B", "C"]);
  // D: 3 pts (3-1, 0-1 → DG +1); E: 3 pts (0-2, 1-0 → DG -1); F: 3 pts (2-0, 1-3 → DG 0). Confronto direto em ciclo → DG.
  assert.deepEqual(b.map((e) => e.id), ["D", "F", "E"]);

  const r1 = jogosClassificacaoDireta(a, b, { terceiro: true, quinto: true, setimo: false });
  assert.deepEqual(r1.map((j) => `${j.disputa}:${j.equipa1}×${j.equipa2}`), ["final:A×D", "terceiro:B×F", "quinto:C×E"]);

  const resultados: Record<string, Partial<JogoEliminatoria>> = {
    final: { golos_equipa_1: 2, golos_equipa_2: 2, penaltis_equipa_1: 3, penaltis_equipa_2: 4 },
    terceiro: { golos_equipa_1: 1, golos_equipa_2: 0 },
    quinto: { golos_equipa_1: 0, golos_equipa_2: 3 },
  };
  const jogos: JogoEliminatoria[] = r1.map((j, i) => ({
    id: `e${i}`,
    equipa_1_id: j.equipa1,
    equipa_2_id: j.equipa2,
    golos_equipa_1: null,
    golos_equipa_2: null,
    rodada: 1,
    disputa: j.disputa,
    ...resultados[j.disputa],
  }));
  assert.deepEqual(
    classificacaoFinal(identificarJogos(jogos)).map((l) => `${l.posicao}:${l.equipaId}`),
    ["1:D", "2:A", "3:B", "4:F", "5:E", "6:C"],
  );
});
