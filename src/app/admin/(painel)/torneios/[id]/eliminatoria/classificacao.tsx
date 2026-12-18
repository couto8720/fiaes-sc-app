"use client";

import { classificacaoFinal, identificarJogos } from "@/lib/eliminatoria";

interface Equipa {
  id: string;
  nome: string;
}

interface Jogo {
  id: string;
  equipa_1_id: string | null;
  equipa_2_id: string | null;
  golos_equipa_1: number | null;
  golos_equipa_2: number | null;
  penaltis_equipa_1?: number | null;
  penaltis_equipa_2?: number | null;
  rodada: number | null;
  disputa?: string | null;
  equipa_1?: Equipa | null;
  equipa_2?: Equipa | null;
}

const MEDALHA: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="rounded-2xl border border-borda-aviso bg-aviso/10 p-6">
      <p className="font-semibold text-aviso">⚠️ {titulo}</p>
      <p className="mt-2 text-sm text-suave">{texto}</p>
    </div>
  );
}

export function Classificacao({ jogos }: { jogos: Jogo[] }) {
  if (!jogos || jogos.length === 0) {
    return <Aviso titulo="Sem jogos de eliminação" texto="Nenhum jogo de eliminação foi criado." />;
  }

  const identificados = identificarJogos(jogos);
  if (!identificados.final) {
    return (
      <Aviso
        titulo="Rodada 2 não gerada"
        texto="Quando a rodada 1 tiver resultados, clique em “Gerar Próxima Rodada” para criar a final e os jogos de classificação."
      />
    );
  }

  const linhas = classificacaoFinal(identificados);
  if (linhas.length === 0) {
    return <Aviso titulo="Eliminatória não concluída" texto="A classificação final aparece à medida que os jogos têm vencedor." />;
  }

  const nomes = new Map<string, string>();
  for (const j of jogos) {
    if (j.equipa_1) nomes.set(j.equipa_1.id, j.equipa_1.nome);
    if (j.equipa_2) nomes.set(j.equipa_2.id, j.equipa_2.nome);
  }

  return (
    <div className="rounded-2xl border border-borda bg-superficie p-6">
      <h2 className="mb-6 text-2xl font-bold">🏆 Classificação Final</h2>
      <div className="space-y-3">
        {linhas.map(({ posicao, equipaId }) => (
          <div
            key={posicao}
            className={`flex items-center gap-3 rounded-xl p-4 ${
              posicao === 1 ? "border-2 border-vitoria bg-vitoria/5" : "border border-borda bg-superficie"
            }`}
          >
            <span className="w-16 text-xl font-bold">
              {MEDALHA[posicao] ?? ""} {posicao}º
            </span>
            <span className="text-lg font-semibold">{nomes.get(equipaId) ?? "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
