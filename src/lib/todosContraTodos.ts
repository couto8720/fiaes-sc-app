// Calendário de um grupo em que todas as equipas jogam uma vez contra todas (método do círculo).
// Com número ímpar de equipas junta-se uma "folga": em cada rodada uma equipa não joga.

/** Jogos por rodada: cada par de equipas joga exatamente uma vez e cada equipa no máximo uma vez por rodada. */
export function todosContraTodos<T>(equipas: T[]): { rodada: number; equipa1: T; equipa2: T }[] {
  const lista: (T | null)[] = [...equipas];
  if (lista.length % 2 === 1) lista.push(null); // folga
  const n = lista.length;
  const jogos: { rodada: number; equipa1: T; equipa2: T }[] = [];
  for (let rodada = 0; rodada < n - 1; rodada++) {
    for (let i = 0; i < n / 2; i++) {
      const a = lista[i];
      const b = lista[n - 1 - i];
      if (a !== null && b !== null) jogos.push({ rodada: rodada + 1, equipa1: a, equipa2: b });
    }
    // A primeira fica fixa e as outras rodam uma posição.
    lista.splice(1, 0, lista.pop()!);
  }
  return jogos;
}
