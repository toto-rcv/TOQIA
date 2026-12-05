import { and, eq, gt, isNull, lt, or } from "drizzle-orm";
import { cookies } from "next/headers";

import { clubDevicePairings, clubDevices, db, locations, waiters } from "@/db";
import { env } from "@/lib/env";
import {
  codigoDeVinculacion,
  hashDeVinculacion,
  leerTurno,
  normalizarCodigoDeVinculacion,
  sha256,
  tokenAleatorio,
} from "./cripto";

/**
 * El modo validación: un móvil o tablet de caja vinculado a un local.
 *
 * El dueño lo vincula desde el panel —con un código de un solo uso que se
 * teclea o se escanea en la caja, sin iniciar sesión en ella—; a partir de ahí
 * ese navegador lleva una
 * cookie que solo sirve para escanear tarjetas de ESE local. No abre el panel
 * ni ningún otro local, y se revoca desde el panel si el aparato se pierde.
 * Encima, cada empleado se identifica con su PIN al empezar el turno.
 */

export const COOKIE_CAJA = "toqia_caja";
export const COOKIE_TURNO = "toqia_caja_turno";

export const opcionesDeCookieDeCaja = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  path: "/",
};

export type DispositivoDeCaja = {
  id: number;
  name: string;
  locationId: number;
  localNombre: string;
  accountId: number;
};

export async function dispositivoActual(): Promise<DispositivoDeCaja | null> {
  const token = (await cookies()).get(COOKIE_CAJA)?.value;
  if (!token) return null;
  const [fila] = await db
    .select({
      id: clubDevices.id,
      name: clubDevices.name,
      locationId: clubDevices.locationId,
      localNombre: locations.name,
      displayName: locations.displayName,
      accountId: locations.accountId,
    })
    .from(clubDevices)
    .innerJoin(locations, eq(clubDevices.locationId, locations.id))
    .where(and(eq(clubDevices.tokenHash, sha256(token)), isNull(clubDevices.revokedAt)))
    .limit(1);
  if (!fila) return null;
  return {
    id: fila.id,
    name: fila.name,
    locationId: fila.locationId,
    localNombre: fila.displayName?.trim() || fila.localNombre,
    accountId: fila.accountId,
  };
}

/** El empleado del turno en este dispositivo, si sigue activo. */
export async function empleadoDelTurno(
  dispositivo: DispositivoDeCaja
): Promise<{ id: number; name: string } | null> {
  const waiterId = leerTurno((await cookies()).get(COOKIE_TURNO)?.value, dispositivo.id);
  if (waiterId === null) return null;
  const [fila] = await db
    .select({ id: waiters.id, name: waiters.name, active: waiters.active, locationId: waiters.locationId })
    .from(waiters)
    .where(eq(waiters.id, waiterId))
    .limit(1);
  if (!fila || !fila.active || fila.locationId !== dispositivo.locationId) return null;
  return { id: fila.id, name: fila.name };
}

/* ── Vincular con código ───────────────────────────────────────────────────── */

export const VIGENCIA_VINCULACION_MS = 15 * 60_000;

/**
 * Crea un código de un solo uso para vincular una caja de este local. Los
 * códigos anteriores sin usar del mismo local dejan de valer: siempre hay uno
 * solo en circulación.
 */
export async function crearVinculacion(
  locationId: number,
  nombre: string
): Promise<{ codigo: string; expira: Date }> {
  const ahora = new Date();
  await db
    .delete(clubDevicePairings)
    .where(
      and(
        isNull(clubDevicePairings.usedAt),
        or(eq(clubDevicePairings.locationId, locationId), lt(clubDevicePairings.expiresAt, ahora))
      )
    );

  const expira = new Date(ahora.getTime() + VIGENCIA_VINCULACION_MS);
  const codigo = codigoDeVinculacion();
  await db.insert(clubDevicePairings).values({
    locationId,
    name: nombre,
    codeHash: hashDeVinculacion(codigo),
    expiresAt: expira,
  });
  return { codigo, expira };
}

/**
 * Canjea un código de vinculación: crea el dispositivo y devuelve el token que
 * va en la cookie de la caja. null si el código no existe, venció o ya se usó.
 */
export async function canjearVinculacion(valor: string): Promise<{ token: string } | null> {
  const codigo = normalizarCodigoDeVinculacion(valor);
  if (codigo.length !== 8) return null;
  const codeHash = hashDeVinculacion(codigo);

  return db.transaction(async (tx) => {
    const [vinculo] = await tx
      .select()
      .from(clubDevicePairings)
      .where(
        and(
          eq(clubDevicePairings.codeHash, codeHash),
          isNull(clubDevicePairings.usedAt),
          gt(clubDevicePairings.expiresAt, new Date())
        )
      )
      .limit(1)
      .for("update");
    if (!vinculo) return null;

    const token = tokenAleatorio();
    const [nuevo] = await tx
      .insert(clubDevices)
      .values({ locationId: vinculo.locationId, name: vinculo.name, tokenHash: sha256(token) })
      .$returningId();
    await tx
      .update(clubDevicePairings)
      .set({ usedAt: new Date(), deviceId: nuevo.id })
      .where(eq(clubDevicePairings.id, vinculo.id));
    return { token };
  });
}
