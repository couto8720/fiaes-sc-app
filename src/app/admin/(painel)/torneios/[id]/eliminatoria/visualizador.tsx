"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { identificarJogos, temResultado, textoPenaltis, vencedorPerdedor } from "@/lib/eliminatoria";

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
  data_hora?: string | null;
  local_id?: string | null;
  equipa_1?: Equipa | null;
  equipa_2?: Equipa | null;
}

interface Apuramento {
  id: string;
  equipa_id: string;
  equipa?: { id: string; nome: string } | null;
}

interface VisualizadorEliminatoriaProps {
  torneioId: string;
  jogos: Jogo[];
  apuramentos: Apuramento[];
  equipas: Equipa[];
  mapLocais?: Record<string, string>;
}

type Valores = { g1: string; g2: string; p1: string; p2: string; dataHora: string; localId: string; equipa1: string; equipa2: string };

export function VisualizadorEliminatoria({
  torneioId,
  jogos,
  apuramentos,
  equipas,
  mapLocais = {},
}: VisualizadorEliminatoriaProps) {
  const router = useRouter();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [jogoEditando, setJogoEditando] = useState<string | null>(null);
  const [valores, setValores] = useState<Valores>({ g1: "", g2: "", p1: "", p2: "", dataHora: "", localId: "", equipa1: "", equipa2: "" });

  const { meias, cruzamentos, final, terceiro, quinto, setimo } = identificarJogos(jogos);
  const rodada1 = [...meias, ...cruzamentos];
  const temRodada2 = jogos.some((j) => j.rodada === 2);
  const rodada1Concluida = rodada1.length > 0 && rodada1.every((j) => vencedorPerdedor(j) !== null);

  async function gerarRodada2() {
    setCarregando(true);
    setErro("");
    try {
      const res = await fetch(`/api/torneios/${torneioId}/jogos/gerar-proxima-rodada`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erro ao gerar rodada 2");
      }
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setCarregando(false);
    }
  }

  async function guardarResultado(jogoId: string) {
    setCarregando(true);
    setErro("");
    try {
      if (valores.equipa1 === valores.equipa2) throw new Error("Uma equipa não pode jogar contra si própria");
      const nomeCampo = valores.localId.trim();
      const idDoLocal = Object.fromEntries(Object.entries(mapLocais).map(([id, nome]) => [nome, id]));
      const res = await fetch(`/api/torneios/${torneioId}/jogos/${jogoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          equipa_1_id: valores.equipa1,
          equipa_2_id: valores.equipa2,
          golos_equipa_1: valores.g1 === "" ? null : parseInt(valores.g1),
          golos_equipa_2: valores.g2 === "" ? null : parseInt(valores.g2),
          // Só contam num empate; o servidor ignora-os noutro resultado.
          penaltis_equipa_1: valores.p1 === "" ? null : parseInt(valores.p1),
          penaltis_equipa_2: valores.p2 === "" ? null : parseInt(valores.p2),
          estado: valores.g1 === "" || valores.g2 === "" ? "agendado" : "final",
          data_hora: valores.dataHora || null,
          // Campo escrito ou escolhido: o id se já existir, senão o nome (o servidor cria-o).
          local_id: nomeCampo ? idDoLocal[nomeCampo] ?? nomeCampo : null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erro ao guardar resultado");
      }
      setJogoEditando(null);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setCarregando(false);
    }
  }

  function iniciarEdicao(jogo: Jogo) {
    setJogoEditando(jogo.id);
    setValores({
      g1: jogo.golos_equipa_1?.toString() ?? "",
      g2: jogo.golos_equipa_2?.toString() ?? "",
      p1: jogo.penaltis_equipa_1?.toString() ?? "",
      p2: jogo.penaltis_equipa_2?.toString() ?? "",
      dataHora: jogo.data_hora ? jogo.data_hora.slice(0, 16) : "",
      localId: jogo.local_id ? mapLocais[jogo.local_id] ?? "" : "",
      equipa1: jogo.equipa_1_id ?? "",
      equipa2: jogo.equipa_2_id ?? "",
    });
  }

  const cartao = (jogo: Jogo, nome1: string, nome2: string, destaque = false) => (
    <CartaoJogo
      key={jogo.id}
      jogo={jogo}
      nome1={jogo.equipa_1?.nome || nome1}
      nome2={jogo.equipa_2?.nome || nome2}
      destaque={destaque}
      editando={jogoEditando === jogo.id}
      valores={valores}
      carregando={carregando}
      mapLocais={mapLocais}
      equipas={equipas}
      aoMudar={setValores}
      aoEditar={() => iniciarEdicao(jogo)}
      aoGuardar={() => guardarResultado(jogo.id)}
      aoCancelar={() => setJogoEditando(null)}
    />
  );

  return (
    <div className="space-y-8">
      {erro && (
        <p className="rounded-xl bg-derrota/10 px-4 py-3 text-sm font-medium text-derrota">
          ❌ {erro}
        </p>
      )}

      {/* Equipas Apuradas (não há na classificação direta, sem meias-finais) */}
      {apuramentos.length > 0 && (
      <div className="rounded-2xl border border-borda bg-superficie p-6">
        <h2 className="mb-4 text-xl font-bold">✅ Equipas Apuradas</h2>
        <div className="flex flex-wrap gap-2">
          {apuramentos.map((apr) => (
            <div key={apr.equipa_id} className="rounded-lg bg-clube/10 px-3 py-2 text-sm font-medium text-clube">
              {apr.equipa?.nome}
            </div>
          ))}
        </div>
      </div>
      )}

      <div className="space-y-8">
        {meias.length > 0 && (
        <Seccao
          titulo="🥈 Meias-finais"
          acao={
            rodada1Concluida && !temRodada2 ? (
              <button
                onClick={gerarRodada2}
                disabled={carregando}
                className="rounded-lg bg-clube px-3 py-2 text-sm font-semibold text-clube-texto transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                ➡️ Gerar Próxima Rodada
              </button>
            ) : null
          }
        >
          {meias.map((j) => cartao(j, "—", "—"))}
        </Seccao>
        )}

        {cruzamentos.length > 0 && (
          <Seccao titulo="🔀 Cruzamentos do 5º ao 8º lugar" ajuda="3º A × 4º B e 3º B × 4º A">
            {cruzamentos.map((j) => cartao(j, "—", "—"))}
          </Seccao>
        )}

        {final && <Seccao titulo="🏆 Final">{cartao(final, "Vencedor MF1", "Vencedor MF2", true)}</Seccao>}
        {terceiro && <Seccao titulo="🥉 Disputa do 3º lugar">{cartao(terceiro, "Derrotado MF1", "Derrotado MF2")}</Seccao>}
        {quinto && <Seccao titulo="🏅 Disputa do 5º lugar">{cartao(quinto, "Vencedor C1", "Vencedor C2")}</Seccao>}
        {setimo && <Seccao titulo="🏅 Disputa do 7º lugar">{cartao(setimo, "Derrotado C1", "Derrotado C2")}</Seccao>}

        {rodada1.length > 0 && !rodada1Concluida && !temRodada2 && (
          <p className="text-sm text-suave">
            Quando todos os jogos acima tiverem vencedor (num empate, com os penáltis), aparece o botão “Gerar Próxima Rodada”.
          </p>
        )}
      </div>
    </div>
  );
}

function Seccao({
  titulo,
  ajuda,
  acao,
  children,
}: {
  titulo: string;
  ajuda?: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{titulo}</h3>
          {ajuda && <p className="text-xs text-suave">{ajuda}</p>}
        </div>
        {acao}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function CartaoJogo({
  jogo,
  nome1,
  nome2,
  destaque,
  editando,
  valores,
  carregando,
  mapLocais,
  equipas,
  aoMudar,
  aoEditar,
  aoGuardar,
  aoCancelar,
}: {
  jogo: Jogo;
  nome1: string;
  nome2: string;
  destaque: boolean;
  editando: boolean;
  valores: Valores;
  carregando: boolean;
  mapLocais: Record<string, string>;
  equipas: Equipa[];
  aoMudar: (v: Valores) => void;
  aoEditar: () => void;
  aoGuardar: () => void;
  aoCancelar: () => void;
}) {
  const empateEscrito = valores.g1 !== "" && valores.g1 === valores.g2;
  const campoGolos = (chave: "g1" | "g2" | "p1" | "p2") => (
    <input
      type="number"
      min="0"
      className="w-12 rounded-lg border border-borda bg-fundo px-2 py-1 text-center"
      value={valores[chave]}
      onChange={(e) => aoMudar({ ...valores, [chave]: e.target.value })}
    />
  );

  const campoEquipa = (chave: "equipa1" | "equipa2", rotulo: string) => (
    <select
      aria-label={rotulo}
      className="h-9 flex-1 rounded-lg border border-borda bg-fundo px-2 text-sm font-semibold"
      value={valores[chave]}
      onChange={(e) => aoMudar({ ...valores, [chave]: e.target.value })}
    >
      {equipas.map((e) => (
        <option key={e.id} value={e.id}>{e.nome}</option>
      ))}
    </select>
  );

  return (
    <div
      className={
        destaque
          ? "rounded-2xl border-2 border-vitoria bg-vitoria/5 p-6"
          : "rounded-2xl border border-borda bg-superficie p-6"
      }
    >
      {(jogo.data_hora || jogo.local_id) && (
        <div className="mb-3 text-xs text-suave">
          {jogo.data_hora && <span>📅 {new Date(jogo.data_hora).toLocaleString("pt-PT")}</span>}
          {jogo.local_id && mapLocais[jogo.local_id] && <span className="ml-3">📍 {mapLocais[jogo.local_id]}</span>}
        </div>
      )}
      <div className="flex items-center gap-6">
        {editando ? campoEquipa("equipa1", "Equipa 1") : <p className="flex-1 font-semibold">{nome1}</p>}

        {editando ? (
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-2">
              {campoGolos("g1")}
              <span className="font-semibold">-</span>
              {campoGolos("g2")}
            </div>
            {empateEscrito && (
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs font-semibold text-suave">Penáltis</span>
                <div className="flex gap-2">
                  {campoGolos("p1")}
                  <span className="font-semibold">-</span>
                  {campoGolos("p2")}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className={`w-24 text-center font-bold ${destaque ? "text-lg" : ""}`}>
            {temResultado(jogo) ? `${jogo.golos_equipa_1} - ${jogo.golos_equipa_2}` : "—"}
            {textoPenaltis(jogo) && <p className="text-xs font-semibold text-suave">({textoPenaltis(jogo)})</p>}
            {temResultado(jogo) && !vencedorPerdedor(jogo) && (
              <p className="text-xs font-semibold text-aviso">falta penáltis</p>
            )}
          </div>
        )}

        {editando ? campoEquipa("equipa2", "Equipa 2") : <p className="flex-1 text-right font-semibold">{nome2}</p>}

        {editando ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="text-xs font-semibold text-suave">Data/Hora</span>
                <input
                  type="datetime-local"
                  className="mt-1 h-8 w-full rounded border border-borda bg-fundo px-2 text-sm"
                  value={valores.dataHora}
                  onChange={(e) => aoMudar({ ...valores, dataHora: e.target.value })}
                />
              </label>
              <label>
                <span className="text-xs font-semibold text-suave">Campo</span>
                <input
                  list="campos-eliminatoria"
                  maxLength={40}
                  placeholder="ex.: Campo 1A"
                  className="mt-1 h-8 w-full rounded border border-borda bg-fundo px-2 text-sm"
                  value={valores.localId}
                  onChange={(e) => aoMudar({ ...valores, localId: e.target.value })}
                />
                <datalist id="campos-eliminatoria">
                  {Array.from(
                    new Set([
                      ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`Campo ${n}`, `Campo ${n}A`, `Campo ${n}B`]),
                      ...Object.values(mapLocais),
                    ])
                  ).map((nome) => (
                    <option key={nome} value={nome} />
                  ))}
                </datalist>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                onClick={aoGuardar}
                disabled={carregando}
                className="flex-1 rounded-lg bg-vitoria px-3 py-2 text-sm font-semibold text-vitoria-texto transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                ✅ Guardar
              </button>
              <button
                onClick={aoCancelar}
                className="flex-1 rounded-lg border border-borda px-3 py-2 text-sm font-semibold transition-colors hover:bg-fundo"
              >
                ✕ Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={aoEditar}
            className="rounded-lg bg-clube/10 px-3 py-2 text-sm font-semibold text-clube transition-colors hover:bg-clube/20"
          >
            ✏️ Editar
          </button>
        )}
      </div>
    </div>
  );
}
