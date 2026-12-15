import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { exigirSuperAdmin } from "@/lib/sessao";
import { TIPOS_SUPORTE } from "@/lib/validacao";
import { apagarMensagemSuporte, marcarMensagemSuporte } from "@/app/admin/acoes/suporte";
import { Esqueleto } from "@/components/Esqueleto";

export const metadata: Metadata = { title: "Suporte" };

const rotuloTipo = (tipo: string) => TIPOS_SUPORTE.find((t) => t.valor === tipo)?.rotulo ?? tipo;

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" });

const classeBotao = "rounded-lg border border-borda px-3 py-1.5 text-xs font-semibold text-suave transition hover:bg-fundo hover:text-texto";

export default function PaginaSuporte() {
  return (
    <>
      <h1 className="mb-1 text-2xl font-black tracking-tight">Suporte</h1>
      <p className="mb-4 text-sm text-suave">Mensagens enviadas pelo site em /suporte (problemas, sugestões e pedidos de ajuda).</p>
      <Suspense fallback={<Esqueleto cartoes={2} />}>
        <ListaMensagens />
      </Suspense>
    </>
  );
}

async function ListaMensagens() {
  await exigirSuperAdmin();
  const supabase = await createClient();
  const { data: mensagens, error } = await supabase
    .from("mensagens_suporte")
    .select("*")
    .order("resolvida")
    .order("criada_em", { ascending: false })
    .limit(200);

  if (error) return <p className="rounded-xl bg-derrota/10 px-4 py-3 text-sm text-derrota">Não foi possível ler as mensagens.</p>;
  if (!mensagens?.length) return <p className="rounded-xl border border-borda bg-superficie p-4 text-suave">Ainda não há mensagens.</p>;

  const porResolver = mensagens.filter((m) => !m.resolvida).length;

  return (
    <>
      <p className="mb-3 text-sm font-semibold">{porResolver === 1 ? "1 por resolver" : `${porResolver} por resolver`}</p>
      <ul className="divide-y divide-borda overflow-hidden rounded-xl border border-borda bg-superficie">
        {mensagens.map((m) => (
          <li key={m.id} className={`space-y-2 p-4 ${m.resolvida ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-clube/10 px-2 py-0.5 font-semibold text-clube dark:bg-destaque/10 dark:text-destaque">
                {rotuloTipo(m.tipo)}
              </span>
              {m.resolvida && <span className="rounded bg-borda px-2 py-0.5 font-semibold text-suave">Resolvida</span>}
              <span className="text-suave">{dataHora(m.criada_em)}</span>
              {m.user_id && <span className="text-suave">· com conta</span>}
            </div>
            <p className="whitespace-pre-wrap break-words text-sm">{m.mensagem}</p>
            {m.email && (
              <p className="text-sm">
                <a href={`mailto:${m.email}`} className="font-semibold text-clube hover:underline dark:text-destaque">
                  {m.email}
                </a>
              </p>
            )}
            <div className="flex gap-2">
              <form action={marcarMensagemSuporte}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="resolvida" value={m.resolvida ? "nao" : "sim"} />
                <button className={classeBotao}>{m.resolvida ? "Reabrir" : "Marcar como resolvida"}</button>
              </form>
              <form action={apagarMensagemSuporte}>
                <input type="hidden" name="id" value={m.id} />
                <button className={`${classeBotao} hover:text-derrota`}>Apagar</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
