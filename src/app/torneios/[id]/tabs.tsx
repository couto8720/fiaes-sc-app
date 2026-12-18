"use client";
import type { Torneio, EquipaTorneio, JogoTorneio, FaseTorneio } from "@/lib/supabase/database.types";

import { useState } from "react";
import { Info, Users, CalendarDays, Trophy, MapPin, Clock } from "lucide-react";
import { ordenarClassificacao } from "@/lib/desempateTorneio";
import { ROTULO_DISPUTA, textoPenaltis, type Disputa } from "@/lib/eliminatoria";

type Fase = Pick<FaseTorneio, "id" | "nome" | "tipo" | "tipo_jogo" | "numero_grupo">;

// A hora é escrita na administração sem fuso e fica guardada como UTC:
// mostra-se em UTC para aparecer exatamente a hora que foi marcada.
function formatarDataHora(dataHora: string) {
  return new Date(dataHora).toLocaleString("pt-PT", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatarData(data: string) {
  return new Date(data).toLocaleDateString("pt-PT", { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" });
}

const temResultado = (j: JogoTorneio) => j.golos_equipa_1 !== null && j.golos_equipa_2 !== null;

const porDataERodada = (a: JogoTorneio, b: JogoTorneio) =>
  (a.rodada ?? 0) - (b.rodada ?? 0) ||
  (a.data_hora ?? "￿").localeCompare(b.data_hora ?? "￿");

export function TabsTorneioCliente({
  torneio,
  equipas,
  jogos,
  fases,
  equipasMap,
  locaisMap,
  formatoTexto,
}: {
  torneio: Torneio;
  equipas: EquipaTorneio[];
  jogos: JogoTorneio[];
  fases: Fase[];
  equipasMap: Map<string, string>;
  locaisMap: Map<string, string>;
  formatoTexto: Record<string, string>;
}) {
  const faseDe = new Map(fases.map((f) => [f.id, f]));

  // Grupos = fases do tipo "grupo", pela ordem do número do grupo (ou do nome).
  const grupos = fases
    .filter((f) => f.tipo === "grupo")
    .sort((a, b) => (a.numero_grupo ?? 99) - (b.numero_grupo ?? 99) || a.nome.localeCompare(b.nome));
  const idsGrupos = new Set(grupos.map((g) => g.id));
  const grupoDaEquipa = new Map(equipas.map((e) => [e.id, e.fase_torneio_id]));

  const eEliminatoria = (j: JogoTorneio) => faseDe.get(j.fase_torneio_id ?? "")?.tipo === "eliminatoria";
  const jogosGrupos = jogos.filter((j) => !eEliminatoria(j));
  const jogosEliminatoria = jogos.filter(eEliminatoria).sort(porDataERodada);

  // Grupo de um jogo: a fase do jogo; se não tiver, o grupo das equipas (quando é o mesmo).
  function grupoDoJogo(j: JogoTorneio): string | null {
    if (j.fase_torneio_id && idsGrupos.has(j.fase_torneio_id)) return j.fase_torneio_id;
    const g1 = grupoDaEquipa.get(j.equipa_1_id);
    return g1 && g1 === grupoDaEquipa.get(j.equipa_2_id) && idsGrupos.has(g1) ? g1 : null;
  }
  const jogosSemGrupo = jogosGrupos.filter((j) => !grupoDoJogo(j)).sort(porDataERodada);
  const equipasSemGrupo = equipas.filter((e) => !idsGrupos.has(e.fase_torneio_id));

  const pontosRegra = { vitoria: torneio.vitoria_pontos ?? 3, empate: torneio.empate_pontos ?? 1, derrota: 0 };

  const [activeTab, setActiveTab] = useState(grupos.length > 0 || equipas.length > 0 ? "grupos" : "info");

  const tabs = [
    { id: "info", label: "Informações", icon: Info, count: null },
    { id: "grupos", label: "Grupos", icon: Users, count: grupos.length || null },
    { id: "jogos", label: "Jogos", icon: CalendarDays, count: jogosGrupos.length },
    { id: "eliminatoria", label: "Eliminatória", icon: Trophy, count: jogosEliminatoria.length },
  ];

  function classificacao(equipasDoGrupo: EquipaTorneio[], jogosDoGrupo: JogoTorneio[]) {
    const ids = new Set(equipasDoGrupo.map((e) => e.id));
    const stats = new Map(
      equipasDoGrupo.map((e) => [e.id, { jogos: 0, vitorias: 0, empates: 0, derrotas: 0, pontos: 0, gm: 0, gs: 0 }]),
    );
    const jogados = jogosDoGrupo.filter((j) => temResultado(j) && ids.has(j.equipa_1_id) && ids.has(j.equipa_2_id));
    for (const j of jogados) {
      const lados: [string, number, number][] = [
        [j.equipa_1_id, j.golos_equipa_1!, j.golos_equipa_2!],
        [j.equipa_2_id, j.golos_equipa_2!, j.golos_equipa_1!],
      ];
      for (const [id, marcados, sofridos] of lados) {
        const s = stats.get(id)!;
        s.jogos++;
        s.gm += marcados;
        s.gs += sofridos;
        if (marcados > sofridos) {
          s.vitorias++;
          s.pontos += pontosRegra.vitoria;
        } else if (marcados === sofridos) {
          s.empates++;
          s.pontos += pontosRegra.empate;
        } else {
          s.derrotas++;
        }
      }
    }
    return ordenarClassificacao(
      equipasDoGrupo.map((e) => ({ ...e, ...stats.get(e.id)! })),
      jogados,
      pontosRegra,
    );
  }

  function cartaoJogo(jogo: JogoTorneio, rotulo?: string | null) {
    const nome1 = equipasMap.get(jogo.equipa_1_id) || "A definir";
    const nome2 = equipasMap.get(jogo.equipa_2_id) || "A definir";
    const campo = jogo.local_id ? locaisMap.get(jogo.local_id) : null;
    return (
      <div key={jogo.id} className="rounded-lg border border-borda bg-superficie p-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
          <p className="break-words text-right text-sm font-semibold">{nome1}</p>
          <div className="min-w-14 rounded bg-corpo/10 px-2 py-1 text-center">
            {temResultado(jogo) ? (
              <p className="whitespace-nowrap text-lg font-bold text-clube">
                {jogo.golos_equipa_1} - {jogo.golos_equipa_2}
              </p>
            ) : (
              <p className="text-xs font-medium text-suave">vs</p>
            )}
          </div>
          <p className="break-words text-left text-sm font-semibold">{nome2}</p>
        </div>
        {textoPenaltis(jogo) && (
          <p className="mt-1 text-center text-xs font-semibold text-suave">Penáltis: {textoPenaltis(jogo)}</p>
        )}
        {(jogo.data_hora || campo || rotulo) && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-suave">
            {jogo.data_hora && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {formatarDataHora(jogo.data_hora)}
              </span>
            )}
            {campo && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {campo}
              </span>
            )}
            {rotulo && <span className="rounded bg-clube/20 px-2 py-0.5 font-semibold text-clube">{rotulo}</span>}
          </div>
        )}
      </div>
    );
  }

  function listaPorRodada(lista: JogoTorneio[], chave: string) {
    const porRodada = new Map<number, JogoTorneio[]>();
    for (const j of [...lista].sort(porDataERodada)) {
      const r = j.rodada || 1;
      if (!porRodada.has(r)) porRodada.set(r, []);
      porRodada.get(r)!.push(j);
    }
    return (
      <>
        {[...porRodada.entries()]
          .sort(([a], [b]) => a - b)
          .map(([rodada, jogosRodada]) => (
            <div key={`${chave}-${rodada}`} className="space-y-2 border-l-2 border-borda pl-2">
              <p className="text-xs font-semibold text-suave">Rodada {rodada}</p>
              {jogosRodada.map((jogo) => (
                cartaoJogo(jogo)
              ))}
            </div>
          ))}
      </>
    );
  }

  const rotuloEliminatoria = (jogo: JogoTorneio) => {
    if (jogo.disputa) return ROTULO_DISPUTA[jogo.disputa as Disputa] ?? jogo.disputa;
    const fase = faseDe.get(jogo.fase_torneio_id ?? "");
    return fase?.nome ?? "Eliminatória";
  };

  const vazio = (texto: string) => (
    <div className="rounded-lg border border-borda bg-superficie p-6 text-center text-sm text-suave">{texto}</div>
  );

  return (
    <>
      <div className="flex gap-1 overflow-x-auto border-b border-borda">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === tab.id ? "border-clube text-clube" : "border-transparent text-suave hover:text-corpo"
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
            {tab.count !== null && <span className="ml-1 rounded-full bg-borda px-2 py-0.5 text-xs">{tab.count}</span>}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {activeTab === "info" && (
          <div className="space-y-2 rounded-lg border border-borda bg-superficie p-4">
            <h3 className="mb-3 text-sm font-semibold text-suave">Formato do Torneio</h3>
            {[
              ["Tipo", formatoTexto[torneio.formato] ?? torneio.formato],
              ["Início", torneio.data_inicio ? formatarData(torneio.data_inicio) : null],
              ["Fim", torneio.data_fim && torneio.data_fim !== torneio.data_inicio ? formatarData(torneio.data_fim) : null],
              ["Equipas", equipas.length || null],
              ["Grupos", grupos.length || torneio.num_grupos],
              ["Equipas por grupo", torneio.equipas_por_grupo],
              ["Avançam por grupo", torneio.avancar_por_grupo],
              ["Pontos", `Vitória ${pontosRegra.vitoria} · Empate ${pontosRegra.empate} · Derrota 0`],
            ]
              .filter(([, valor]) => valor !== null && valor !== undefined && valor !== "")
              .map(([rotulo, valor]) => (
                <div key={rotulo} className="flex justify-between gap-3">
                  <span className="text-sm text-suave">{rotulo}:</span>
                  <span className="text-right font-semibold">{valor}</span>
                </div>
              ))}
          </div>
        )}

        {activeTab === "grupos" && (
          <div className="space-y-6">
            {grupos.length === 0 && equipas.length === 0 && vazio("Os grupos ainda não foram definidos")}
            {grupos.map((grupo) => {
              const equipasDoGrupo = equipas.filter((e) => e.fase_torneio_id === grupo.id);
              const linhas = classificacao(
                equipasDoGrupo,
                jogosGrupos.filter((j) => grupoDoJogo(j) === grupo.id),
              );
              return (
                <div key={grupo.id} className="space-y-2">
                  <h4 className="font-bold">{grupo.nome}</h4>
                  {linhas.length === 0 ? (
                    vazio("Ainda sem equipas neste grupo")
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-borda bg-superficie">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-borda text-xs text-suave">
                            <th className="px-2 py-2 text-center font-semibold">#</th>
                            <th className="px-2 py-2 text-left font-semibold">Equipa</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Jogos">J</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Vitórias">V</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Empates">E</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Derrotas">D</th>
                            <th className="hidden px-2 py-2 text-center font-semibold sm:table-cell" title="Golos marcados">GM</th>
                            <th className="hidden px-2 py-2 text-center font-semibold sm:table-cell" title="Golos sofridos">GS</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Diferença de golos">DG</th>
                            <th className="px-2 py-2 text-center font-semibold" title="Pontos">Pts</th>
                          </tr>
                        </thead>
                        <tbody>
                          {linhas.map((e, idx) => (
                            <tr key={e.id} className="border-b border-borda last:border-0">
                              <td className="px-2 py-2 text-center font-bold text-clube">{idx + 1}</td>
                              <td className="px-2 py-2 font-semibold">{e.nome}</td>
                              <td className="px-2 py-2 text-center">{e.jogos}</td>
                              <td className="px-2 py-2 text-center">{e.vitorias}</td>
                              <td className="px-2 py-2 text-center">{e.empates}</td>
                              <td className="px-2 py-2 text-center">{e.derrotas}</td>
                              <td className="hidden px-2 py-2 text-center sm:table-cell">{e.gm}</td>
                              <td className="hidden px-2 py-2 text-center sm:table-cell">{e.gs}</td>
                              <td className="px-2 py-2 text-center">{e.gm - e.gs > 0 ? `+${e.gm - e.gs}` : e.gm - e.gs}</td>
                              <td className="px-2 py-2 text-center font-bold text-clube">{e.pontos}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
            {equipasSemGrupo.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold">{grupos.length ? "Sem grupo atribuído" : "Equipas"}</h4>
                <ul className="divide-y divide-borda rounded-lg border border-borda bg-superficie text-sm">
                  {equipasSemGrupo.map((e) => (
                    <li key={e.id} className="px-3 py-2 font-semibold">{e.nome}</li>
                  ))}
                </ul>
              </div>
            )}
            {grupos.length > 0 && (
              <p className="text-xs text-suave">
                Desempate: confronto direto, diferença de golos e golos marcados.
              </p>
            )}
          </div>
        )}

        {activeTab === "jogos" && (
          <div className="space-y-6">
            {jogosGrupos.length === 0 && vazio("Os jogos ainda não foram marcados")}
            {grupos.map((grupo) => {
              const lista = jogosGrupos.filter((j) => grupoDoJogo(j) === grupo.id);
              if (lista.length === 0) return null;
              return (
                <div key={grupo.id} className="space-y-3">
                  <h4 className="font-bold">{grupo.nome}</h4>
                  {listaPorRodada(lista, grupo.id)}
                </div>
              );
            })}
            {jogosSemGrupo.length > 0 && (
              <div className="space-y-3">
                {grupos.length > 0 && <h4 className="font-bold">Outros jogos</h4>}
                {listaPorRodada(jogosSemGrupo, "sem-grupo")}
              </div>
            )}
          </div>
        )}

        {activeTab === "eliminatoria" && (
          <div className="space-y-3">
            {jogosEliminatoria.length === 0
              ? vazio("A fase eliminatória ainda não tem jogos")
              : jogosEliminatoria.map((jogo) => (
                  cartaoJogo(jogo, rotuloEliminatoria(jogo))
                ))}
          </div>
        )}
      </div>
    </>
  );
}
