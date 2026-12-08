import type { Metadata } from "next";

import { sitioUrl } from "@/lib/utils";

/**
 * La vista previa de un enlace al compartirlo (WhatsApp, Facebook, LinkedIn,
 * Telegram, X…): qué imagen sale según la dirección.
 *
 * - `banner` (la cafetería): todo lo que es de empresas — /empresa, /login,
 *   /admin, /panel, /distribuidor, /validar y /vista-previa.
 * - `logo`: todo lo demás — la web en los siete idiomas, el Club, el 404, las
 *   páginas de los locales (/r/…) y la cuenta del cliente.
 *
 * Las dos son 1200×630 y pesan menos de 300 KB, que es donde WhatsApp empieza
 * a no mostrarlas.
 */
export const IMAGENES_COMPARTIR = {
  logo: { ruta: "/og/toqia-logo.jpg", alt: "TOQIA. Tu negocio a un toque." },
  banner: {
    ruta: "/og/toqia-og.jpg",
    alt: "TOQIA: Que te descubran. Que te elijan. Que vuelvan.",
  },
} as const;

export type ImagenCompartir = keyof typeof IMAGENES_COMPARTIR;

/** El dominio público de TOQIA. */
const DOMINIO_PUBLICO = "https://toqia.es";

/**
 * La URL base para los enlaces que leen Google, WhatsApp, Facebook, etc.
 *
 * Sale de `NEXT_PUBLIC_APP_URL`, pero si esa variable falta o apunta a
 * `localhost` (un build sin la variable cargada), una vista previa con la
 * imagen en `http://localhost:3000/...` se rompe en todos los chats. En ese
 * caso se usa el dominio público.
 */
export function urlPublica(): string {
  const base = sitioUrl();
  return /localhost|127\.0\.0\.1/.test(base) ? DOMINIO_PUBLICO : base;
}

/** La imagen lista para `openGraph.images`. `alt` reemplaza al de por defecto. */
export function imagenCompartir(cual: ImagenCompartir, alt?: string) {
  const i = IMAGENES_COMPARTIR[cual];
  return {
    url: `${urlPublica()}${i.ruta}`,
    width: 1200,
    height: 630,
    alt: alt ?? i.alt,
    type: "image/jpeg",
  };
}

/**
 * `openGraph` y `twitter` con la imagen elegida. Lo que no se pasa (título,
 * descripción) lo toma cada red del `<title>` y la descripción de la página.
 */
export function vistaPrevia(
  cual: ImagenCompartir,
  extra: { titulo?: string; descripcion?: string; url?: string; alt?: string } = {}
): Pick<Metadata, "openGraph" | "twitter"> {
  const imagen = imagenCompartir(cual, extra.alt);
  return {
    openGraph: {
      siteName: "TOQIA",
      type: "website",
      ...(extra.titulo ? { title: extra.titulo } : {}),
      ...(extra.descripcion ? { description: extra.descripcion } : {}),
      ...(extra.url ? { url: extra.url } : {}),
      images: [imagen],
    },
    twitter: {
      card: "summary_large_image",
      ...(extra.titulo ? { title: extra.titulo } : {}),
      ...(extra.descripcion ? { description: extra.descripcion } : {}),
      images: [imagen.url],
    },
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
