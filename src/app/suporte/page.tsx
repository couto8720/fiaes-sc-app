import type { Metadata } from "next";
import Link from "next/link";
import { FormSuporte } from "./FormSuporte";

export const metadata: Metadata = {
  title: "Suporte",
  description: "Envia um problema, uma sugestão ou um pedido de ajuda aos responsáveis da app do Fiães SC.",
};

export default function PaginaSuporte() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-3xl font-black tracking-tight">Suporte</h1>
      <p className="mb-6 text-suave">
        Encontraste um problema, tens uma sugestão ou precisas de ajuda com a app? Escreve-nos aqui. As mensagens
        chegam aos responsáveis da app; se quiseres resposta, deixa o teu email.
      </p>
      <div className="rounded-2xl border border-borda bg-superficie p-4 md:p-6">
        <FormSuporte />
      </div>
      <p className="mt-4 text-xs text-suave">
        Não escrevas dados pessoais que não sejam precisos. Vê como tratamos os dados na{" "}
        <Link href="/privacidade" className="font-semibold hover:underline">
          política de privacidade
        </Link>
        .
      </p>
    </div>
  );
}
