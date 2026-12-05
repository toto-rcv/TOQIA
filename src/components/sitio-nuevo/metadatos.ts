import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { getPathname } from "@/i18n/navegacion";
import { IDIOMAS, type Idioma } from "@/i18n/locales";
import { sitioUrl } from "@/lib/utils";

/**
 * Título, descripción y `hreflang` de una página del sitio. Cada página
 * declara sus siete versiones: es la señal que usa Google para no tratar
 * `/en/club` como un duplicado de `/es/club`.
 */
export async function metadatosDePagina(
  locale: Idioma,
  pagina: "inicio" | "club"
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SitioComun.meta" });
  const href = pagina === "inicio" ? "/" : "/club";
  const base = sitioUrl();
  const url = (idioma: Idioma) => `${base}${getPathname({ href, locale: idioma })}`;
  return {
    title: { absolute: t(`${pagina}Titulo`) },
    description: t(`${pagina}Descripcion`),
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(IDIOMAS.map((i) => [i, url(i)])),
        "x-default": pagina === "inicio" ? `${base}/` : url("es"),
      },
    },
    openGraph: {
      title: t(`${pagina}Titulo`),
      description: t(`${pagina}Descripcion`),
      url: url(locale),
      siteName: "TOQIA",
      locale,
      type: "website",
    },
  };
}
