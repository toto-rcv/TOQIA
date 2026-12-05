import { getLocale } from "next-intl/server";

import { Pagina404 } from "@/components/sitio-nuevo/pagina-404";

/** Un `notFound()` en el área interna (vista previa, estados de pulsera…). */
export default async function NoEncontradaApp() {
  const locale = await getLocale();
  return <Pagina404 locale={locale} />;
}
