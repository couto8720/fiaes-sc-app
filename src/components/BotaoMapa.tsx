import { MapPin, Navigation } from "lucide-react";
import { linkDoMapa } from "@/lib/mapa";

/**
 * Link que abre o local logo no Google Maps (num separador novo; no telemóvel, na app do Google Maps).
 */
export function BotaoMapa({
  mapsUrl,
  nomeLocal,
  variante = "link",
}: {
  mapsUrl: string | null;
  nomeLocal: string;
  /** "link": pequeno, nos cartões dos jogos. "botao": grande, na página do jogo. */
  variante?: "link" | "botao";
}) {
  return (
    <a
      href={linkDoMapa(mapsUrl, nomeLocal)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Abrir ${nomeLocal} no Google Maps`}
      className={
        variante === "botao"
          ? "flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-clube font-semibold text-clube-texto"
          : "relative z-10 inline-flex shrink-0 items-center gap-1 font-semibold text-clube hover:underline dark:text-destaque"
      }
    >
      {variante === "botao" ? <MapPin size={18} aria-hidden /> : <Navigation size={14} aria-hidden />}
      {variante === "botao" ? "Como chegar" : "Ver mapa"}
    </a>
  );
}
