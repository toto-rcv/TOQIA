import { and, asc, count, desc, eq, gt, gte, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";

import {
  clubCards,
  clubDevices,
  clubEvents,
  clubMembers,
  clubPrograms,
  clubRewards,
  db,
  locations,
  waiters,
} from "@/db";
import type { ClubEventKind, ClubRewardKind, ClubRewardSnapshot, ClubRewardType } from "@/db/schema";
import { OFFSET_HOURS, startOfLocalDay } from "@/lib/time";
import {
  aliasAleatorio,
  codigoCorto,
  leerTokenDeQr,
  normalizarCodigoCorto,
  ventanaActual,
} from "./cripto";
import { programaPorDefecto, snapshotDe, snapshotDeRegalo, type Programa } from "./programa";
import {
  OCASION_BIENVENIDA,
  VENTANA_ANTES_POR_DEFECTO,
  VENTANA_DESPUES_POR_DEFECTO,
  cumpleConAntiguedad,
  ocasionDeCumple,
  ventanaDeCumple,
} from "./regalos";

/**
 * Las reglas del Club contra la base: sellar, canjear, deshacer y las
 * consultas del panel y de la tarjeta del cliente.
 *
 * Regla de privacidad que se repite en todo el archivo: **ninguna consulta
 * pensada para el negocio selecciona `club_members.email`**. El negocio ve el
 * alias de la tarjeta y, si el cliente lo escribió, su nombre de pila.
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/* ── Programa ──────────────────────────────────────────────────────────────── */

function aPrograma(fila: typeof clubPrograms.$inferSelect): Programa {
  // Un local que nunca configuró los regalos tiene las columnas en null: se
  // muestran los valores sugeridos.
  const defecto = programaPorDefecto(fila.locationId);
  return {
    locationId: fila.locationId,
    enabled: fila.enabled,
    stampsRequired: fila.stampsRequired,
    minPurchaseCents: fila.minPurchaseCents,
    rewardType: fila.rewardType,
    rewardValue: fila.rewardValue === null ? null : Number(fila.rewardValue),
    rewardLabel: fila.rewardLabel,
    stampIcon: fila.stampIcon ?? "regalos",
    rewardExpiryDays: fila.rewardExpiryDays,
    minRedeemCents: fila.minRedeemCents,
    maxDiscountCents: fila.maxDiscountCents,
    terms: fila.terms,
    cooldownMinutes: fila.cooldownMinutes,
    dailyLimit: fila.dailyLimit,
    bienvenida: {
      enabled: Boolean(fila.welcomeEnabled),
      alUnirse: Boolean(fila.welcomeOnJoin),
      type: tipoDeRegalo(fila.welcomeRewardType, defecto.bienvenida.type),
      value: fila.welcomeRewardType ? numeroONulo(fila.welcomeRewardValue) : defecto.bienvenida.value,
      label: fila.welcomeRewardLabel,
      caducidadDias: fila.welcomeRewardType ? fila.welcomeExpiryDays : defecto.bienvenida.caducidadDias,
    },
    cumple: {
      enabled: Boolean(fila.birthdayEnabled),
      type: tipoDeRegalo(fila.birthdayRewardType, defecto.cumple.type),
      value: fila.birthdayRewardType ? numeroONulo(fila.birthdayRewardValue) : defecto.cumple.value,
      label: fila.birthdayRewardLabel,
      diasAntes: fila.birthdayDaysBefore ?? VENTANA_ANTES_POR_DEFECTO,
      diasDespues: fila.birthdayDaysAfter ?? VENTANA_DESPUES_POR_DEFECTO,
    },
  };
}

const TIPOS_DE_PREMIO: readonly ClubRewardType[] = ["percent", "amount", "item", "experience"];

function tipoDeRegalo(valor: string | null, porDefecto: ClubRewardType): ClubRewardType {
  return valor && (TIPOS_DE_PREMIO as readonly string[]).includes(valor) ? (valor as ClubRewardType) : porDefecto;
}

function numeroONulo(valor: string | null): number | null {
  return valor === null ? null : Number(valor);
}

/** El programa del local; si nunca se configuró, los valores por defecto (apagado). */
export async function programaDelLocal(locationId: number): Promise<Programa> {
  const [fila] = await db
    .select()
    .from(clubPrograms)
    .where(eq(clubPrograms.locationId, locationId))
    .limit(1);
  return fila ? aPrograma(fila) : programaPorDefecto(locationId);
}

/** El programa solo si está encendido. Es lo que consulta la página pública. */
export async function programaActivo(locationId: number): Promise<Programa | null> {
  const programa = await programaDelLocal(locationId);
  return programa.enabled ? programa : null;
}

export async function guardarPrograma(programa: Programa): Promise<void> {
  const valores = {
    enabled: programa.enabled,
    stampsRequired: programa.stampsRequired,
    minPurchaseCents: programa.minPurchaseCents,
    rewardType: programa.rewardType,
    rewardValue: programa.rewardValue === null ? null : String(programa.rewardValue),
    rewardLabel: programa.rewardLabel,
    stampIcon: programa.stampIcon,
    rewardExpiryDays: programa.rewardExpiryDays,
    minRedeemCents: programa.minRedeemCents,
    maxDiscountCents: programa.maxDiscountCents,
    terms: programa.terms,
    cooldownMinutes: programa.cooldownMinutes,
    dailyLimit: programa.dailyLimit,
    welcomeEnabled: programa.bienvenida.enabled,
    welcomeOnJoin: programa.bienvenida.alUnirse,
    welcomeRewardType: programa.bienvenida.type,
    welcomeRewardValue: programa.bienvenida.value === null ? null : String(programa.bienvenida.value),
    welcomeRewardLabel: programa.bienvenida.label,
    welcomeExpiryDays: programa.bienvenida.caducidadDias,
    birthdayEnabled: programa.cumple.enabled,
    birthdayRewardType: programa.cumple.type,
    birthdayRewardValue: programa.cumple.value === null ? null : String(programa.cumple.value),
    birthdayRewardLabel: programa.cumple.label,
    birthdayDaysBefore: programa.cumple.diasAntes,
    birthdayDaysAfter: programa.cumple.diasDespues,
  };
  await db
    .insert(clubPrograms)
    .values({ locationId: programa.locationId, ...valores })
    .onDuplicateKeyUpdate({ set: valores });
}

export async function encenderPrograma(locationId: number, enabled: boolean): Promise<void> {
  const actual = await programaDelLocal(locationId);
  await guardarPrograma({ ...actual, enabled });
}

/** Tarjetas en curso: las que cambiarían de reglas si el local edita el programa. */
export async function tarjetasEnCurso(locationId: number): Promise<number> {
  const [fila] = await db
    .select({ n: count() })
    .from(clubCards)
    .where(and(eq(clubCards.locationId, locationId), gt(clubCards.stamps, 0)));
  return Number(fila?.n ?? 0);
}

/* ── Errores de MySQL ──────────────────────────────────────────────────────── */

/** ¿La clave única ya existía? Drizzle envuelve el error de mysql2 en `cause`. */
export function esDuplicado(error: unknown): boolean {
  let actual: unknown = error;
  for (let i = 0; i < 5 && actual && typeof actual === "object"; i++) {
    const e = actual as { errno?: number; code?: string; cause?: unknown };
    if (e.errno === 1062 || e.code === "ER_DUP_ENTRY") return true;
    actual = e.cause;
  }
  return false;
}

/* ── Tarjetas ──────────────────────────────────────────────────────────────── */

export type Tarjeta = typeof clubCards.$inferSelect;

export async function tarjetaDelSocio(memberId: number, locationId: number): Promise<Tarjeta | null> {
  const [fila] = await db
    .select()
    .from(clubCards)
    .where(and(eq(clubCards.memberId, memberId), eq(clubCards.locationId, locationId)))
    .limit(1);
  return fila ?? null;
}

export async function crearTarjeta(memberId: number, locationId: number): Promise<Tarjeta> {
  let nueva = false;
  try {
    await db.insert(clubCards).values({ memberId, locationId, alias: aliasAleatorio() });
    nueva = true;
  } catch (error) {
    // Dos pestañas a la vez: la otra ya la creó, nos quedamos con esa.
    if (!esDuplicado(error)) throw error;
  }
  const tarjeta = await tarjetaDelSocio(memberId, locationId);
  if (!tarjeta) throw new Error("No se pudo crear la tarjeta del Club.");

  if (nueva) {
    const programa = await programaDelLocal(locationId);
    if (programa.enabled && programa.bienvenida.enabled && programa.bienvenida.alUnirse) {
      await darRegaloDeBienvenida(db, tarjeta.id, programa, new Date());
    }
  }
  return tarjeta;
}

/* ── Regalos de bienvenida y de cumpleaños ─────────────────────────────────── */

export type CumpleDelSocio = {
  /** Día y mes, o null si no lo cargó (o lo borró). */
  fecha: { dia: number; mes: number } | null;
  /** Cuándo lo cargó por última vez. Se conserva al borrarlo: el plazo para cambiarlo sigue corriendo. */
  cargadoEl: Date | null;
};

/** El cumpleaños que cargó el socio. Solo para el propio socio (y /admin). */
export async function cumpleDelSocio(memberId: number): Promise<CumpleDelSocio> {
  const [fila] = await db
    .select({ dia: clubMembers.birthDay, mes: clubMembers.birthMonth, cargadoEl: clubMembers.birthdaySetAt })
    .from(clubMembers)
    .where(eq(clubMembers.id, memberId))
    .limit(1);
  return {
    fecha: fila?.dia && fila.mes ? { dia: fila.dia, mes: fila.mes } : null,
    cargadoEl: fila?.cargadoEl ?? null,
  };
}

function vencimientoDe(desde: Date, dias: number | null): Date | null {
  return dias ? new Date(desde.getTime() + dias * 24 * 60 * 60_000) : null;
}

/**
 * Da el regalo de bienvenida si la tarjeta todavía no lo tuvo. El índice
 * único (tarjeta, ocasión) garantiza que no salga dos veces aunque dos
 * pedidos lleguen a la vez.
 */
async function darRegaloDeBienvenida(
  conexion: Tx | typeof db,
  cardId: number,
  programa: Programa,
  ahora: Date
): Promise<RecompensaVigente | null> {
  const [previo] = await conexion
    .select({ id: clubRewards.id })
    .from(clubRewards)
    .where(and(eq(clubRewards.cardId, cardId), eq(clubRewards.occasion, OCASION_BIENVENIDA)))
    .limit(1);
  if (previo) return null;

  const snapshot = snapshotDeRegalo(programa, "welcome");
  const expiresAt = vencimientoDe(ahora, programa.bienvenida.caducidadDias);
  try {
    const [insercion] = await conexion.insert(clubRewards).values({
      cardId,
      locationId: programa.locationId,
      snapshot,
      kind: "welcome",
      occasion: OCASION_BIENVENIDA,
      unlockedAt: ahora,
      expiresAt,
    });
    return { id: insercion.insertId, kind: "welcome", snapshot, unlockedAt: ahora, expiresAt };
  } catch (error) {
    if (esDuplicado(error)) return null;
    throw error;
  }
}

/**
 * Si hoy cae dentro de la ventana del cumpleaños del socio, le da el regalo
 * de este año (una sola vez). Se llama cuando hace falta saberlo: al abrir
 * la tarjeta, la landing o al escanear en caja. Así no hace falta ninguna
 * tarea programada en el servidor.
 */
export async function asegurarRegaloDeCumple(cardId: number, programa: Programa, ahora = new Date()): Promise<void> {
  if (!programa.enabled || !programa.cumple.enabled) return;

  const [socio] = await db
    .select({ dia: clubMembers.birthDay, mes: clubMembers.birthMonth, cargadoEl: clubMembers.birthdaySetAt })
    .from(clubCards)
    .innerJoin(clubMembers, eq(clubCards.memberId, clubMembers.id))
    .where(and(eq(clubCards.id, cardId), eq(clubCards.locationId, programa.locationId)))
    .limit(1);
  if (!socio?.dia || !socio.mes) return;

  const ventana = ventanaDeCumple({
    dia: socio.dia,
    mes: socio.mes,
    antes: programa.cumple.diasAntes,
    despues: programa.cumple.diasDespues,
    ahora,
    offsetHoras: OFFSET_HOURS,
  });
  if (!ventana || !cumpleConAntiguedad(socio.cargadoEl, ventana.dia)) return;

  const ocasion = ocasionDeCumple(ventana.anio);
  const [previo] = await db
    .select({ id: clubRewards.id })
    .from(clubRewards)
    .where(and(eq(clubRewards.cardId, cardId), eq(clubRewards.occasion, ocasion)))
    .limit(1);
  if (previo) return;

  try {
    await db.insert(clubRewards).values({
      cardId,
      locationId: programa.locationId,
      snapshot: snapshotDeRegalo(programa, "birthday"),
      kind: "birthday",
      occasion: ocasion,
      unlockedAt: ahora,
      expiresAt: ventana.hasta,
    });
  } catch (error) {
    if (!esDuplicado(error)) throw error;
  }
}

/**
 * Las condiciones guardadas de una recompensa. MySQL 8 devuelve la columna
 * JSON ya parseada, pero otros motores (MariaDB) la devuelven como texto: se
 * acepta cualquiera de las dos, como hace `lib/horarios.ts`.
 */
export function snapshotSeguro(valor: unknown): ClubRewardSnapshot {
  return (typeof valor === "string" ? JSON.parse(valor) : valor) as ClubRewardSnapshot;
}

export type RecompensaVigente = {
  id: number;
  kind: ClubRewardKind;
  snapshot: ClubRewardSnapshot;
  unlockedAt: Date;
  expiresAt: Date | null;
};

function condicionVigente(ahora: Date) {
  return and(
    isNull(clubRewards.redeemedAt),
    isNull(clubRewards.voidedAt),
    or(isNull(clubRewards.expiresAt), gt(clubRewards.expiresAt, ahora))
  );
}

/**
 * Las recompensas desbloqueadas y todavía sin usar de una tarjeta: como mucho
 * una de sellos, más los regalos de bienvenida y cumpleaños que tenga.
 */
export async function recompensasPendientes(cardId: number, ahora = new Date()): Promise<RecompensaVigente[]> {
  const filas = await db
    .select({
      id: clubRewards.id,
      kind: clubRewards.kind,
      snapshot: clubRewards.snapshot,
      unlockedAt: clubRewards.unlockedAt,
      expiresAt: clubRewards.expiresAt,
    })
    .from(clubRewards)
    .where(and(eq(clubRewards.cardId, cardId), condicionVigente(ahora)))
    .orderBy(asc(clubRewards.unlockedAt), asc(clubRewards.id));
  return filas.map((fila) => ({ ...fila, kind: fila.kind ?? "stamps", snapshot: snapshotSeguro(fila.snapshot) }));
}

/** ¿La tarjeta tiene su premio de sellos sin canjear? (bloquea completar otra) */
export function tienePremioDeSellos(recompensas: RecompensaVigente[]): boolean {
  return recompensas.some((recompensa) => recompensa.kind === "stamps");
}

/** Los últimos movimientos de una tarjeta, para que el cliente los vea. */
export async function movimientosDeTarjeta(cardId: number, limite = 6) {
  return db
    .select({ id: clubEvents.id, kind: clubEvents.kind, createdAt: clubEvents.createdAt })
    .from(clubEvents)
    .where(and(eq(clubEvents.cardId, cardId), isNull(clubEvents.voidedAt)))
    .orderBy(desc(clubEvents.createdAt))
    .limit(limite);
}

/** Las tarjetas de un socio en todos los locales. Solo para el propio socio. */
export async function tarjetasDelSocio(memberId: number) {
  const filas = await db
    .select({
      cardId: clubCards.id,
      locationId: clubCards.locationId,
      stamps: clubCards.stamps,
      nombre: locations.name,
      displayName: locations.displayName,
      required: clubPrograms.stampsRequired,
      enabled: clubPrograms.enabled,
    })
    .from(clubCards)
    .innerJoin(locations, eq(clubCards.locationId, locations.id))
    .leftJoin(clubPrograms, eq(clubPrograms.locationId, clubCards.locationId))
    .where(eq(clubCards.memberId, memberId))
    .orderBy(desc(clubCards.lastStampAt));
  return filas.map((fila) => ({
    ...fila,
    nombre: fila.displayName?.trim() || fila.nombre,
    required: fila.required ?? 10,
    enabled: fila.enabled ?? false,
  }));
}

/* ── Caja: encontrar la tarjeta ────────────────────────────────────────────── */

/**
 * La tarjeta que muestra el cliente: el QR escaneado o el código corto que
 * dicta. Siempre de ESTE local: un QR de otro local no se encuentra.
 */
export async function tarjetaPorCodigo(locationId: number, valor: string): Promise<number | null> {
  const desdeQr = leerTokenDeQr(valor);
  if (desdeQr !== null) {
    const [fila] = await db
      .select({ id: clubCards.id })
      .from(clubCards)
      .where(and(eq(clubCards.id, desdeQr), eq(clubCards.locationId, locationId)))
      .limit(1);
    return fila?.id ?? null;
  }

  const corto = normalizarCodigoCorto(valor);
  if (corto.length !== 6) return null;
  const ventana = ventanaActual();
  const tarjetas = await db
    .select({ id: clubCards.id })
    .from(clubCards)
    .where(eq(clubCards.locationId, locationId));
  for (const { id } of tarjetas) {
    if (codigoCorto(id, ventana) === corto || codigoCorto(id, ventana - 1) === corto) return id;
  }
  return null;
}

export type Ficha = {
  cardId: number;
  alias: string;
  nombre: string | null;
  stamps: number;
  required: number;
  ultimoSello: Date | null;
  ultimoEmpleado: string | null;
  recompensas: RecompensaVigente[];
  /** Hasta cuándo no se puede volver a sellar (tiempo mínimo entre sellos). */
  esperaHasta: Date | null;
  limiteDiario: boolean;
};

async function sellosDeHoy(cardId: number, desde: Date): Promise<number> {
  const [fila] = await db
    .select({ n: count() })
    .from(clubEvents)
    .where(
      and(
        eq(clubEvents.cardId, cardId),
        eq(clubEvents.kind, "stamp"),
        isNull(clubEvents.voidedAt),
        gte(clubEvents.createdAt, desde)
      )
    );
  return Number(fila?.n ?? 0);
}

export async function fichaDeTarjeta(cardId: number, programa: Programa): Promise<Ficha | null> {
  const [fila] = await db
    .select({
      id: clubCards.id,
      alias: clubCards.alias,
      stamps: clubCards.stamps,
      lastStampAt: clubCards.lastStampAt,
      nombre: clubMembers.firstName,
    })
    .from(clubCards)
    .innerJoin(clubMembers, eq(clubCards.memberId, clubMembers.id))
    .where(and(eq(clubCards.id, cardId), eq(clubCards.locationId, programa.locationId)))
    .limit(1);
  if (!fila) return null;

  const ahora = new Date();
  await asegurarRegaloDeCumple(cardId, programa, ahora);
  const [recompensas, ultimo, hoy] = await Promise.all([
    recompensasPendientes(cardId, ahora),
    db
      .select({ nombre: waiters.name })
      .from(clubEvents)
      .leftJoin(waiters, eq(clubEvents.waiterId, waiters.id))
      .where(and(eq(clubEvents.cardId, cardId), eq(clubEvents.kind, "stamp"), isNull(clubEvents.voidedAt)))
      .orderBy(desc(clubEvents.createdAt))
      .limit(1),
    programa.dailyLimit ? sellosDeHoy(cardId, startOfLocalDay(ahora)) : Promise.resolve(0),
  ]);

  const espera =
    fila.lastStampAt && programa.cooldownMinutes > 0
      ? new Date(fila.lastStampAt.getTime() + programa.cooldownMinutes * 60_000)
      : null;

  return {
    cardId: fila.id,
    alias: fila.alias,
    nombre: fila.nombre,
    stamps: fila.stamps,
    required: programa.stampsRequired,
    ultimoSello: fila.lastStampAt,
    ultimoEmpleado: ultimo[0]?.nombre ?? null,
    recompensas,
    esperaHasta: espera && espera > ahora ? espera : null,
    limiteDiario: programa.dailyLimit ? hoy >= programa.dailyLimit : false,
  };
}

/* ── Caja: sellar, canjear, deshacer ───────────────────────────────────────── */

type Origen = { waiterId: number | null; deviceId: number | null; requestKey: string };

export type ResultadoSello =
  | {
      ok: true;
      eventId: number;
      stamps: number;
      required: number;
      desbloqueo: RecompensaVigente | null;
      /** El regalo de bienvenida que desbloqueó este sello (el primero), si hay. */
      regalo: RecompensaVigente | null;
    }
  | { ok: false; motivo: "apagado" | "noExiste" | "espera" | "limite" | "pendiente"; hasta?: Date };

export async function sellar(
  args: Origen & { cardId: number; locationId: number }
): Promise<ResultadoSello> {
  try {
    return await db.transaction((tx) => sellarEn(tx, args));
  } catch (error) {
    // La misma petición llegó dos veces a la vez: la otra ya selló.
    if (esDuplicado(error)) return resultadoPrevio(args.requestKey, args.locationId);
    throw error;
  }
}

async function resultadoPrevio(requestKey: string, locationId: number): Promise<ResultadoSello> {
  const [previo] = await db
    .select({ id: clubEvents.id, cardId: clubEvents.cardId })
    .from(clubEvents)
    .where(eq(clubEvents.requestKey, requestKey))
    .limit(1);
  if (!previo) return { ok: false, motivo: "noExiste" };
  const [tarjeta] = await db.select({ stamps: clubCards.stamps }).from(clubCards).where(eq(clubCards.id, previo.cardId));
  const programa = await programaDelLocal(locationId);
  return {
    ok: true,
    eventId: previo.id,
    stamps: tarjeta?.stamps ?? 0,
    required: programa.stampsRequired,
    desbloqueo: null,
    regalo: null,
  };
}

async function sellarEn(
  tx: Tx,
  { cardId, locationId, waiterId, deviceId, requestKey }: Origen & { cardId: number; locationId: number }
): Promise<ResultadoSello> {
  const [repetido] = await tx
    .select({ id: clubEvents.id })
    .from(clubEvents)
    .where(eq(clubEvents.requestKey, requestKey))
    .limit(1);
  if (repetido) return resultadoPrevio(requestKey, locationId);

  const [filaPrograma] = await tx
    .select()
    .from(clubPrograms)
    .where(eq(clubPrograms.locationId, locationId))
    .limit(1);
  if (!filaPrograma?.enabled) return { ok: false, motivo: "apagado" };
  const programa = aPrograma(filaPrograma);

  // Bloquea la fila: dos cajas sellando a la vez la misma tarjeta esperan su turno.
  const [tarjeta] = await tx
    .select()
    .from(clubCards)
    .where(and(eq(clubCards.id, cardId), eq(clubCards.locationId, locationId)))
    .limit(1)
    .for("update");
  if (!tarjeta) return { ok: false, motivo: "noExiste" };

  const ahora = new Date();
  if (tarjeta.lastStampAt && programa.cooldownMinutes > 0) {
    const hasta = new Date(tarjeta.lastStampAt.getTime() + programa.cooldownMinutes * 60_000);
    if (hasta > ahora) return { ok: false, motivo: "espera", hasta };
  }

  if (programa.dailyLimit) {
    const [hoy] = await tx
      .select({ n: count() })
      .from(clubEvents)
      .where(
        and(
          eq(clubEvents.cardId, cardId),
          eq(clubEvents.kind, "stamp"),
          isNull(clubEvents.voidedAt),
          gte(clubEvents.createdAt, startOfLocalDay(ahora))
        )
      );
    if (Number(hoy?.n ?? 0) >= programa.dailyLimit) return { ok: false, motivo: "limite" };
  }

  const nuevos = tarjeta.stamps + 1;
  const completa = nuevos >= programa.stampsRequired;

  // Como mucho una recompensa pendiente: la tarjeta nueva puede ir sumando,
  // pero no completarse otra vez hasta que se canjee la anterior.
  if (completa) {
    const [pendiente] = await tx
      .select({ id: clubRewards.id })
      .from(clubRewards)
      .where(and(eq(clubRewards.cardId, cardId), eq(clubRewards.kind, "stamps"), condicionVigente(ahora)))
      .limit(1);
    if (pendiente) return { ok: false, motivo: "pendiente" };
  }

  let desbloqueo: RecompensaVigente | null = null;
  if (completa) {
    const snapshot = snapshotDe(programa);
    const expiresAt = programa.rewardExpiryDays
      ? new Date(ahora.getTime() + programa.rewardExpiryDays * 24 * 60 * 60_000)
      : null;
    const [insercion] = await tx
      .insert(clubRewards)
      .values({ cardId, locationId, snapshot, kind: "stamps", unlockedAt: ahora, expiresAt });
    desbloqueo = { id: insercion.insertId, kind: "stamps", snapshot, unlockedAt: ahora, expiresAt };
  }

  // Regalo de bienvenida "con la primera compra": el primer sello válido de
  // la tarjeta (sin sellos anteriores) lo desbloquea. Comparte el instante con
  // el evento del sello: así deshacer ese sello lo encuentra y lo anula.
  let regalo: RecompensaVigente | null = null;
  if (programa.bienvenida.enabled && !programa.bienvenida.alUnirse && tarjeta.lastStampAt === null) {
    regalo = await darRegaloDeBienvenida(tx, cardId, programa, ahora);
  }

  const [evento] = await tx.insert(clubEvents).values({
    locationId,
    cardId,
    kind: "stamp",
    rewardId: desbloqueo?.id ?? null,
    waiterId,
    deviceId,
    requestKey,
    createdAt: ahora,
  });

  await tx
    .update(clubCards)
    .set({ stamps: completa ? 0 : nuevos, lastStampAt: ahora })
    .where(eq(clubCards.id, cardId));

  return {
    ok: true,
    eventId: evento.insertId,
    stamps: completa ? programa.stampsRequired : nuevos,
    required: programa.stampsRequired,
    desbloqueo,
    regalo,
  };
}

export type ResultadoCanje =
  | { ok: true; eventId: number; snapshot: ClubRewardSnapshot }
  | { ok: false; motivo: "noExiste" | "usada" | "caducada" };

export async function canjear(
  args: Origen & { rewardId: number; cardId: number; locationId: number }
): Promise<ResultadoCanje> {
  try {
    return await db.transaction(async (tx) => {
      const [repetido] = await tx
        .select({ id: clubEvents.id, rewardId: clubEvents.rewardId })
        .from(clubEvents)
        .where(eq(clubEvents.requestKey, args.requestKey))
        .limit(1);

      const [recompensa] = await tx
        .select()
        .from(clubRewards)
        .where(
          and(
            eq(clubRewards.id, args.rewardId),
            eq(clubRewards.cardId, args.cardId),
            eq(clubRewards.locationId, args.locationId)
          )
        )
        .limit(1)
        .for("update");
      if (!recompensa || recompensa.voidedAt) return { ok: false, motivo: "noExiste" } as const;
      if (repetido) return { ok: true, eventId: repetido.id, snapshot: snapshotSeguro(recompensa.snapshot) } as const;
      if (recompensa.redeemedAt) return { ok: false, motivo: "usada" } as const;

      const ahora = new Date();
      if (recompensa.expiresAt && recompensa.expiresAt <= ahora) return { ok: false, motivo: "caducada" } as const;

      const [evento] = await tx.insert(clubEvents).values({
        locationId: args.locationId,
        cardId: args.cardId,
        kind: "redeem",
        rewardId: recompensa.id,
        waiterId: args.waiterId,
        deviceId: args.deviceId,
        requestKey: args.requestKey,
        createdAt: ahora,
      });
      await tx
        .update(clubRewards)
        .set({ redeemedAt: ahora, redeemedByWaiterId: args.waiterId })
        .where(eq(clubRewards.id, recompensa.id));

      return { ok: true, eventId: evento.insertId, snapshot: snapshotSeguro(recompensa.snapshot) } as const;
    });
  } catch (error) {
    if (esDuplicado(error)) return { ok: false, motivo: "usada" };
    throw error;
  }
}

/** Ventana en la que la caja puede deshacer lo último que hizo. */
export const VENTANA_DESHACER_MS = 2 * 60_000;

export type ResultadoAnulacion =
  | { ok: true }
  | { ok: false; motivo: "noExiste" | "anulado" | "tarde" | "yaCanjeada" };

/**
 * Revierte un sello o un canje. Desde la caja (`deviceId` y ventana de 2
 * minutos) o desde el panel (sin límite de tiempo, con motivo).
 * Anular no borra: el movimiento queda tachado con quién, cuándo y por qué.
 */
export async function anularMovimiento({
  eventId,
  locationIds,
  quien,
  motivo,
  desdeCaja,
}: {
  eventId: number;
  locationIds: number[];
  quien: string;
  motivo: string;
  desdeCaja?: { deviceId: number };
}): Promise<ResultadoAnulacion> {
  if (locationIds.length === 0) return { ok: false, motivo: "noExiste" };

  return db.transaction(async (tx) => {
    const [evento] = await tx
      .select()
      .from(clubEvents)
      .where(and(eq(clubEvents.id, eventId), inArray(clubEvents.locationId, locationIds)))
      .limit(1)
      .for("update");
    if (!evento) return { ok: false, motivo: "noExiste" } as const;
    if (evento.voidedAt) return { ok: false, motivo: "anulado" } as const;

    const ahora = new Date();
    if (desdeCaja) {
      if (evento.deviceId !== desdeCaja.deviceId) return { ok: false, motivo: "noExiste" } as const;
      if (ahora.getTime() - evento.createdAt.getTime() > VENTANA_DESHACER_MS) {
        return { ok: false, motivo: "tarde" } as const;
      }
    }

    const [tarjeta] = await tx
      .select()
      .from(clubCards)
      .where(eq(clubCards.id, evento.cardId))
      .limit(1)
      .for("update");
    if (!tarjeta) return { ok: false, motivo: "noExiste" } as const;

    if (evento.kind === "stamp") {
      // El regalo de bienvenida que desbloqueó este sello (si fue el primero)
      // se cae con él. Se libera su ocasión para que el próximo primer sello
      // lo vuelva a dar.
      const regalos = await tx
        .select({ id: clubRewards.id, redeemedAt: clubRewards.redeemedAt })
        .from(clubRewards)
        .where(
          and(
            eq(clubRewards.cardId, tarjeta.id),
            eq(clubRewards.kind, "welcome"),
            eq(clubRewards.unlockedAt, evento.createdAt),
            isNull(clubRewards.voidedAt)
          )
        );
      if (regalos.some((regalo) => regalo.redeemedAt)) return { ok: false, motivo: "yaCanjeada" } as const;
      if (regalos.length > 0) {
        await tx
          .update(clubRewards)
          .set({ voidedAt: ahora, occasion: null })
          .where(inArray(clubRewards.id, regalos.map((regalo) => regalo.id)));
      }

      if (evento.rewardId) {
        // Este sello completó la tarjeta: la recompensa que desbloqueó se cae.
        const [recompensa] = await tx
          .select()
          .from(clubRewards)
          .where(eq(clubRewards.id, evento.rewardId))
          .limit(1);
        if (recompensa?.redeemedAt) return { ok: false, motivo: "yaCanjeada" } as const;
        if (recompensa) {
          await tx.update(clubRewards).set({ voidedAt: ahora }).where(eq(clubRewards.id, recompensa.id));
        }
        const requeridos = recompensa ? snapshotSeguro(recompensa.snapshot).stampsRequired : 10;
        await tx
          .update(clubCards)
          .set({ stamps: Math.min(tarjeta.stamps + requeridos - 1, requeridos - 1) })
          .where(eq(clubCards.id, tarjeta.id));
      } else {
        await tx
          .update(clubCards)
          .set({ stamps: Math.max(0, tarjeta.stamps - 1) })
          .where(eq(clubCards.id, tarjeta.id));
      }
      // El tiempo mínimo entre sellos se calcula desde el último sello válido.
      const [anterior] = await tx
        .select({ createdAt: clubEvents.createdAt })
        .from(clubEvents)
        .where(
          and(
            eq(clubEvents.cardId, tarjeta.id),
            eq(clubEvents.kind, "stamp"),
            isNull(clubEvents.voidedAt),
            sql`${clubEvents.id} <> ${evento.id}`
          )
        )
        .orderBy(desc(clubEvents.createdAt))
        .limit(1);
      await tx
        .update(clubCards)
        .set({ lastStampAt: anterior?.createdAt ?? null })
        .where(eq(clubCards.id, tarjeta.id));
    } else if (evento.rewardId) {
      await tx
        .update(clubRewards)
        .set({ redeemedAt: null, redeemedByWaiterId: null })
        .where(eq(clubRewards.id, evento.rewardId));
    }

    await tx
      .update(clubEvents)
      .set({ voidedAt: ahora, voidedBy: quien.slice(0, 160), voidReason: motivo.slice(0, 200) })
      .where(eq(clubEvents.id, evento.id));

    return { ok: true } as const;
  });
}

/* ── Panel: cifras, socios, historial ──────────────────────────────────────── */

export async function resumenDelClub(locationId: number, desde: Date) {
  const ahora = new Date();
  const enUnaSemana = new Date(ahora.getTime() + 7 * 24 * 60 * 60_000);
  const sellosValidos = and(
    eq(clubEvents.locationId, locationId),
    eq(clubEvents.kind, "stamp"),
    isNull(clubEvents.voidedAt),
    gte(clubEvents.createdAt, desde)
  );

  const canjesValidos = and(
    eq(clubEvents.locationId, locationId),
    eq(clubEvents.kind, "redeem"),
    isNull(clubEvents.voidedAt),
    gte(clubEvents.createdAt, desde)
  );

  const [socios, nuevos, sellos, desbloqueadas, canjes, pendientes, porCaducar, vuelven, ranking, regalos, regalosCanjeados] =
    await Promise.all([
      db.select({ n: count() }).from(clubCards).where(eq(clubCards.locationId, locationId)),
      db
        .select({ n: count() })
        .from(clubCards)
        .where(and(eq(clubCards.locationId, locationId), gte(clubCards.createdAt, desde))),
      db.select({ n: count() }).from(clubEvents).where(sellosValidos),
      db
        .select({ n: count() })
        .from(clubRewards)
        .where(
          and(
            eq(clubRewards.locationId, locationId),
            eq(clubRewards.kind, "stamps"),
            gte(clubRewards.unlockedAt, desde),
            isNull(clubRewards.voidedAt)
          )
        ),
      db
        .select({ n: count() })
        .from(clubEvents)
        .innerJoin(clubRewards, eq(clubEvents.rewardId, clubRewards.id))
        .where(and(canjesValidos, eq(clubRewards.kind, "stamps"))),
      db
        .select({ n: count() })
        .from(clubRewards)
        .where(and(eq(clubRewards.locationId, locationId), condicionVigente(ahora))),
      db
        .select({ n: count() })
        .from(clubRewards)
        .where(
          and(
            eq(clubRewards.locationId, locationId),
            condicionVigente(ahora),
            isNotNull(clubRewards.expiresAt),
            lte(clubRewards.expiresAt, enUnaSemana)
          )
        ),
      db
        .select({ cardId: clubEvents.cardId })
        .from(clubEvents)
        .where(sellosValidos)
        .groupBy(clubEvents.cardId)
        .having(sql`count(distinct date(${clubEvents.createdAt})) >= 2`),
      db
        .select({ waiterId: clubEvents.waiterId, nombre: waiters.name, n: count() })
        .from(clubEvents)
        .leftJoin(waiters, eq(clubEvents.waiterId, waiters.id))
        .where(sellosValidos)
        .groupBy(clubEvents.waiterId, waiters.name)
        .orderBy(desc(count()))
        .limit(5),
      db
        .select({ kind: clubRewards.kind, n: count() })
        .from(clubRewards)
        .where(
          and(
            eq(clubRewards.locationId, locationId),
            inArray(clubRewards.kind, ["welcome", "birthday"]),
            gte(clubRewards.unlockedAt, desde),
            isNull(clubRewards.voidedAt)
          )
        )
        .groupBy(clubRewards.kind),
      db
        .select({ n: count() })
        .from(clubEvents)
        .innerJoin(clubRewards, eq(clubEvents.rewardId, clubRewards.id))
        .where(and(canjesValidos, inArray(clubRewards.kind, ["welcome", "birthday"]))),
    ]);
  const regalosDe = (kind: ClubRewardKind) => Number(regalos.find((fila) => fila.kind === kind)?.n ?? 0);

  return {
    socios: Number(socios[0]?.n ?? 0),
    nuevos: Number(nuevos[0]?.n ?? 0),
    sellos: Number(sellos[0]?.n ?? 0),
    desbloqueadas: Number(desbloqueadas[0]?.n ?? 0),
    canjes: Number(canjes[0]?.n ?? 0),
    pendientes: Number(pendientes[0]?.n ?? 0),
    porCaducar: Number(porCaducar[0]?.n ?? 0),
    vuelven: vuelven.length,
    ranking: ranking.map((fila) => ({ nombre: fila.nombre, sellos: Number(fila.n) })),
    regalosBienvenida: regalosDe("welcome"),
    regalosCumple: regalosDe("birthday"),
    regalosCanjeados: Number(regalosCanjeados[0]?.n ?? 0),
  };
}

/** Los socios del local. Sin email: alias, nombre de pila si lo dio, sellos y fechas. */
export async function sociosDelLocal(locationId: number, limite: number, desplazamiento: number) {
  const [filas, total] = await Promise.all([
    db
      .select({
        cardId: clubCards.id,
        alias: clubCards.alias,
        nombre: clubMembers.firstName,
        stamps: clubCards.stamps,
        lastStampAt: clubCards.lastStampAt,
        createdAt: clubCards.createdAt,
      })
      .from(clubCards)
      .innerJoin(clubMembers, eq(clubCards.memberId, clubMembers.id))
      .where(eq(clubCards.locationId, locationId))
      .orderBy(sql`${clubCards.lastStampAt} is null`, desc(clubCards.lastStampAt), desc(clubCards.createdAt))
      .limit(limite)
      .offset(desplazamiento),
    db.select({ n: count() }).from(clubCards).where(eq(clubCards.locationId, locationId)),
  ]);

  const ids = filas.map((fila) => fila.cardId);
  const conPremio = ids.length
    ? await db
        .select({ cardId: clubRewards.cardId })
        .from(clubRewards)
        .where(and(inArray(clubRewards.cardId, ids), condicionVigente(new Date())))
    : [];
  const pendientes = new Set(conPremio.map((fila) => fila.cardId));

  return {
    total: Number(total[0]?.n ?? 0),
    filas: filas.map((fila) => ({ ...fila, recompensa: pendientes.has(fila.cardId) })),
  };
}

export type MovimientoDelPanel = {
  id: number;
  kind: ClubEventKind;
  createdAt: Date;
  alias: string;
  empleado: string | null;
  dispositivo: string | null;
  desbloqueo: boolean;
  /** En un canje: si fue un regalo de bienvenida o de cumpleaños. */
  regalo: Exclude<ClubRewardKind, "stamps"> | null;
  voidedAt: Date | null;
  voidedBy: string | null;
  voidReason: string | null;
};

export async function historialDelLocal(
  locationId: number,
  limite: number,
  desplazamiento: number
): Promise<{ total: number; filas: MovimientoDelPanel[] }> {
  const [filas, total] = await Promise.all([
    db
      .select({
        id: clubEvents.id,
        kind: clubEvents.kind,
        createdAt: clubEvents.createdAt,
        rewardId: clubEvents.rewardId,
        rewardKind: clubRewards.kind,
        alias: clubCards.alias,
        empleado: waiters.name,
        dispositivo: clubDevices.name,
        voidedAt: clubEvents.voidedAt,
        voidedBy: clubEvents.voidedBy,
        voidReason: clubEvents.voidReason,
      })
      .from(clubEvents)
      .innerJoin(clubCards, eq(clubEvents.cardId, clubCards.id))
      .leftJoin(clubRewards, eq(clubEvents.rewardId, clubRewards.id))
      .leftJoin(waiters, eq(clubEvents.waiterId, waiters.id))
      .leftJoin(clubDevices, eq(clubEvents.deviceId, clubDevices.id))
      .where(eq(clubEvents.locationId, locationId))
      .orderBy(desc(clubEvents.createdAt))
      .limit(limite)
      .offset(desplazamiento),
    db.select({ n: count() }).from(clubEvents).where(eq(clubEvents.locationId, locationId)),
  ]);
  return {
    total: Number(total[0]?.n ?? 0),
    filas: filas.map(({ rewardId, rewardKind, ...fila }) => ({
      ...fila,
      desbloqueo: fila.kind === "stamp" && rewardId !== null,
      regalo:
        fila.kind === "redeem" && (rewardKind === "welcome" || rewardKind === "birthday") ? rewardKind : null,
    })),
  };
}

/* ── Caja: dispositivos y empleados ────────────────────────────────────────── */

export async function dispositivosDelLocal(locationId: number) {
  return db
    .select({
      id: clubDevices.id,
      name: clubDevices.name,
      createdAt: clubDevices.createdAt,
      lastUsedAt: clubDevices.lastUsedAt,
    })
    .from(clubDevices)
    .where(and(eq(clubDevices.locationId, locationId), isNull(clubDevices.revokedAt)))
    .orderBy(desc(clubDevices.createdAt));
}

export async function empleadosDelLocal(locationId: number) {
  const filas = await db
    .select({ id: waiters.id, name: waiters.name, active: waiters.active, pinHash: waiters.pinHash })
    .from(waiters)
    .where(eq(waiters.locationId, locationId))
    .orderBy(desc(waiters.active), asc(waiters.name));
  return filas.map(({ pinHash, ...fila }) => ({ ...fila, tienePin: Boolean(pinHash) }));
}
