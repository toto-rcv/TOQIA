import { ChevronDown } from "lucide-react";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";

import { BANDERAS } from "@/components/ui/banderas";
import { cambiarIdioma } from "@/i18n/acciones";
import { IDIOMAS, NOMBRE_DE_IDIOMA, type Idioma } from "@/i18n/locales";

import { VolverAInput } from "@/components/landing/volver-a-input";

export async function SelectorIdioma({
  volverA,
  tono = "landing",
  align = "right",
}: {
  volverA?: string;
  /** "landing" = dorado sobre la portada. "carta" = champagne sobre el negro. */
  tono?: "landing" | "carta";
  align?: "left" | "right";
}) {
  const [actual, t] = await Promise.all([
    getLocale(),
    getTranslations("Idioma"),
  ]);

  const BanderaActual = BANDERAS[actual as Idioma] ?? BANDERAS.es;

  // "landing": cristal blanco sobre la foto de portada.
  // "carta": píldora blanca sobre el fondo blanco roto de la carta.
  const marco =
    tono === "landing"
      ? "border-white/40 bg-white/15 text-white backdrop-blur-md"
      : "border-tq-cream-border bg-white text-tq-ink shadow-[0_1px_2px_rgba(20,24,33,0.06)] dark:border-ex-border dark:bg-ex-surface dark:text-ex-text";
  const panel = "border-tq-cream-border bg-white dark:border-ex-border dark:bg-ex-surface";
  const opcion = "text-tq-ink hover:bg-tq-cream dark:text-ex-text dark:hover:bg-ex-elevated";
  const opcionActual = "bg-tq-blue-wash font-semibold text-tq-blue dark:bg-ex-blue-wash dark:text-ex-blue-deep";

  return (
    <details className="group relative">
      <summary
        aria-label={t("elegir")}
        className={`flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-pill border px-2.5 [&::-webkit-details-marker]:hidden ${marco}`}
      >
        <BanderaActual />
        <ChevronDown
          className="size-4 transition-transform group-open:rotate-180"
          strokeWidth={2}
          aria-hidden
        />
      </summary>

      <form
        action={cambiarIdioma}
        className={`tq-anim-menu absolute ${align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"} top-[calc(100%+8px)] z-50 min-w-[190px] overflow-hidden rounded-2xl border p-1.5 shadow-[0_20px_44px_-16px_rgba(15,20,30,0.45)] ${panel}`}
      >
        <VolverAInput initialVolverA={volverA} />

        {IDIOMAS.map((idioma) => {
          const esActual = idioma === (actual as Idioma);
          const Bandera = BANDERAS[idioma];

          return (
            <button
              key={idioma}
              type="submit"
              name="idioma"
              value={idioma}
              lang={idioma}
              aria-current={esActual ? "true" : undefined}
              data-evento="idioma"
              data-detalle={idioma}
              className={
                "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-left text-[14px] transition-colors " +
                (esActual ? opcionActual : opcion)
              }
            >
              <Bandera />
              {NOMBRE_DE_IDIOMA[idioma]}
            </button>
          );
        })}
      </form>
    </details>
  );
}
