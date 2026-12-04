import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { MenuView } from "@/components/landing/menu-view";

import { getLocationById } from "@/db/queries/locations";
import { getMenu } from "@/db/queries/menu";
import { idiomaActual } from "@/i18n/actual";
import { colorSeguro } from "@/lib/color";
import {
  destinoDeCodigoNoResuelto,
  normalizeCode,
  resolverPulsera,
} from "@/lib/resolver-pulsera";
import { landingTraducida } from "@/lib/traduccion/contenido";

/**
 * La carta del local — `/r/B001/carta`.
 *
 * Cuelga del código de la pulsera y no del slug del local a propósito: así el
 * botón "Volver" sabe a qué página de escaneo regresar, y la URL sigue siendo
 * la misma familia que el cliente ya tiene abierta.
 *
 * No registra escaneo: el escaneo ya se registró al abrir la landing. Entrar
 * a ver la carta no es un escaneo nuevo.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const normalizado = normalizeCode(code);
  const resolucion = normalizado
    ? await resolverPulsera(normalizado, "carta")
    : ({ estado: "no-existe" } as const);

  const landing = resolucion.estado === "ok" ? resolucion.datos.landing : null;
  const nombre = landing?.displayName || landing?.name;

  const t = await getTranslations("Carta");
  const titulo = t("titulo");

  return {
    title: { absolute: nombre ? `${titulo} · ${nombre}` : titulo },
    robots: { index: false, follow: false },
  };
}

export default async function CartaPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ plato?: string | string[] }>;
}) {
  const [{ code: rawCode }, { plato: platoPedido }] = await Promise.all([params, searchParams]);
  const code = normalizeCode(rawCode);

  if (!code) redirect("/pulsera/no-reconocida");

  const resolucion = await resolverPulsera(code, "carta");
  if (resolucion.estado !== "ok") {
    redirect(await destinoDeCodigoNoResuelto(code, resolucion.estado));
  }
  const resolved = resolucion.datos;

  const cuentaHabilitada =
    resolved.accountActive && resolved.subscriptionStatus !== "cancelled";

  if (!cuentaHabilitada || !resolved.locationActive || !resolved.braceletActive) {
    redirect(`/pulsera/inactiva?c=${encodeURIComponent(code)}`);
  }

  // La carta se pide ya traducida al idioma que resolvió next-intl (cookie o
  // Accept-Language: en estas páginas el idioma no puede ir en la URL, ver
  // src/i18n/request.ts). Lo que no tenga traducción viene como lo escribió el
  // local.
  const idioma = await idiomaActual();

  // La moneda no viaja en el caché de la landing, así que se lee del local.
  const [categorias, local, landing] = await Promise.all([
    getMenu(resolved.locationId, { soloVisibles: true, idioma }),
    getLocationById(resolved.locationId),
    landingTraducida(resolved.locationId, resolved.landing, idioma),
  ]);

  const rutaPropia = `/r/${encodeURIComponent(code)}/carta`;

  // `?plato=12` abre de entrada el detalle de ese plato (un enlace directo).
  // Solo vale un entero; si el plato no está en la carta, la página lo ignora.
  const platoTexto = Array.isArray(platoPedido) ? platoPedido[0] : platoPedido;
  const platoInicial = platoTexto && /^\d{1,9}$/.test(platoTexto) ? Number(platoTexto) : null;

  return (
    <MenuView
      landing={landing}
      categories={categorias}
      currency={local?.currency ?? "€"}
      /* Los colores se vuelven a validar al leerlos: a un `style` solo llega
         un `#RRGGBB`, aunque alguien haya tocado la base a mano. */
      platoInicial={platoInicial}
      colores={{
        precio: colorSeguro(local?.priceColor),
        simbolo: colorSeguro(local?.currencyColor),
      }}
      backHref={`/r/${encodeURIComponent(code)}`}
      /* La carta no registra escaneos, así que volver acá después de cambiar
         de idioma no ensucia ninguna métrica: no necesita el parámetro que sí
         lleva la landing. */
      volverA={rutaPropia}
      rastrear
    />
  );
}
