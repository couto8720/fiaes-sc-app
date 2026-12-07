"use client";

import Link from "next/link";
import { LogIn } from "lucide-react";
import { abrirBoasVindas } from "./EcraBoasVindas";

/**
 * Botão "Entrar" do cabeçalho: abre o ecrã Entrar / Criar conta / Instalar.
 * Sem JavaScript continua a ser um link para /conta.
 */
export function BotaoEntrar({ className }: { className: string }) {
  return (
    <Link
      href="/conta"
      onClick={(e) => {
        e.preventDefault();
        abrirBoasVindas();
      }}
      className={className}
    >
      <LogIn size={16} aria-hidden />
      Entrar
    </Link>
  );
}
