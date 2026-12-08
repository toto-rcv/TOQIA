import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getPathname } from "@/i18n/navegacion";
import { IDIOMAS, type Idioma } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { sitioUrl } from "@/lib/utils";
import { vistaPrevia } from "@/lib/vista-previa";

/**
 * El layout raíz del sitio comercial. Ver la nota en `(app)/layout.tsx` sobre
 * por qué son dos y no uno.
 *
 * No carga `globals.css` (Tailwind): Inicio y Club traen su propia hoja de
 * estilos (`sitio-inicio.css`, `sitio-club.css`), que es la del diseño elegido.
 */

/**
 * Las siete variantes del sitio (`/es`, `/en`, `/it`, `/fr`, `/de`, `/nl`,
 * `/ru`) se generan en el build a partir de `IDIOMAS`. `setRequestLocale` es
 * lo que lo hace posible: le dice a next-intl cuál es el idioma sin tener que
 * mirar cookies ni headers, que es lo que volvería dinámica la página.
 */
export function generateStaticParams() {
  return IDIOMAS.map((locale) => ({ locale }));
}

/**
 * Solo existen los siete idiomas de arriba. Sin esto, `/hola` entraría acá
 * como si "hola" fuera un idioma y el 404 saldría de este layout, que no puede
 * dibujarlo; así no coincide con ninguna ruta y lo atiende
 * `src/app/global-not-found.tsx`.
 */
export const dynamicParams = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#13202A",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Sitio.meta" });
  const base = sitioUrl();

  /**
   * `hreflang`. Es la única señal que Google usa de verdad para saber que
   * estas tres URLs son la misma página en distintos idiomas — el atributo
   * `lang` del `<html>` lo ignora. Sin esto trataría a `/en` y a `/it` como
   * contenido duplicado de `/`.
   *
   * `x-default` apunta a `/`, que con `localePrefix: "always"` no es una
   * página sino la puerta que redirige según el idioma del visitante. Es
   * justo lo que `x-default` significa: "para quien no encaje en ninguna de
   * las anteriores, entrá por acá".
   */
  const alternates = Object.fromEntries(
    IDIOMAS.map((idioma) => [
      idioma,
      `${base}${getPathname({ href: "/", locale: idioma })}`,
    ])
  );

  return {
    title: { default: t("titulo"), template: "%s · Toqia" },
    description: t("descripcion"),
    metadataBase: new URL(base),
    icons: {
      icon: "/marca/toqia-isotipo.webp",
    },
    // Vista previa al compartir: el logo (Inicio y Club la completan con su texto).
    ...vistaPrevia("logo"),
    alternates: {
      canonical: `${base}${getPathname({ href: "/", locale: locale as Idioma })}`,
      languages: { ...alternates, "x-default": `${base}/` },
    },
  };
}

export default async function SitioLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Una URL como /de no existe: mejor un 404 que servirle la home en
  // castellano bajo una dirección que promete alemán.
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  return (
    // suppressHydrationWarning: el script de abajo agrega la clase `js` al
    // <html> antes de que React hidrate.
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Marca que hay JavaScript antes de pintar, para que los bloques que
            se revelan al hacer scroll arranquen ocultos y no parpadeen. Si el
            JS de la página no llega en 4 s, se quita y todo queda visible.
            También levanta el telón de llegada cuando se viene de la otra
            página en un navegador sin transiciones entre documentos. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var h=document.documentElement;h.classList.add('js');setTimeout(function(){if(!h.classList.contains('m-listo'))h.classList.remove('js')},4000);try{if(sessionStorage.getItem('tq-telon')){sessionStorage.removeItem('tq-telon');h.classList.add('tq-telon');setTimeout(function(){h.classList.remove('tq-telon')},1200)}}catch(e){}",
          }}
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
