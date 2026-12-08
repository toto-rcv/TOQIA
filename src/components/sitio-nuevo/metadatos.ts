import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { getPathname } from "@/i18n/navegacion";
import { IDIOMAS, type Idioma } from "@/i18n/locales";
import { sitioUrl } from "@/lib/utils";

/** El dominio público del sitio comercial. */
const DOMINIO_PUBLICO = "https://toqia.es";

/**
 * La URL base para los enlaces que leen Google, WhatsApp, Facebook, etc.
 *
 * Sale de `NEXT_PUBLIC_APP_URL`, pero si esa variable falta o apunta a
 * `localhost` (un build sin la variable cargada), una vista previa con la
 * imagen en `http://localhost:3000/...` se rompe en todos los chats. En ese
 * caso se usa el dominio público.
 */
function urlPublica(): string {
  const base = sitioUrl();
  return /localhost|127\.0\.0\.1/.test(base) ? DOMINIO_PUBLICO : base;
}

/**
 * La imagen de la vista previa al compartir un enlace (WhatsApp, Facebook,
 * LinkedIn, X…). 1200×630 es el tamaño que todas recortan bien, y pesa menos
 * de 300 KB, que es donde WhatsApp empieza a no mostrarla.
 */
const IMAGEN_COMPARTIR = { ruta: "/og/toqia-og.jpg", ancho: 1200, alto: 630 };

/**
 * Título, descripción, `hreflang` y vista previa al compartir de una página del
 * sitio. Cada página declara sus siete versiones: es la señal que usa Google
 * para no tratar `/en/club` como un duplicado de `/es/club`.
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
  const imagen = {
    url: `${base}${IMAGEN_COMPARTIR.ruta}`,
    width: IMAGEN_COMPARTIR.ancho,
    height: IMAGEN_COMPARTIR.alto,
    alt: t("imagenAlt"),
    type: "image/jpeg",
  };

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
    openGraph: {
      title: titulo,
      description: descripcion,
      url: url(locale),
      siteName: "TOQIA",
      locale,
      type: "website",
      images: [imagen],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descripcion,
      images: [imagen.url],
    },
  };
}
