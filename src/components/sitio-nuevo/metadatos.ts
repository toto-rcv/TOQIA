import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { getPathname } from "@/i18n/navegacion";
import { IDIOMAS, type Idioma } from "@/i18n/locales";
import { urlPublica, vistaPrevia } from "@/lib/vista-previa";

export { esLectorDeVistaPrevia } from "@/lib/vista-previa";

/**
 * Título, descripción, `hreflang` y vista previa al compartir (con el logo) de
 * una página del sitio. Cada página declara sus siete versiones: es la señal
 * que usa Google para no tratar `/en/club` como un duplicado de `/es/club`.
 */
export async function metadatosDePagina(
  locale: Idioma,
  pagina: "inicio" | "club"
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SitioComun.meta" });
  const href = pagina === "inicio" ? "/" : "/club";
  const base = urlPublica();
  const url = (idioma: Idioma) => `${base}${getPathname({ href, locale: idioma })}`;
  const titulo = t(`${pagina}Titulo`);
  const descripcion = t(`${pagina}Descripcion`);
  const previa = vistaPrevia("logo", { titulo, descripcion, url: url(locale), alt: t("imagenLogoAlt") });

  return {
    metadataBase: new URL(base),
    title: { absolute: titulo },
    description: descripcion,
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(IDIOMAS.map((i) => [i, url(i)])),
        "x-default": pagina === "inicio" ? `${base}/` : url("es"),
      },
    },
    openGraph: { ...previa.openGraph, locale },
    twitter: previa.twitter,
  };
}

/**
 * La vista previa de las páginas de empresas (/empresa, /login, /validar…):
 * el texto de Inicio con el banner. No se indexan: son puertas, no páginas
 * para buscadores.
 */
export async function metadatosDeEmpresa(locale: string, ruta = "/empresa"): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SitioComun.meta" });
  const base = urlPublica();
  const titulo = t("inicioTitulo");
  const descripcion = t("inicioDescripcion");
  return {
    metadataBase: new URL(base),
    title: { absolute: titulo },
    description: descripcion,
    robots: { index: false },
    ...vistaPrevia("banner", { titulo, descripcion, url: `${base}${ruta}`, alt: t("imagenAlt") }),
  };
}
