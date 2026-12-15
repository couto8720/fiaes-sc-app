// O @supabase/ssr grava os cookies de login com validade de 400 dias, o que mantém a
// pessoa com sessão iniciada mesmo depois de fechar o browser. Aqui tiramos a validade
// (maxAge/expires) para que passem a ser cookies de sessão, apagados quando o browser
// fecha. Os cookies a apagar (maxAge 0, ex.: ao terminar sessão) ficam como estão.
type OpcoesCookie = {
  maxAge?: number;
  expires?: Date;
  [chave: string]: unknown;
};

export function cookieDeSessao<T extends OpcoesCookie>(opcoes: T): T {
  if (opcoes?.maxAge !== undefined && opcoes.maxAge <= 0) return opcoes;
  const resto = { ...opcoes };
  delete resto.maxAge;
  delete resto.expires;
  return resto;
}
