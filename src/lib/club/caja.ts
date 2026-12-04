import { and, eq, isNull } from "drizzle-orm";
import { cookies } from "next/headers";

import { clubDevices, db, locations, waiters } from "@/db";
import { env } from "@/lib/env";
import { leerTurno, sha256 } from "./cripto";

/**
 * El modo validación: un móvil o tablet de caja vinculado a un local.
 *
 * El dueño lo vincula desde el panel; a partir de ahí ese navegador lleva una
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
