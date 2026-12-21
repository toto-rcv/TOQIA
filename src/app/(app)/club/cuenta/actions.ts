"use server";

import { eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";

import { clubMembers, clubSessions, db } from "@/db";
import { anonimizarSocio, crearCodigo, verificarCodigo } from "@/lib/club/acceso";
import { enviarCodigoDeCambio } from "@/lib/club/email";
import { esCumpleValido, proximoCambioDeCumple } from "@/lib/club/regalos";
import { cumpleDelSocio } from "@/lib/club/servicio";
import { cerrarSesion, esEmailValido, normalizarEmail, socioActual } from "@/lib/club/sesion";
import { formatDate } from "@/lib/utils";

type Resultado = { ok: true } | { ok: false; error: string };

/** El nombre de pila es opcional: es lo único personal que ve el local. */
export async function guardarNombre(nombre: string): Promise<Resultado> {
  const t = await getTranslations("Club");
  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };
  const limpio = nombre.trim().replace(/\s+/g, " ").slice(0, 60);
  await db
    .update(clubMembers)
    .set({ firstName: limpio === "" ? null : limpio })
    .where(eq(clubMembers.id, socio.id));
  return { ok: true };
}

/**
 * El cumpleaños (día y mes, sin año), opcional. Se puede cambiar una vez por
 * año; borrarlo no reinicia ese plazo, así no sirve para cambiar de fecha.
 */
export async function guardarCumple(dia: number | null, mes: number | null): Promise<Resultado> {
  const t = await getTranslations("Club");
  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };

  const borrar = dia === null && mes === null;
  if (!borrar && !esCumpleValido(Number(dia), Number(mes))) return { ok: false, error: t("errorCumple") };

  const actual = await cumpleDelSocio(socio.id);
  if (!borrar && actual.fecha && actual.fecha.dia === dia && actual.fecha.mes === mes) return { ok: true };

  if (!borrar) {
    const bloqueado = proximoCambioDeCumple(actual.cargadoEl, new Date());
    if (bloqueado) return { ok: false, error: t("errorCumpleBloqueado", { fecha: formatDate(bloqueado, await getLocale()) }) };
  }

  await db
    .update(clubMembers)
    .set(borrar ? { birthDay: null, birthMonth: null } : { birthDay: dia, birthMonth: mes, birthdaySetAt: new Date() })
    .where(eq(clubMembers.id, socio.id));
  return { ok: true };
}

export async function pedirCambioDeEmail(nuevoCrudo: string): Promise<Resultado> {
  const t = await getTranslations("Club");
  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };

  const nuevo = normalizarEmail(nuevoCrudo);
  if (!esEmailValido(nuevo)) return { ok: false, error: t("errorEmail") };
  if (nuevo === socio.email) return { ok: false, error: t("errorMismoEmail") };

  const [ocupado] = await db
    .select({ id: clubMembers.id })
    .from(clubMembers)
    .where(eq(clubMembers.email, nuevo))
    .limit(1);
  if (ocupado) return { ok: false, error: t("errorEmailEnUso") };

  const pedido = await crearCodigo(nuevo, "cambio", socio.id);
  if (!pedido.ok) return { ok: false, error: t("errorDemasiados") };

  const enviado = await enviarCodigoDeCambio({ para: nuevo, codigo: pedido.codigo, locale: socio.locale });
  return enviado ? { ok: true } : { ok: false, error: t("errorEnvio") };
}

export async function confirmarCambioDeEmail(nuevoCrudo: string, codigo: string): Promise<Resultado> {
  const t = await getTranslations("Club");
  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };

  const nuevo = normalizarEmail(nuevoCrudo);
  const verificacion = await verificarCodigo(nuevo, codigo, "cambio");
  if (!verificacion.ok) {
    return { ok: false, error: t(verificacion.motivo === "incorrecto" ? "errorCodigo" : "errorCaducado") };
  }
  // El código se pidió desde esta misma cuenta: otro socio no puede usarlo.
  if (verificacion.memberId !== socio.id) return { ok: false, error: t("errorCodigo") };

  try {
    await db.update(clubMembers).set({ email: nuevo }).where(eq(clubMembers.id, socio.id));
  } catch {
    return { ok: false, error: t("errorEmailEnUso") };
  }
  return { ok: true };
}

export async function cerrarTodasLasSesiones(): Promise<Resultado> {
  const socio = await socioActual();
  if (socio) await db.delete(clubSessions).where(eq(clubSessions.memberId, socio.id));
  await cerrarSesion();
  return { ok: true };
}

/**
 * Borra la cuenta: el email y el nombre desaparecen y no se puede volver a
 * entrar. Las tarjetas quedan anónimas para que las cifras de cada local no
 * cambien hacia atrás (sellos y canjes que sí ocurrieron).
 */
export async function borrarCuenta(): Promise<Resultado> {
  const t = await getTranslations("Club");
  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };
  await anonimizarSocio(socio.id);
  await cerrarSesion();
  return { ok: true };
}
