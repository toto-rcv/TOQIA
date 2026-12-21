"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";

import { clubCards, clubDevices, clubMembers, db, waiters } from "@/db";
import { getBraceletCodesOfLocation, getLocationById } from "@/db/queries/locations";
import {
  canjearVinculacion,
  COOKIE_CAJA,
  COOKIE_TURNO,
  dispositivoActual,
  empleadoDelTurno,
  opcionesDeCookieDeCaja,
} from "@/lib/club/caja";
import { crearTicket, crearTurno, DURACION_TURNO_S, hashDePin, leerTicket } from "@/lib/club/cripto";
import { enviarAvisoDeRecompensa } from "@/lib/club/email";
import { permitir } from "@/lib/club/limite";
import { condicionesDelPremio, textoDelPremio } from "@/lib/club/programa";
import {
  anularMovimiento,
  canjear,
  fichaDeTarjeta,
  programaDelLocal,
  sellar,
  tarjetaPorCodigo,
  tienePremioDeSellos,
  type RecompensaVigente,
} from "@/lib/club/servicio";
import { getClientIp } from "@/lib/request-ip";
import { formatDate, sitioUrl } from "@/lib/utils";

/**
 * Acciones de la caja. Todas exigen un dispositivo vinculado (cookie) y,
 * salvo entrar con el PIN, un empleado con el turno abierto en ese
 * dispositivo. La tarjeta se encuentra siempre dentro del local del
 * dispositivo: un QR de otro local no existe para esta caja.
 */

type Fallo = { ok: false; error: string };

export type FichaVisible = {
  ticket: string;
  alias: string;
  nombre: string | null;
  stamps: number;
  requeridos: number;
  ultimoSello: string | null;
  ultimoEmpleado: string | null;
  esperaMinutos: number | null;
  limiteDiario: boolean;
  recompensas: {
    id: number;
    tipo: "stamps" | "welcome" | "birthday";
    titulo: string;
    condiciones: string[];
    caduca: string | null;
  }[];
  /** Tiene el premio de sellos sin canjear: la tarjeta no se puede completar otra vez. */
  premioDeSellosPendiente: boolean;
};

async function contexto() {
  const t = await getTranslations("ClubCaja");
  const dispositivo = await dispositivoActual();
  if (!dispositivo) return { ok: false as const, error: t("errorDispositivo") };
  const empleado = await empleadoDelTurno(dispositivo);
  return { ok: true as const, t, dispositivo, empleado };
}

async function marcarUso(deviceId: number) {
  await db.update(clubDevices).set({ lastUsedAt: new Date() }).where(eq(clubDevices.id, deviceId));
}

/**
 * Vincula ESTE dispositivo como caja con el código que el dueño generó en su
 * panel. No pide sesión: el código es la autorización (un solo uso, 15 min).
 */
export async function vincularConCodigo(codigo: string): Promise<{ ok: true } | Fallo> {
  const t = await getTranslations("ClubCaja");
  const ip = getClientIp(await headers()) ?? "sin-ip";
  if (!permitir(`club-vinculo:${ip}`, 10, 15 * 60_000)) return { ok: false, error: t("errorVinculoBloqueado") };

  const resultado = await canjearVinculacion(codigo);
  if (!resultado) return { ok: false, error: t("errorVinculo") };

  const almacen = await cookies();
  almacen.set(COOKIE_CAJA, resultado.token, { ...opcionesDeCookieDeCaja, maxAge: 400 * 24 * 60 * 60 });
  almacen.delete(COOKIE_TURNO);
  return { ok: true };
}

export async function entrarConPin(pin: string): Promise<{ ok: true } | Fallo> {
  const ctx = await contexto();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const { t, dispositivo } = ctx;

  if (!permitir(`club-pin:${dispositivo.id}`, 5, 60_000)) return { ok: false, error: t("errorPinBloqueado") };
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: t("errorPin") };

  const [empleado] = await db
    .select({ id: waiters.id })
    .from(waiters)
    .where(
      and(
        eq(waiters.locationId, dispositivo.locationId),
        eq(waiters.active, true),
        isNotNull(waiters.pinHash),
        eq(waiters.pinHash, hashDePin(dispositivo.locationId, pin))
      )
    )
    .limit(1);
  if (!empleado) return { ok: false, error: t("errorPin") };

  const almacen = await cookies();
  almacen.set(COOKIE_TURNO, crearTurno(empleado.id, dispositivo.id), {
    ...opcionesDeCookieDeCaja,
    maxAge: DURACION_TURNO_S,
  });
  // Cada turno renueva la vinculación: una caja que se usa no caduca nunca;
  // solo se desvincula desde el panel (o si se borran los datos del navegador).
  const token = almacen.get(COOKIE_CAJA)?.value;
  if (token) almacen.set(COOKIE_CAJA, token, { ...opcionesDeCookieDeCaja, maxAge: 400 * 24 * 60 * 60 });
  await marcarUso(dispositivo.id);
  return { ok: true };
}

export async function terminarTurno(): Promise<{ ok: true }> {
  (await cookies()).delete(COOKIE_TURNO);
  return { ok: true };
}

async function fichaVisible(cardId: number, deviceId: number, locationId: number): Promise<FichaVisible | null> {
  const [programa, local, tc, locale] = await Promise.all([
    programaDelLocal(locationId),
    getLocationById(locationId),
    getTranslations("Club"),
    getLocale(),
  ]);
  const ficha = await fichaDeTarjeta(cardId, programa);
  if (!ficha) return null;
  const simbolo = local?.currency ?? "€";
  const tt = (clave: string, valores?: Record<string, string | number>) => tc(clave, valores);

  return {
    ticket: crearTicket(cardId, deviceId),
    alias: ficha.alias,
    nombre: ficha.nombre,
    stamps: ficha.stamps,
    requeridos: ficha.required,
    ultimoSello: ficha.ultimoSello ? formatDate(ficha.ultimoSello, locale) : null,
    ultimoEmpleado: ficha.ultimoEmpleado,
    esperaMinutos: ficha.esperaHasta ? Math.ceil((ficha.esperaHasta.getTime() - Date.now()) / 60_000) : null,
    limiteDiario: ficha.limiteDiario,
    recompensas: ficha.recompensas.map((recompensa) => ({
      id: recompensa.id,
      tipo: recompensa.kind,
      titulo: textoDelPremio(recompensa.snapshot, tt, locale, simbolo),
      condiciones: condicionesDelPremio(recompensa.snapshot, tt, locale, simbolo),
      caduca: recompensa.expiresAt ? formatDate(recompensa.expiresAt, locale) : null,
    })),
    premioDeSellosPendiente: tienePremioDeSellos(ficha.recompensas),
  };
}

export async function buscarTarjeta(valor: string): Promise<{ ok: true; ficha: FichaVisible } | Fallo> {
  const ctx = await contexto();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const { t, dispositivo, empleado } = ctx;
  if (!empleado) return { ok: false, error: t("errorTurno") };

  const programa = await programaDelLocal(dispositivo.locationId);
  if (!programa.enabled) return { ok: false, error: t("errorApagado") };

  const cardId = await tarjetaPorCodigo(dispositivo.locationId, valor);
  if (cardId === null) return { ok: false, error: t("errorQr") };

  const ficha = await fichaVisible(cardId, dispositivo.id, dispositivo.locationId);
  if (!ficha) return { ok: false, error: t("errorQr") };
  await marcarUso(dispositivo.id);
  return { ok: true, ficha };
}

export type Hecho = {
  eventId: number;
  tipo: "sello" | "canje";
  stamps: number;
  requeridos: number;
  desbloqueo: boolean;
  premio: string | null;
  /** El regalo de bienvenida que salió con este sello (el primero), ya en palabras. */
  regalo: string | null;
};

export async function sellarTarjeta(ticket: string, requestKey: string): Promise<{ ok: true; hecho: Hecho } | Fallo> {
  const ctx = await contexto();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const { t, dispositivo, empleado } = ctx;
  if (!empleado) return { ok: false, error: t("errorTurno") };

  const cardId = leerTicket(ticket, dispositivo.id);
  if (cardId === null) return { ok: false, error: t("errorTicket") };
  if (!/^[A-Za-z0-9-]{8,64}$/.test(requestKey)) return { ok: false, error: t("errorTicket") };

  const r = await sellar({
    cardId,
    locationId: dispositivo.locationId,
    waiterId: empleado.id,
    deviceId: dispositivo.id,
    requestKey,
  });
  if (!r.ok) {
    if (r.motivo === "espera" && r.hasta) {
      return {
        ok: false,
        error: t("errorEspera", { n: Math.max(1, Math.ceil((r.hasta.getTime() - Date.now()) / 60_000)) }),
      };
    }
    const clave = { apagado: "errorApagado", noExiste: "errorQr", limite: "errorLimite", pendiente: "errorPendiente", espera: "errorEspera" }[
      r.motivo
    ];
    return { ok: false, error: t(clave, { n: 1 }) };
  }

  let premio: string | null = null;
  let regalo: string | null = null;
  if (r.regalo || r.desbloqueo) {
    const [tc, locale, local] = await Promise.all([
      getTranslations("Club"),
      getLocale(),
      getLocationById(dispositivo.locationId),
    ]);
    const enPalabras = (snapshot: RecompensaVigente["snapshot"]) =>
      textoDelPremio(snapshot, (c, v) => tc(c, v), locale, local?.currency ?? "€");
    if (r.regalo) regalo = enPalabras(r.regalo.snapshot);
    if (r.desbloqueo) premio = enPalabras(r.desbloqueo.snapshot);
  }
  if (r.desbloqueo) {
    // El aviso por email no frena a la caja: si falla, el cliente igual ve
    // la recompensa en su tarjeta.
    void avisarRecompensa(cardId, dispositivo.locationId, r.desbloqueo).catch((error) =>
      console.error("[club] no se pudo avisar la recompensa", error)
    );
  }

  return {
    ok: true,
    hecho: {
      eventId: r.eventId,
      tipo: "sello",
      stamps: r.stamps,
      requeridos: r.required,
      desbloqueo: r.desbloqueo !== null,
      premio,
      regalo,
    },
  };
}

/** El email de "recompensa conseguida". Lee el email del socio solo para enviarlo. */
async function avisarRecompensa(cardId: number, locationId: number, recompensa: RecompensaVigente) {
  const [fila] = await db
    .select({ email: clubMembers.email, locale: clubMembers.locale })
    .from(clubCards)
    .innerJoin(clubMembers, eq(clubCards.memberId, clubMembers.id))
    .where(eq(clubCards.id, cardId))
    .limit(1);
  if (!fila || fila.email.endsWith("@toqia.invalid")) return;

  const [local, codigos] = await Promise.all([getLocationById(locationId), getBraceletCodesOfLocation(locationId)]);
  const idioma = fila.locale ?? "es";
  const tc = await getTranslations({ locale: idioma, namespace: "Club" });
  const nombre = local?.displayName?.trim() || local?.name || "TOQIA";
  const codigo = codigos[0];

  await enviarAvisoDeRecompensa({
    para: fila.email,
    local: nombre,
    premio: textoDelPremio(recompensa.snapshot, (c, v) => tc(c, v), idioma, local?.currency ?? "€"),
    caduca: recompensa.expiresAt ? formatDate(recompensa.expiresAt, idioma) : null,
    enlace: codigo ? `${sitioUrl()}/r/${encodeURIComponent(codigo)}/club` : null,
    locale: idioma,
  });
}

export async function canjearRecompensa(
  ticket: string,
  rewardId: number,
  requestKey: string
): Promise<{ ok: true; hecho: Hecho } | Fallo> {
  const ctx = await contexto();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const { t, dispositivo, empleado } = ctx;
  if (!empleado) return { ok: false, error: t("errorTurno") };

  const cardId = leerTicket(ticket, dispositivo.id);
  if (cardId === null) return { ok: false, error: t("errorTicket") };
  if (!/^[A-Za-z0-9-]{8,64}$/.test(requestKey)) return { ok: false, error: t("errorTicket") };

  const r = await canjear({
    rewardId,
    cardId,
    locationId: dispositivo.locationId,
    waiterId: empleado.id,
    deviceId: dispositivo.id,
    requestKey,
  });
  if (!r.ok) {
    const clave = { noExiste: "errorQr", usada: "errorUsada", caducada: "errorCaducada" }[r.motivo];
    return { ok: false, error: t(clave) };
  }

  const [tc, locale, local] = await Promise.all([
    getTranslations("Club"),
    getLocale(),
    getLocationById(dispositivo.locationId),
  ]);
  return {
    ok: true,
    hecho: {
      eventId: r.eventId,
      tipo: "canje",
      stamps: 0,
      requeridos: r.snapshot.stampsRequired,
      desbloqueo: false,
      premio: textoDelPremio(r.snapshot, (c, v) => tc(c, v), locale, local?.currency ?? "€"),
      regalo: null,
    },
  };
}

export async function deshacer(eventId: number): Promise<{ ok: true } | Fallo> {
  const ctx = await contexto();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const { t, dispositivo, empleado } = ctx;
  if (!empleado) return { ok: false, error: t("errorTurno") };

  const r = await anularMovimiento({
    eventId,
    locationIds: [dispositivo.locationId],
    quien: `${empleado.name} (${t("caja")})`,
    motivo: t("motivoDeshecho"),
    desdeCaja: { deviceId: dispositivo.id },
  });
  if (!r.ok) return { ok: false, error: t(r.motivo === "tarde" ? "errorTarde" : "errorDeshacer") };
  return { ok: true };
}
