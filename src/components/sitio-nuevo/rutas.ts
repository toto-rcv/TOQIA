import { getPathname } from "@/i18n/navegacion";
import { IDIOMA_POR_DEFECTO, esIdioma, type Idioma } from "@/i18n/locales";

/**
 * Las dos páginas del sitio comercial en un idioma: `/es` y `/es/club`.
 *
 * Los enlaces entre Inicio y Club son `<a>` comunes y no el `Link` de Next a
 * propósito: cada página trae su propia hoja de estilos, y una recarga completa
 * garantiza que no se mezclen.
 */
export function rutasDelSitio(locale: string) {
  const idioma: Idioma = esIdioma(locale) ? locale : IDIOMA_POR_DEFECTO;
  return {
    idioma,
    inicio: getPathname({ href: "/", locale: idioma }),
    club: getPathname({ href: "/club", locale: idioma }),
  };
}

export type PaginaDelSitio = "inicio" | "club";
