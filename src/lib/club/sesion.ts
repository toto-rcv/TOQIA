import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";

import { clubMembers, clubSessions, db } from "@/db";
import { env } from "@/lib/env";
import { sha256, tokenAleatorio } from "./cripto";
import { esFormatoDeEmailSeguro } from "@/lib/formato-email";

/**
 * La sesión del cliente del Club.
 *
 * Es independiente del login del panel (Better Auth): un socio no es un
 * usuario de TOQIA y su cookie no abre ninguna pantalla de /panel ni /admin.
 * Dura 6 meses y se renueva cada vez que el cliente abre su tarjeta.
 */

export const COOKIE_CLUB = "toqia_club";
const DURACION_MS = 180 * 24 * 60 * 60_000;
/** Si a la sesión le quedan menos de esto, se renueva al usarla. */
const RENOVAR_SI_QUEDAN_MS = 150 * 24 * 60 * 60_000;

export type Socio = {
  id: number;
  email: string;
  firstName: string | null;
  locale: string | null;
};

/** Email en minúsculas y sin espacios. Es la única forma en que se guarda. */
export function normalizarEmail(valor: string): string {
  return valor.trim().toLowerCase();
}

export function esEmailValido(valor: string): boolean {
  return esFormatoDeEmailSeguro(valor);
}

async function filaDeSesion(token: string) {
  const [fila] = await db
    .select({
      sessionId: clubSessions.id,
      expiresAt: clubSessions.expiresAt,
      id: clubMembers.id,
      email: clubMembers.email,
      firstName: clubMembers.firstName,
      locale: clubMembers.locale,
    })
    .from(clubSessions)
    .innerJoin(clubMembers, eq(clubSessions.memberId, clubMembers.id))
    .where(and(eq(clubSessions.tokenHash, sha256(token)), gt(clubSessions.expiresAt, new Date())))
    .limit(1);
  return fila ?? null;
}

/** El socio con sesión abierta en este navegador, o null. Sirve en cualquier render. */
export async function socioActual(): Promise<Socio | null> {
  const token = (await cookies()).get(COOKIE_CLUB)?.value;
  if (!token) return null;
  const fila = await filaDeSesion(token);
  if (!fila) return null;
  return { id: fila.id, email: fila.email, firstName: fila.firstName, locale: fila.locale };
}

const opcionesDeCookie = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  path: "/",
  maxAge: DURACION_MS / 1000,
};

/** Abre una sesión nueva. Solo desde una Server Action o un Route Handler. */
export async function abrirSesion(memberId: number): Promise<void> {
  const token = tokenAleatorio();
  await db.insert(clubSessions).values({
    memberId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + DURACION_MS),
  });
  await db.update(clubMembers).set({ lastSeenAt: new Date() }).where(eq(clubMembers.id, memberId));
  (await cookies()).set(COOKIE_CLUB, token, opcionesDeCookie);
}

/**
 * Alarga la sesión si le queda poco. Solo desde un Route Handler o una Server
 * Action: en un render no se pueden escribir cookies.
 */
export async function renovarSesion(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(COOKIE_CLUB)?.value;
  if (!token) return;
  const fila = await filaDeSesion(token);
  if (!fila) return;
  if (fila.expiresAt.getTime() - Date.now() > RENOVAR_SI_QUEDAN_MS) return;
  await db
    .update(clubSessions)
    .set({ expiresAt: new Date(Date.now() + DURACION_MS) })
    .where(eq(clubSessions.id, fila.sessionId));
  await db.update(clubMembers).set({ lastSeenAt: new Date() }).where(eq(clubMembers.id, fila.id));
  almacen.set(COOKIE_CLUB, token, opcionesDeCookie);
}

export async function cerrarSesion(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(COOKIE_CLUB)?.value;
  if (token) await db.delete(clubSessions).where(eq(clubSessions.tokenHash, sha256(token)));
  almacen.delete(COOKIE_CLUB);
}
