import type { NextRequest } from "next/server";

import { esTipoDeEvento, registrarEvento } from "@/lib/eventos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Registra qué tocó el cliente en la página (carta, Wi-Fi, idioma…).
 *
 * Lo llama `RastreoDeEventos` con `sendBeacon`. Igual que `/api/review-click`
 * es público, solo acepta un token de interacción y siempre responde 204: a
 * quien se está yendo a otra página no tiene sentido devolverle un error, y
 * responder distinto según el token permitiría adivinar cuáles existen.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown> | null;

    const token = typeof body?.token === "string" ? body.token : null;
    const tipo = body?.tipo;
    const detalle =
      typeof body?.detalle === "string" ? body.detalle.slice(0, 16) : null;

    if (token && /^[0-9a-f-]{36}$/i.test(token) && esTipoDeEvento(tipo)) {
      await registrarEvento(token, tipo, detalle);
    }
  } catch (error) {
    console.error("[evento] no se pudo procesar el aviso", error);
  }

  return new Response(null, { status: 204 });
}
