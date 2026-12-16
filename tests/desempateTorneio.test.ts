import { test } from "node:test";
import assert from "node:assert/strict";
import { ordenarClassificacao, type JogoParaDesempate } from "../src/lib/desempateTorneio.ts";

const jogo = (a: string, b: string, ga: number, gb: number): JogoParaDesempate => ({
  equipa_1_id: a,
  equipa_2_id: b,
  golos_equipa_1: ga,
  golos_equipa_2: gb,
});

/** Calcula pontos/golos a partir dos jogos e devolve a ordem dos ids. */
function ordem(ids: string[], jogos: JogoParaDesempate[]) {
  const linhas = ids.map((id) => ({ id, nome: id, pontos: 0, gm: 0, gs: 0 }));
  const de = new Map(linhas.map((l) => [l.id, l]));
  for (const j of jogos) {
    const a = de.get(j.equipa_1_id!)!;
    const b = de.get(j.equipa_2_id!)!;
    a.gm += j.golos_equipa_1!; a.gs += j.golos_equipa_2!;
    b.gm += j.golos_equipa_2!; b.gs += j.golos_equipa_1!;
    if (j.golos_equipa_1! > j.golos_equipa_2!) a.pontos += 3;
    else if (j.golos_equipa_1! < j.golos_equipa_2!) b.pontos += 3;
    else { a.pontos += 1; b.pontos += 1; }
  }
  return ordenarClassificacao(linhas, jogos).map((l) => l.id);
}

test("mais pontos fica à frente", () => {
  assert.deepEqual(ordem(["A", "B"], [jogo("A", "B", 0, 1)]), ["B", "A"]);
});

test("confronto direto vale mais que a diferença de golos", () => {
  // A e B com 6 pontos; B tem muito melhor DG, mas A ganhou a B.
  const jogos = [
    jogo("A", "B", 1, 0), jogo("A", "C", 0, 1), jogo("A", "D", 1, 0),
    jogo("B", "C", 9, 0), jogo("B", "D", 5, 0), jogo("C", "D", 0, 2),
  ];
  assert.deepEqual(ordem(["A", "B", "C", "D"], jogos).slice(0, 2), ["A", "B"]);
});

test("empate no confronto direto passa à diferença de golos", () => {
  // A e B empataram entre si; ambos com 4 pontos; B tem melhor DG.
  const jogos = [jogo("A", "B", 1, 1), jogo("A", "C", 1, 0), jogo("B", "C", 5, 0)];
  assert.deepEqual(ordem(["A", "B", "C"], jogos), ["B", "A", "C"]);
});

test("mesma diferença de golos passa aos golos marcados", () => {
  const jogos = [jogo("A", "B", 2, 2), jogo("A", "C", 1, 0), jogo("B", "C", 3, 2)];
  // A: 4 pts, DG +1, GM 3; B: 4 pts, DG +1, GM 5
  assert.deepEqual(ordem(["A", "B", "C"], jogos), ["B", "A", "C"]);
});

test("três empatadas em ciclo no confronto direto: decide a diferença de golos", () => {
  // A>B, B>C, C>A (todos 1-0) → 3 pts cada no confronto direto. Todas ganham a D: A por 5, C por 3, B por 1.
  const jogos = [
    jogo("A", "B", 1, 0), jogo("B", "C", 1, 0), jogo("C", "A", 1, 0),
    jogo("A", "D", 5, 0), jogo("B", "D", 1, 0), jogo("C", "D", 3, 0),
  ];
  assert.deepEqual(ordem(["A", "B", "C", "D"], jogos), ["A", "C", "B", "D"]);
});

test("quatro empatadas: o confronto direto volta a aplicar-se às que continuam empatadas", () => {
  // As quatro com os mesmos pontos gerais (os outros jogos do grupo não estão aqui).
  // Mini-liga entre A, B, C, D: A ganha às 3 (9), B, C e D empatam entre si e perdem com A (2 cada).
  // Para B, C, D a mini-liga só entre eles é tudo empate → DG geral: D > C > B.
  const linhas = [
    { id: "A", nome: "A", pontos: 9, gm: 3, gs: 0 },
    { id: "B", nome: "B", pontos: 9, gm: 4, gs: 3 },
    { id: "C", nome: "C", pontos: 9, gm: 6, gs: 3 },
    { id: "D", nome: "D", pontos: 9, gm: 8, gs: 3 },
  ];
  const jogos = [
    jogo("A", "B", 1, 0), jogo("A", "C", 1, 0), jogo("A", "D", 1, 0),
    jogo("B", "C", 1, 1), jogo("B", "D", 1, 1), jogo("C", "D", 1, 1),
  ];
  assert.deepEqual(ordenarClassificacao(linhas, jogos).map((l) => l.id), ["A", "D", "C", "B"]);
});

test("jogos sem resultado não contam para o confronto direto", () => {
  const linhas = [
    { id: "A", nome: "A", pontos: 3, gm: 1, gs: 0 },
    { id: "B", nome: "B", pontos: 3, gm: 2, gs: 0 },
  ];
  const jogos = [{ equipa_1_id: "A", equipa_2_id: "B", golos_equipa_1: null, golos_equipa_2: null }];
  assert.deepEqual(ordenarClassificacao(linhas, jogos).map((l) => l.id), ["B", "A"]);
});
