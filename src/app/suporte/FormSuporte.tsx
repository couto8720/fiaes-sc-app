"use client";

import { useActionState } from "react";
import { ESTADO_INICIAL } from "@/app/admin/acoes/tipos";
import { BotaoSubmeter, Campo, Mensagem, classeInput } from "@/components/admin/ui";
import { TIPOS_SUPORTE } from "@/lib/validacao";
import { enviarMensagemSuporte } from "./acoes";

export function FormSuporte() {
  const [estado, acao] = useActionState(enviarMensagemSuporte, ESTADO_INICIAL);
  const v = (k: string) => estado.valores?.[k] ?? "";
  const e = estado.erros ?? {};

  return (
    <form action={acao} className="space-y-4" noValidate>
      {estado.erro && <Mensagem tipo="erro">{estado.erro}</Mensagem>}
      {estado.ok && <Mensagem tipo="ok">{estado.ok}</Mensagem>}

      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 block text-sm font-semibold">Tipo de mensagem</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {TIPOS_SUPORTE.map((t) => (
            <label
              key={t.valor}
              className="flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-borda bg-superficie px-3 text-sm font-semibold has-[:checked]:border-clube has-[:checked]:bg-clube/10 dark:has-[:checked]:border-destaque dark:has-[:checked]:bg-destaque/10"
            >
              <input
                type="radio"
                name="tipo"
                value={t.valor}
                defaultChecked={(v("tipo") || "problema") === t.valor}
                className="accent-clube"
              />
              {t.rotulo}
            </label>
          ))}
        </div>
        {e.tipo && <p className="text-sm font-medium text-derrota">{e.tipo}</p>}
      </fieldset>

      <Campo rotulo="Mensagem" nome="mensagem" erro={e.mensagem} ajuda="Explica o que aconteceu ou o que gostavas de ver na app (até 2000 caracteres).">
        <textarea
          id="mensagem"
          name="mensagem"
          defaultValue={v("mensagem")}
          rows={6}
          maxLength={2000}
          required
          aria-invalid={Boolean(e.mensagem)}
          aria-describedby={e.mensagem ? "mensagem-erro" : undefined}
          className={`${classeInput} h-auto py-3`}
        />
      </Campo>

      <Campo rotulo="Email para resposta (opcional)" nome="email" erro={e.email} ajuda="Só é usado para te respondermos a esta mensagem.">
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={v("email")}
          maxLength={254}
          aria-invalid={Boolean(e.email)}
          aria-describedby={e.email ? "email-erro" : undefined}
          className={classeInput}
        />
      </Campo>

      {/* Campo isco para robôs: escondido das pessoas e dos leitores de ecrã. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="site">Não preencher</label>
        <input id="site" name="site" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <BotaoSubmeter>Enviar mensagem</BotaoSubmeter>
    </form>
  );
}
