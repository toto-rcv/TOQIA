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
 * Las imágenes de la vista previa al compartir un enlace (WhatsApp, Facebook,
 * LinkedIn, X…). 1200×630 es el tamaño que todas recortan bien, y pesan menos
 * de 300 KB, que es donde WhatsApp empieza a no mostrarlas.
 *
 * - `logo`: el sitio comercial (toqia.es, Inicio y Club en los siete idiomas).
 * - `banner`: la entrada de clientes, toqia.es/empresa.
 */
const IMAGENES_COMPARTIR = {
  logo: { ruta: "/og/toqia-logo.jpg", ancho: 1200, alto: 630 },
  banner: { ruta: "/og/toqia-og.jpg", ancho: 1200, alto: 630 },
} as const;

function imagenCompartir(
  base: string,
  cual: keyof typeof IMAGENES_COMPARTIR,
  alt: string
) {
  const i = IMAGENES_COMPARTIR[cual];
  return { url: `${base}${i.ruta}`, width: i.ancho, height: i.alto, alt, type: "image/jpeg" };
}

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
  const imagen = imagenCompartir(base, "logo", t("imagenLogoAlt"));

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

/**
 * La vista previa de toqia.es/empresa, la entrada de los clientes al panel.
 * Usa el texto de Inicio con el banner. No se indexa: es una puerta, no una
 * página para buscadores.
 */
export async function metadatosDeEmpresa(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "SitioComun.meta" });
  const base = urlPublica();
  const titulo = t("inicioTitulo");
  const descripcion = t("inicioDescripcion");
  const imagen = imagenCompartir(base, "banner", t("imagenAlt"));
  return {
    metadataBase: new URL(base),
    title: { absolute: titulo },
    description: descripcion,
    robots: { index: false },
    openGraph: {
      title: titulo,
      description: descripcion,
      url: `${base}/empresa`,
      siteName: "TOQIA",
      type: "website",
      images: [imagen],
    },
    twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [imagen.url] },
  };
}

/**
 * Los servicios que leen una página para armar la vista previa de un enlace.
 * No inician sesión ni siguen el flujo de la app: solo necesitan las etiquetas
 * del `<head>`.
 */
const LECTORES_DE_VISTA_PREVIA =
  /WhatsApp|facebookexternalhit|Facebot|meta-externalagent|Twitterbot|LinkedInBot|Slackbot|TelegramBot|Discordbot|Pinterest|SkypeUriPreview|Iframely|Embedly|redditbot|vkShare|Viber|Snapchat|bitlybot|Google-PageRenderer/i;

export function esLectorDeVistaPrevia(userAgent: string | null): boolean {
  return !!userAgent && LECTORES_DE_VISTA_PREVIA.test(userAgent);
}
