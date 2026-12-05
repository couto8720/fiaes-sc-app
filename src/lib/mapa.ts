// Mapa dentro da app: converte o link do Google Maps de um local num mapa embutido (sem chave de API).
// Funções puras, testadas em tests/mapa.test.ts.

/** O que procurar no mapa: o "query"/"q" do link do Google Maps, ou o nome do local. */
export function pesquisaDoMapa(mapsUrl: string | null | undefined, nomeLocal: string): string {
  try {
    const u = new URL(mapsUrl ?? "");
    const q = u.searchParams.get("query") ?? u.searchParams.get("q");
    if (q?.trim()) return q.trim();
  } catch {
    // link inválido ou vazio: usa o nome
  }
  return nomeLocal.trim();
}

/** Endereço do mapa para pôr numa janela (iframe) dentro da app. Com chave: usa a API oficial (melhor qualidade). Sem chave: usa o formulário do Google Maps. */
export function urlMapaEmbutido(mapsUrl: string | null | undefined, nomeLocal: string, chaveAPI?: string): string {
  const pesquisa = pesquisaDoMapa(mapsUrl, nomeLocal);
  if (chaveAPI?.trim()) {
    return `https://www.google.com/maps/embed/v1/search?key=${encodeURIComponent(chaveAPI)}&q=${encodeURIComponent(pesquisa)}`;
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(pesquisa)}&output=embed`;
}

/** Endereços que se aceitam como link do Google Maps (o resto é trocado por uma pesquisa pelo nome). */
function eLinkGoogleMaps(u: URL): boolean {
  const host = u.hostname.toLowerCase();
  if (host === "maps.app.goo.gl") return true;
  if (host === "goo.gl") return u.pathname.startsWith("/maps");
  if (/^maps\.google\.[a-z.]+$/.test(host)) return true;
  return /^(www\.)?google\.[a-z.]+$/.test(host) && u.pathname.startsWith("/maps");
}

/** Link que abre o local logo no Google Maps (no telemóvel abre a app do Google Maps, se estiver instalada). */
export function linkDoMapa(mapsUrl: string | null | undefined, nomeLocal: string): string {
  try {
    const u = new URL(mapsUrl ?? "");
    if (u.protocol === "https:" && eLinkGoogleMaps(u)) return u.toString();
  } catch {
    // link inválido ou vazio: pesquisa pelo nome
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pesquisaDoMapa(mapsUrl, nomeLocal))}`;
}

/** Link para abrir o Google Maps Directions (pedir direções com GPS). */
export function linkSeguro(mapsUrl: string | null | undefined, nomeLocal: string): string {
  const pesquisa = pesquisaDoMapa(mapsUrl, nomeLocal);
  // Usar Directions API para que abra com GPS turn-by-turn, não só search
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pesquisa)}`;
}
