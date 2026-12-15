// "Presença": um cookie que diz que o site está aberto num separador.
// Enquanto houver um separador aberto com sessão, o browser renova-o a cada INTERVALO_PRESENCA_MS
// (components/PresencaSessao.tsx). Se chegar um pedido com sessão mas sem presença recente,
// o separador foi fechado e a pessoa voltou depois: o proxy termina a sessão.
// Não é uma medida de segurança (o cookie pode ser escrito à mão); só evita ficar com sessão
// iniciada depois de fechar o site.
export const COOKIE_PRESENCA = "fiaes-presenca";
export const INTERVALO_PRESENCA_MS = 30_000;
// Folga para os separadores em segundo plano, onde o browser só corre temporizadores uma vez por minuto.
export const LIMITE_PRESENCA_MS = 2 * 60_000;
// Ao fechar o separador (pagehide), a presença fica a valer só mais isto: chega para um recarregar
// ou para abrir outra página do site, mas quem fechar o site e voltar depois já não tem sessão.
export const FOLGA_SAIDA_MS = 10_000;

export const OPCOES_COOKIE_PRESENCA = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  httpOnly: false,
};

export function presencaRecente(valor: string | undefined, agora = Date.now()) {
  const quando = Number(valor);
  return Number.isFinite(quando) && quando > 0 && agora - quando <= LIMITE_PRESENCA_MS;
}

// Há cookies de login a ser gravados (e não apenas apagados, como ao terminar sessão)?
export function gravaSessao(cookies: { value: string; options?: { maxAge?: number } }[]) {
  return cookies.some(({ value, options }) => value !== "" && !(options?.maxAge !== undefined && options.maxAge <= 0));
}
