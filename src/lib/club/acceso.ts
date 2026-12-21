import { and, desc, eq, gt, gte, isNull } from "drizzle-orm";

import { clubEmailCodes, clubMembers, clubSessions, db } from "@/db";
import { codigoDeSeisDigitos, hashDeCodigo, iguales } from "./cripto";

/**
 * Los códigos de 6 dígitos que llegan por email: para entrar al Club y para
 * confirmar un email nuevo. Valen 10 minutos y una sola vez, admiten 5
 * intentos, y se pueden pedir hasta 3 cada 15 minutos por dirección.
 */

const VIGENCIA_MS = 10 * 60_000;
const MAX_INTENTOS = 5;
const MAX_CODIGOS = 3;
const VENTANA_CODIGOS_MS = 15 * 60_000;

export type Proposito = "acceso" | "cambio";

export type ResultadoPedido = { ok: true; codigo: string } | { ok: false; motivo: "demasiados" };

export async function crearCodigo(
  email: string,
  proposito: Proposito,
  memberId: number | null = null
): Promise<ResultadoPedido> {
  const desde = new Date(Date.now() - VENTANA_CODIGOS_MS);
  const recientes = await db
    .select({ id: clubEmailCodes.id })
    .from(clubEmailCodes)
    .where(and(eq(clubEmailCodes.email, email), gte(clubEmailCodes.createdAt, desde)));
  if (recientes.length >= MAX_CODIGOS) return { ok: false, motivo: "demasiados" };

  const codigo = codigoDeSeisDigitos();
  await db.insert(clubEmailCodes).values({
    email,
    purpose: proposito,
    memberId,
    codeHash: hashDeCodigo(email, codigo),
    expiresAt: new Date(Date.now() + VIGENCIA_MS),
  });
  return { ok: true, codigo };
}

export type ResultadoVerificacion =
  | { ok: true; memberId: number | null }
  | { ok: false; motivo: "incorrecto" | "caducado" | "bloqueado" };

export async function verificarCodigo(
  email: string,
  codigo: string,
  proposito: Proposito
): Promise<ResultadoVerificacion> {
  const limpio = codigo.replace(/\D/g, "");
  const [fila] = await db
    .select()
    .from(clubEmailCodes)
    .where(
      and(
        eq(clubEmailCodes.email, email),
        eq(clubEmailCodes.purpose, proposito),
        isNull(clubEmailCodes.consumedAt),
        gt(clubEmailCodes.expiresAt, new Date())
      )
    )
    .orderBy(desc(clubEmailCodes.createdAt))
    .limit(1);

  if (!fila) return { ok: false, motivo: "caducado" };
  if (fila.attempts >= MAX_INTENTOS) return { ok: false, motivo: "bloqueado" };

  if (limpio.length !== 6 || !iguales(hashDeCodigo(email, limpio), fila.codeHash)) {
    await db
      .update(clubEmailCodes)
      .set({ attempts: fila.attempts + 1 })
      .where(eq(clubEmailCodes.id, fila.id));
    return { ok: false, motivo: fila.attempts + 1 >= MAX_INTENTOS ? "bloqueado" : "incorrecto" };
  }

  await db.update(clubEmailCodes).set({ consumedAt: new Date() }).where(eq(clubEmailCodes.id, fila.id));
  return { ok: true, memberId: fila.memberId };
}

/** El socio con ese email, creándolo si es la primera vez. */
export async function socioPorEmail(email: string, locale: string | null): Promise<number> {
  const [existente] = await db
    .select({ id: clubMembers.id })
    .from(clubMembers)
    .where(eq(clubMembers.email, email))
    .limit(1);
  if (existente) return existente.id;

  try {
    const [insercion] = await db.insert(clubMembers).values({ email, locale });
    return insercion.insertId;
  } catch {
    // Dos registros simultáneos con el mismo email: gana el primero.
    const [otro] = await db
      .select({ id: clubMembers.id })
      .from(clubMembers)
      .where(eq(clubMembers.email, email))
      .limit(1);
    if (!otro) throw new Error("No se pudo crear el socio del Club.");
    return otro.id;
  }
}

/**
 * Borra los datos personales de un socio sin tocar sus tarjetas: el email
 * pasa a ser una dirección inventada que no recibe nada, el nombre se borra y
 * se cierran todas sus sesiones. Las cifras de los locales no cambian.
 */
export async function anonimizarSocio(memberId: number): Promise<void> {
  await db.delete(clubSessions).where(eq(clubSessions.memberId, memberId));
  await db
    .update(clubMembers)
    .set({
      email: `borrado-${memberId}-${Date.now()}@toqia.invalid`,
      firstName: null,
      locale: null,
      birthDay: null,
      birthMonth: null,
      birthdaySetAt: null,
    })
    .where(eq(clubMembers.id, memberId));
}
