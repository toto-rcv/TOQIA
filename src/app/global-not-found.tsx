import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { getLocale, getTranslations } from "next-intl/server";

import { Pagina404 } from "@/components/sitio-nuevo/pagina-404";
import { vistaPrevia } from "@/lib/vista-previa";

/**
 * El 404 de cualquier URL que no existe fuera del sitio (`/hola`, `/pt`…).
 *
 * Hace falta porque la app tiene dos layouts raíz —`(app)` y `(sitio)`— y un
 * `not-found.tsx` en la raíz no tendría `<html>` donde dibujarse. Next lo
 * habilita con `experimental.globalNotFound` (ver next.config.ts).
 *
 * El idioma sale de la cookie o del navegador, igual que en las páginas de
 * la pulsera (ver src/i18n/request.ts).
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Sitio404");
  return { title: t("metaTitulo"), robots: { index: false }, ...vistaPrevia("logo") };
}

export default async function NoEncontradaGlobal() {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <Pagina404 locale={locale} />
      </body>
    </html>
  );
}
