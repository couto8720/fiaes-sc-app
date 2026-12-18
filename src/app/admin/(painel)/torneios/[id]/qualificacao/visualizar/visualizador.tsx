"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { classificarGrupo, type PontosPorResultado } from "@/lib/desempateTorneio";
import { apurarEquipas, jogosPorJogar } from "@/lib/qualificacao";
import { jogosClassificacaoDireta, ROTULO_DISPUTA } from "@/lib/eliminatoria";

interface Fase {
  id: string;
  nome: string;
}

interface Equipa {
  id: string;
  nome: string;
  fase_torneio_id: string | null;
}

interface Jogo {
  id: string;
  equipa_1_id: string | null;
  equipa_2_id: string | null;
  golos_equipa_1: number | null;
  golos_equipa_2: number | null;
  fase_torneio_id: string | null;
}

interface Regra {
  id: string;
  nome: string;
  descricao?: string | null;
  tipo: string;
  criterio: string;
  num_equipas: number;
  posicoes: number[];
  ordem: number;
}

interface VisualizadorQualificacaoProps {
  torneioId: string;
  grupos: Fase[];
  equipas: Equipa[];
  jogos: Jogo[];
  regras: Regra[];
  pontos: PontosPorResultado;
  temEliminatoria: boolean;
  classificacaoDireta: boolean;
  opcoesDireta: { terceiro: boolean; quinto: boolean; setimo: boolean };
}

// Posição nos grupos de cada jogo da classificação direta.
const POSICAO: Record<string, number> = { final: 1, terceiro: 2, quinto: 3, setimo: 4 };

export function VisualizadorQualificacao({
  torneioId,
  grupos,
  equipas,
  jogos,
  regras,
  pontos,
  temEliminatoria,
  classificacaoDireta,
  opcoesDireta,
}: VisualizadorQualificacaoProps) {
  const router = useRouter();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const faltam = jogosPorJogar(grupos, jogos);
  const classificacoes = grupos.map((grupo) =>
    classificarGrupo(
      equipas.filter((e) => e.fase_torneio_id === grupo.id),
      jogos.filter((j) => j.fase_torneio_id === grupo.id),
      pontos,
    ),
  );
  const apuradas = classificacaoDireta ? [] : apurarEquipas(grupos, equipas, jogos, regras, pontos);

  // Classificação direta: 1.º × 1.º (final), 2.º × 2.º (3.º/4.º), ...
  let jogosDiretos: ReturnType<typeof jogosClassificacaoDireta> = [];
  let erroDireto = "";
  if (classificacaoDireta) {
    if (grupos.length !== 2) erroDireto = `A classificação direta precisa de 2 grupos (há ${grupos.length}).`;
    else {
      try {
        jogosDiretos = jogosClassificacaoDireta(classificacoes[0], classificacoes[1], opcoesDireta);
      } catch (e) {
        erroDireto = e instanceof Error ? e.message : "Grupos inválidos";
      }
    }
  }
  const posicaoApurada = new Map(apuradas.map((a) => [a.equipaId, a]));
  const nomeDe = new Map(equipas.map((e) => [e.id, e.nome]));
  const nomeGrupo = new Map(grupos.map((g) => [g.id, g.nome]));

  async function gerarJogosEliminatoria() {
    if (
      temEliminatoria &&
      !confirm("A eliminatória já tem jogos. Gerar de novo apaga esses jogos e os resultados. Continuar?")
    ) {
      return;
    }
    setCarregando(true);
    setErro("");

    try {
      const res = await fetch(`/api/torneios/${torneioId}/jogos/gerar-eliminatoria`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erro ao gerar jogos");
      }

      router.push(`/admin/torneios/${torneioId}/eliminatoria`);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setCarregando(false);
    }
  }

  const motivoBloqueio = classificacaoDireta
    ? erroDireto || (faltam > 0 ? `Faltam ${faltam} resultado(s) dos jogos dos grupos.` : "")
    : regras.length === 0
      ? "Configure primeiro as regras de qualificação."
      : faltam > 0
        ? `Faltam ${faltam} resultado(s) dos jogos dos grupos.`
        : apuradas.length !== 4
          ? `As regras apuram ${apuradas.length} equipa(s); a eliminatória (meias-finais) precisa de 4.`
          : "";

  return (
    <div className="space-y-6">
      {erro && (
        <p className="rounded-xl bg-derrota/10 px-4 py-3 text-sm font-medium text-derrota">
          ❌ {erro}
        </p>
      )}

      {/* Classificações */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">📊 Classificações</h2>
        {grupos.map((grupo, g) => {
          const classificacao = classificacoes[g];
          return (
            <div key={grupo.id} className="rounded-2xl border border-borda bg-superficie p-6">
              <h3 className="mb-4 text-xl font-bold">{grupo.nome}</h3>
              {classificacao.length > 0 ? (
                <div className="space-y-2">
                  {classificacao.map((item, idx) => {
                    const dg = item.gm - item.gs;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between rounded-lg p-3 ${
                          posicaoApurada.has(item.id) ? "bg-vitoria/10" : "bg-fundo"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <span className="font-semibold text-suave">{idx + 1}º</span>
                          <span className="font-medium">{item.nome}</span>
                          {posicaoApurada.has(item.id) && (
                            <span className="text-xs font-semibold text-vitoria">apurada</span>
                          )}
                        </div>
                        <div className="flex gap-6 text-sm text-suave">
                          <span>🏆 {item.pontos}pts</span>
                          <span>⚽ {item.gm}:{item.gs}</span>
                          <span>{dg > 0 ? `+${dg}` : dg}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-suave">Sem equipas neste grupo</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Classificação direta: jogos previstos */}
      {classificacaoDireta && jogosDiretos.length > 0 && (
        <div className="rounded-2xl border border-borda bg-superficie p-6">
          <h2 className="mb-1 text-2xl font-bold">🔁 Jogos de Classificação</h2>
          <p className="mb-4 text-sm text-suave">
            {faltam > 0 ? "Provisório: ainda há jogos dos grupos sem resultado." : "Mesma posição de cada grupo, sem meias-finais."}
          </p>
          <div className="space-y-2">
            {jogosDiretos.map((j) => (
              <div key={j.disputa} className="flex items-center justify-between gap-3 rounded-lg bg-fundo p-3">
                <span className="text-sm font-semibold text-clube">{ROTULO_DISPUTA[j.disputa]}</span>
                <span className="text-right font-medium">
                  {nomeDe.get(j.equipa1)} <span className="text-suave">({POSICAO[j.disputa]}º {grupos[0].nome})</span> ×{" "}
                  {nomeDe.get(j.equipa2)} <span className="text-suave">({POSICAO[j.disputa]}º {grupos[1].nome})</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Regras de Qualificação */}
      {!classificacaoDireta && (
      <div className="rounded-2xl border border-borda bg-superficie p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">📋 Regras de Qualificação</h2>
          <Link
            href={`/admin/torneios/${torneioId}/qualificacao`}
            className="rounded-lg border border-borda px-3 py-2 text-sm font-semibold transition-opacity hover:opacity-80"
          >
            ✏️ Editar regras
          </Link>
        </div>
        {regras.length > 0 ? (
          <div className="space-y-3">
            {regras.map((regra) => (
              <div key={regra.id} className="rounded-lg border border-borda/50 p-4">
                <p className="font-semibold">{regra.nome}</p>
                <p className="text-sm text-suave">
                  {regra.descricao || `Posições ${regra.posicoes.join(", ")} de cada grupo`}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-suave">Ainda não há regras.</p>
        )}
      </div>
      )}

      {/* Meias-finais previstas */}
      {apuradas.length > 0 && (
        <div className="rounded-2xl border border-borda bg-superficie p-6">
          <h2 className="mb-1 text-2xl font-bold">✅ Equipas Apuradas</h2>
          {faltam > 0 && (
            <p className="mb-4 text-sm text-suave">Provisório: ainda há jogos dos grupos sem resultado.</p>
          )}
          <div className="mt-3 space-y-2">
            {apuradas.map((a) => (
              <div key={a.equipaId} className="flex items-center justify-between rounded-lg bg-fundo p-3">
                <span className="font-medium">{nomeDe.get(a.equipaId)}</span>
                <span className="text-sm text-suave">
                  {a.posicao}º do {nomeGrupo.get(a.grupoId)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Botão */}
      <div className="space-y-2">
        <button
          onClick={gerarJogosEliminatoria}
          disabled={carregando || motivoBloqueio !== ""}
          className="w-full rounded-xl bg-vitoria px-6 py-4 font-semibold text-vitoria-texto transition-opacity hover:opacity-80 disabled:opacity-50"
        >
          {carregando ? "A gerar..." : "🎮 Gerar Jogos da Eliminatória"}
        </button>
        {motivoBloqueio && <p className="text-center text-sm text-suave">{motivoBloqueio}</p>}
      </div>
    </div>
  );
}
