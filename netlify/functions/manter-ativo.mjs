// Função agendada do Netlify: de 3 em 3 dias faz uma leitura simples à base de dados.
// No plano gratuito, o Supabase pausa o projeto ao fim de 7 dias sem atividade (ex.: nas férias);
// com esta leitura isso não acontece.
// Usa a chave pública (a leitura de "escaloes" é pública pelo RLS), por isso não precisa de segredo.
// Só corre na versão instalada no servidor (não em deploy previews). Logs: Netlify → Logs → Functions.

export default async function manterAtivo() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    console.error("[manter-ativo] Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    return new Response("Supabase não configurado", { status: 500 });
  }

  const resposta = await fetch(`${url.replace(/\/$/, "")}/rest/v1/escaloes?select=id&limit=1`, {
    headers: { apikey: chave },
  });
  if (!resposta.ok) {
    console.error(`[manter-ativo] O Supabase respondeu ${resposta.status}: ${await resposta.text()}`);
    return new Response("Falhou", { status: 502 });
  }

  console.log(`[manter-ativo] ok ${new Date().toISOString()}`);
  return new Response("ok");
}

// Às 07:00 UTC, de 3 em 3 dias (dias 1, 4, 7, ... de cada mês).
export const config = { schedule: "0 7 */3 * *" };
