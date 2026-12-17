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

// App instalada no telemóvel: fechar a app NÃO termina a sessão (só o site no browser é que pede login outra vez).
// - A app abre em /?origem=app (start_url e atalhos do manifest).
// - Com a app aberta (display-mode standalone), PresencaSessao grava a marca COOKIE_APP, que dura 400 dias.
//   No iPhone a app tem cookies próprios, separados do Safari; no Android partilha-os com o Chrome,
//   por isso o site aberto no browser apaga a marca (e aí volta a valer a regra da presença).
export const COOKIE_APP = "fiaes-app";
export const PARAMETRO_APP = "origem";
export const VALOR_APP = "app";

export const OPCOES_COOKIE_APP = {
  ...OPCOES_COOKIE_PRESENCA,
  maxAge: 400 * 24 * 60 * 60,
};

/** O pedido vem da app instalada (abriu agora em ?origem=app, ou tem a marca da app). */
export function pedidoDaApp(origem: string | null | undefined, marca: string | undefined) {
  return origem === VALOR_APP || marca === "1";
}

export function presencaRecente(valor: string | undefined, agora = Date.now()) {
  const quando = Number(valor);
  return Number.isFinite(quando) && quando > 0 && agora - quando <= LIMITE_PRESENCA_MS;
}

// Há cookies de login a ser gravados (e não apenas apagados, como ao terminar sessão)?
export function gravaSessao(cookies: { value: string; options?: { maxAge?: number } }[]) {
  return cookies.some(({ value, options }) => value !== "" && !(options?.maxAge !== undefined && options.maxAge <= 0));
}
