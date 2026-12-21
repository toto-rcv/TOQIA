"use server";

import { desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";

import { clubAdminAccess, clubCards, clubMembers, db, locations } from "@/db";
import { anonimizarSocio } from "@/lib/club/acceso";
import { esEmailValido, normalizarEmail } from "@/lib/club/sesion";
import { requireAdmin, type SessionUser } from "@/lib/session";

/**
 * Incidencias del Club. Es el ÚNICO lugar de TOQIA donde se ve el email de un
 * socio, y solo para administradores. Cada consulta y cada cambio exige un
 * motivo y queda en `club_admin_access`, con quién, cuándo y por qué.
 */

export type SocioParaAdmin = {
  id: number;
  email: string;
  nombre: string | null;
  /** "14/3", si lo cargó. */
  cumple: string | null;
  alta: string;
  ultimaVisita: string | null;
  tarjetas: { local: string; stamps: number; alias: string; alta: string }[];
};

type Resultado = { ok: true } | { ok: false; error: string };
type ResultadoConDatos<T> = { ok: true; datos: T } | { ok: false; error: string };

async function registrar(admin: SessionUser, accion: string, motivo: string, memberId: number | null) {
  await db.insert(clubAdminAccess).values({
    adminUserId: admin.id,
    adminEmail: admin.email,
    memberId,
    action: accion,
    reason: motivo.slice(0, 300),
  });
}

function validarMotivo(motivo: string) {
  return motivo.trim().length >= 5;
}

export async function consultarSocio(emailCrudo: string, motivo: string): Promise<ResultadoConDatos<SocioParaAdmin | null>> {
  const admin = await requireAdmin();
  const t = await getTranslations("ClubAdmin");
  if (!validarMotivo(motivo)) return { ok: false, error: t("errorMotivo") };
  const email = normalizarEmail(emailCrudo);
  if (!esEmailValido(email)) return { ok: false, error: t("errorEmail") };

  const [socio] = await db.select().from(clubMembers).where(eq(clubMembers.email, email)).limit(1);
  await registrar(admin, socio ? "consulta" : "consulta-sin-resultado", `${motivo.trim()} [${email}]`, socio?.id ?? null);
  if (!socio) return { ok: true, datos: null };

  const tarjetas = await db
    .select({
      local: locations.name,
      stamps: clubCards.stamps,
      alias: clubCards.alias,
      alta: clubCards.createdAt,
    })
    .from(clubCards)
    .innerJoin(locations, eq(clubCards.locationId, locations.id))
    .where(eq(clubCards.memberId, socio.id))
    .orderBy(desc(clubCards.createdAt));

  return {
    ok: true,
    datos: {
      id: socio.id,
      email: socio.email,
      nombre: socio.firstName,
      cumple: socio.birthDay && socio.birthMonth ? `${socio.birthDay}/${socio.birthMonth}` : null,
      alta: socio.createdAt.toISOString(),
      ultimaVisita: socio.lastSeenAt ? socio.lastSeenAt.toISOString() : null,
      tarjetas: tarjetas.map((tarjeta) => ({ ...tarjeta, alta: tarjeta.alta.toISOString() })),
    },
  };
}

export async function cambiarEmailDeSocio(
  memberId: number,
  nuevoCrudo: string,
  motivo: string
): Promise<Resultado> {
  const admin = await requireAdmin();
  const t = await getTranslations("ClubAdmin");
  if (!validarMotivo(motivo)) return { ok: false, error: t("errorMotivo") };
  const nuevo = normalizarEmail(nuevoCrudo);
  if (!esEmailValido(nuevo)) return { ok: false, error: t("errorEmail") };

  const [ocupado] = await db.select({ id: clubMembers.id }).from(clubMembers).where(eq(clubMembers.email, nuevo)).limit(1);
  if (ocupado) return { ok: false, error: t("errorEnUso") };

  await db.update(clubMembers).set({ email: nuevo }).where(eq(clubMembers.id, memberId));
  await registrar(admin, "cambio-email", motivo.trim(), memberId);
  return { ok: true };
}

/**
 * Borra el cumpleaños y reinicia el plazo para cambiarlo: es la salida
 * cuando el socio se equivocó de fecha y ya no puede corregirla solo.
 */
export async function borrarCumpleDeSocio(memberId: number, motivo: string): Promise<Resultado> {
  const admin = await requireAdmin();
  const t = await getTranslations("ClubAdmin");
  if (!validarMotivo(motivo)) return { ok: false, error: t("errorMotivo") };
  await db
    .update(clubMembers)
    .set({ birthDay: null, birthMonth: null, birthdaySetAt: null })
    .where(eq(clubMembers.id, memberId));
  await registrar(admin, "borrado-cumple", motivo.trim(), memberId);
  return { ok: true };
}

export async function borrarDatosDeSocio(memberId: number, motivo: string): Promise<Resultado> {
  const admin = await requireAdmin();
  const t = await getTranslations("ClubAdmin");
  if (!validarMotivo(motivo)) return { ok: false, error: t("errorMotivo") };
  await anonimizarSocio(memberId);
  await registrar(admin, "borrado", motivo.trim(), memberId);
  return { ok: true };
}
