import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import { env } from "@/lib/env";

/**
 * Todo lo que el Club firma o esconde.
 *
 * Las claves se derivan de BETTER_AUTH_SECRET con un uso distinto para cada
 * cosa: así no hace falta una variable de entorno nueva y una firma de QR no
 * sirve nunca como firma de un ticket de caja, aunque el texto coincida.
 *
 * Solo para el servidor: importa `node:crypto` y lee el secreto.
 */

function clave(uso: string): Buffer {
  return createHmac("sha256", env.betterAuthSecret).update(`toqia-club:${uso}`).digest();
}

function firmar(uso: string, texto: string, largo = 22): string {
  return createHmac("sha256", clave(uso)).update(texto).digest("base64url").slice(0, largo);
}

export function sha256(valor: string): string {
  return createHash("sha256").update(valor).digest("hex");
}

export function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function tokenAleatorio(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/* ── Código del email ──────────────────────────────────────────────────────── */

export function codigoDeSeisDigitos(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** El código nunca se guarda en claro: solo este HMAC, atado al email. */
export function hashDeCodigo(email: string, codigo: string): string {
  return createHmac("sha256", clave("codigo")).update(`${email}:${codigo}`).digest("hex");
}

/* ── PIN de los empleados ──────────────────────────────────────────────────── */

/**
 * Determinista a propósito: permite buscar al empleado por su PIN y comprobar
 * que no se repita dentro del local. Con 10.000 PIN posibles un hash lento no
 * protegería nada; lo que protege es que solo se puede probar desde un
 * dispositivo de caja vinculado, y con un límite de intentos.
 */
export function hashDePin(locationId: number, pin: string): string {
  return createHmac("sha256", clave("pin")).update(`${locationId}:${pin}`).digest("hex");
}

/* ── QR rotativo del cliente ───────────────────────────────────────────────── */

/** Cada cuánto cambia el QR. Una captura de pantalla vale como mucho el doble. */
export const VENTANA_QR_MS = 30_000;

export function ventanaActual(ahora = Date.now()): number {
  return Math.floor(ahora / VENTANA_QR_MS);
}

/** Lo que lleva el QR: `TQC1.<tarjeta>.<ventana>.<firma>`. */
export function tokenDeQr(cardId: number, ahora = Date.now()): string {
  const ventana = ventanaActual(ahora);
  return `TQC1.${cardId}.${ventana}.${firmar("qr", `${cardId}.${ventana}`)}`;
}

/** La tarjeta del QR, o null si es falso o ya caducó (más de 60 s). */
export function leerTokenDeQr(token: string, ahora = Date.now()): number | null {
  const m = /^TQC1\.(\d{1,10})\.(\d{1,15})\.([A-Za-z0-9_-]{22})$/.exec(token.trim());
  if (!m) return null;
  const cardId = Number(m[1]);
  const ventana = Number(m[2]);
  const actual = ventanaActual(ahora);
  if (ventana !== actual && ventana !== actual - 1) return null;
  return iguales(firmar("qr", `${cardId}.${ventana}`), m[3]) ? cardId : null;
}

/** Sin 0/O, 1/I/L: el código se dicta en voz alta o se teclea mirando otro móvil. */
const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** El código corto que acompaña al QR, por si la cámara de la caja falla. */
export function codigoCorto(cardId: number, ventana = ventanaActual()): string {
  const h = createHmac("sha256", clave("corto")).update(`${cardId}.${ventana}`).digest();
  let codigo = "";
  for (let i = 0; i < 6; i++) codigo += ALFABETO[h[i] % ALFABETO.length];
  return codigo;
}

export function normalizarCodigoCorto(valor: string): string {
  return valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function aliasAleatorio(): string {
  let alias = "";
  for (let i = 0; i < 4; i++) alias += ALFABETO[randomInt(0, ALFABETO.length)];
  return alias;
}

/* ── Ticket de caja ────────────────────────────────────────────────────────── */

/**
 * Después de escanear, la caja recibe un ticket para sellar o canjear en los
 * 5 minutos siguientes. El QR caduca en 60 s; el empleado puede tardar más en
 * cobrar, y no tiene sentido pedirle al cliente que lo vuelva a mostrar.
 * El ticket está atado al dispositivo: no sirve copiado a otro.
 */
const TICKET_MS = 5 * 60_000;

export function crearTicket(cardId: number, deviceId: number, ahora = Date.now()): string {
  const base = `${cardId}.${deviceId}.${ahora + TICKET_MS}`;
  return `${base}.${firmar("ticket", base)}`;
}

export function leerTicket(ticket: string, deviceId: number, ahora = Date.now()): number | null {
  const m = /^(\d{1,10})\.(\d{1,10})\.(\d{1,15})\.([A-Za-z0-9_-]{22})$/.exec(ticket);
  if (!m) return null;
  if (Number(m[2]) !== deviceId || Number(m[3]) < ahora) return null;
  const base = `${m[1]}.${m[2]}.${m[3]}`;
  return iguales(firmar("ticket", base), m[4]) ? Number(m[1]) : null;
}

/* ── Empleado que está validando ───────────────────────────────────────────── */

const TURNO_MS = 12 * 60 * 60_000;

/** Lo que guarda la cookie del turno: qué empleado, en qué dispositivo y hasta cuándo. */
export function crearTurno(waiterId: number, deviceId: number, ahora = Date.now()): string {
  const base = `${waiterId}.${deviceId}.${ahora + TURNO_MS}`;
  return `${base}.${firmar("turno", base)}`;
}

export function leerTurno(valor: string | undefined, deviceId: number, ahora = Date.now()): number | null {
  if (!valor) return null;
  const m = /^(\d{1,10})\.(\d{1,10})\.(\d{1,15})\.([A-Za-z0-9_-]{22})$/.exec(valor);
  if (!m) return null;
  if (Number(m[2]) !== deviceId || Number(m[3]) < ahora) return null;
  const base = `${m[1]}.${m[2]}.${m[3]}`;
  return iguales(firmar("turno", base), m[4]) ? Number(m[1]) : null;
}

export const DURACION_TURNO_S = TURNO_MS / 1000;

/* ── Vincular una caja con código ──────────────────────────────────────────── */

/** 8 caracteres sin ambiguos (31^8 ≈ 8,5 × 10^11): imposible de adivinar con el límite de intentos. */
export function codigoDeVinculacion(): string {
  let codigo = "";
  for (let i = 0; i < 8; i++) codigo += ALFABETO[randomInt(0, ALFABETO.length)];
  return codigo;
}

/** "abcd-2345" → "ABCD2345". Tolera espacios, guiones y minúsculas. */
export function normalizarCodigoDeVinculacion(valor: string): string {
  return valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function hashDeVinculacion(codigo: string): string {
  return createHmac("sha256", clave("vinculo")).update(codigo).digest("hex");
}
