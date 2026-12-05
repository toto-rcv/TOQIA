import type { MetadataRoute } from "next";

import { getPathname } from "@/i18n/navegacion";
import { IDIOMAS } from "@/i18n/locales";
import { sitioUrl } from "@/lib/utils";

/**
 * Dos páginas públicas (Inicio y Club), cada una en siete idiomas.
 *
 * Cada entrada declara sus alternativas: es la misma información que el
 * `hreflang` del `<head>`, repetida acá porque Google acepta las dos vías y
 * tenerlas de acuerdo es lo que evita que trate `/en` y `/it` como contenido
 * duplicado de `/`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = sitioUrl();
  const paginas = [
    { href: "/", prioridad: 1 },
    { href: "/club", prioridad: 0.9 },
  ] as const;

  return paginas.flatMap(({ href, prioridad }) => {
    const url = (idioma: (typeof IDIOMAS)[number]) =>
      `${base}${getPathname({ href, locale: idioma })}`;
    const languages = Object.fromEntries(IDIOMAS.map((i) => [i, url(i)]));
    return IDIOMAS.map((idioma) => ({
      url: url(idioma),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: idioma === "es" ? prioridad : prioridad - 0.2,
      alternates: { languages },
    }));
  });
}
