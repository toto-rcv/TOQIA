import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

// Anton, la tipografía de los títulos de la carta. Viene como paquete de npm
// con el .woff2 adentro, así que se sirve desde nuestro propio dominio: ni el
// build ni el navegador del cliente le piden nada a Google.
import "@fontsource/anton/latin-400.css";
import "../globals.css";

import { SCRIPT_TEMA } from "@/lib/tema";
import { urlPublica, vistaPrevia } from "@/lib/vista-previa";

/**
 * El layout de todo lo que no es el sitio comercial: los tres paneles, el
 * login, la landing del restaurante, la carta y las pantallas de estado.
 *
 * Son **dos layouts raíz**, no uno. El grupo `(app)` y el grupo `(sitio)`
 * tienen cada uno su `<html>`, y ninguno de los dos cuelga del otro. El motivo
 * es el atributo `lang`: el sitio comercial existe en tres idiomas y su `<html
 * lang>` tiene que decir cuál es, mientras que esta mitad es siempre en
 * castellano en su chrome. Con un solo layout arriba habría que leer el idioma
 * del pedido para decidirlo, y eso volvería dinámica la home comercial, que
 * hoy se prerenderiza estática en los tres idiomas.
 *
 * Los paréntesis no aparecen en la URL: `/admin` sigue siendo `/admin`.
 */

export const metadata: Metadata = {
  // `template` deja que cada página ponga solo su nombre. El `default` es para
  // las pocas pantallas de esta mitad que no declaran título propio.
  title: { default: "Toqia", template: "%s · Toqia" },
  metadataBase: new URL(urlPublica()),
  // Vista previa al compartir: el logo, salvo en las páginas de empresas, que
  // ponen el banner (ver lib/vista-previa.ts).
  ...vistaPrevia("logo"),
  icons: {
    icon: "/marca/toqia-isotipo.webp",
  },
  // El noindex no se declara global: lo pone cada sección en su propio layout,
  // más src/app/robots.ts. Ver la nota en el layout del sitio comercial.
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // La landing se abre casi siempre desde un celular.
  themeColor: "#070A0F",
};

import { getLocale, getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    // suppressHydrationWarning: el script del tema le agrega la clase `dark`
    // a <html> antes de hidratar, en las rutas del panel.
    <html
      lang={locale}
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      {/* Varias extensiones de Chrome (ColorZilla, gestores de contraseñas,
          traductores) le agregan atributos al <body> antes de que React
          hidrate, y React lo reporta como un error de hidratación que no es
          culpa de la app y que el usuario no puede arreglar. Esto silencia la
          comparación en este nodo puntual, no en el resto del árbol. */}
      <body suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
