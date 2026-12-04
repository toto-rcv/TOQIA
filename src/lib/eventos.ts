import { and, eq } from "drizzle-orm";

import { db, scanEventKinds, scanEvents, scans, type ScanEventKind } from "@/db";
import { esIdioma } from "@/i18n/locales";

/**
 * Lo que hace el cliente después de abrir la página: tocó la carta, el Wi-Fi,
 * cambió de idioma… Cada cosa queda como un renglón en `scan_events`, colgado
 * de la interacción por su token.
 *
 * Mismo criterio que `markReviewClick`: el token es un UUID aleatorio que solo
 * conoce el celular que abrió la página, así que el endpoint puede ser público
 * sin dejar que nadie toque datos ajenos.
 */

/**
 * Pasado este tiempo desde que se abrió la página, los eventos ya no se
 * aceptan. Nadie se queda doce horas con la carta abierta, y así un token
 * viejo que quedó en el historial no puede seguir sumando.
 */
const VENTANA_MS = 12 * 60 * 60 * 1000;

/** Tope por interacción: un cliente real no toca cien botones. */
const MAXIMO_POR_INTERACCION = 40;

export function esTipoDeEvento(valor: unknown): valor is ScanEventKind {
  return (
    typeof valor === "string" &&
    (scanEventKinds as readonly string[]).includes(valor)
  );
}

/**
 * Registra un evento. Nunca lanza: del otro lado hay alguien usando la página
 * y una métrica que falla no puede convertirse en un error para él.
 *
 * - Los eventos de contenido cuentan una vez por interacción: abrir la carta
 *   tres veces es una persona que consultó la carta, no tres.
 * - El cambio de idioma sí se guarda cada vez (con el idioma elegido) y además
 *   actualiza `scans.locale`, que es el idioma en el que terminó viendo la
 *   página.
 */
export async function registrarEvento(
  token: string,
  tipo: ScanEventKind,
  detalle: string | null
): Promise<void> {
  try {
    const filas = await db
      .select({ id: scans.id, scannedAt: scans.scannedAt, locale: scans.locale })
      .from(scans)
      .where(eq(scans.token, token))
      .limit(1);

    const scan = filas[0];
    if (!scan) return;
    if (Date.now() - scan.scannedAt.getTime() > VENTANA_MS) return;

    const previos = await db
      .select({ kind: scanEvents.kind })
      .from(scanEvents)
      .where(eq(scanEvents.scanId, scan.id))
      .limit(MAXIMO_POR_INTERACCION);

    if (previos.length >= MAXIMO_POR_INTERACCION) return;

    if (tipo === "idioma") {
      if (!esIdioma(detalle) || detalle === scan.locale) return;

      await db.insert(scanEvents).values({
        scanId: scan.id,
        kind: tipo,
        detail: detalle,
        createdAt: new Date(),
      });
      await db
        .update(scans)
        .set({ locale: detalle })
        .where(and(eq(scans.id, scan.id)));
      return;
    }

    if (previos.some((previo) => previo.kind === tipo)) return;

    await db.insert(scanEvents).values({
      scanId: scan.id,
      kind: tipo,
      detail: null,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[eventos] no se pudo registrar el evento", {
      tipo,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
