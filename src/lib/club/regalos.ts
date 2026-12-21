/**
 * Las fechas del regalo de cumpleaños, sin base de datos ni servidor: se
 * pueden probar sueltas y las usa también el cliente para mostrar avisos.
 *
 * El cumpleaños se guarda sin año (día y mes). Los días se cuentan en la hora
 * local del negocio, con el mismo desfase fijo que el resto de TOQIA
 * (`APP_UTC_OFFSET_HOURS`, ver lib/time.ts).
 */

const DIA_MS = 24 * 60 * 60_000;
const HORA_MS = 60 * 60_000;

/** El regalo solo se da si el cumpleaños se cargó al menos estos días antes. */
export const ANTIGUEDAD_MINIMA_DIAS = 30;
/** El socio puede cambiar su cumpleaños una vez cada tantos días. */
export const CAMBIO_CADA_DIAS = 365;

export const VENTANA_ANTES_POR_DEFECTO = 3;
export const VENTANA_DESPUES_POR_DEFECTO = 7;

/** Días del mes contando un año bisiesto: el 29 de febrero es una fecha válida. */
function diasDelMes(mes: number): number {
  return new Date(Date.UTC(2024, mes, 0)).getUTCDate();
}

export function esCumpleValido(dia: number, mes: number): boolean {
  return (
    Number.isInteger(dia) &&
    Number.isInteger(mes) &&
    mes >= 1 &&
    mes <= 12 &&
    dia >= 1 &&
    dia <= diasDelMes(mes)
  );
}

/**
 * El instante en que empieza ese día en la hora local. El 29 de febrero, en
 * los años que no lo tienen, se festeja el 28.
 */
function inicioDelDia(anio: number, mes: number, dia: number, offsetHoras: number): Date {
  const esBisiesto = (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
  const diaReal = mes === 2 && dia === 29 && !esBisiesto ? 28 : dia;
  return new Date(Date.UTC(anio, mes - 1, diaReal) - offsetHoras * HORA_MS);
}

export type VentanaDeCumple = {
  anio: number;
  /** El inicio del día del cumpleaños. */
  dia: Date;
  /** Desde cuándo vale el regalo. */
  desde: Date;
  /** Hasta cuándo vale (exclusivo: el inicio del día siguiente al último). */
  hasta: Date;
};

/**
 * La ventana del regalo que contiene a `ahora`, o null si hoy no toca.
 * Mira el año anterior y el siguiente para los cumpleaños de fin y
 * principio de año (un 30 de diciembre con 7 días después llega a enero).
 */
export function ventanaDeCumple({
  dia,
  mes,
  antes,
  despues,
  ahora,
  offsetHoras,
}: {
  dia: number;
  mes: number;
  antes: number;
  despues: number;
  ahora: Date;
  offsetHoras: number;
}): VentanaDeCumple | null {
  if (!esCumpleValido(dia, mes)) return null;
  const anioLocal = new Date(ahora.getTime() + offsetHoras * HORA_MS).getUTCFullYear();
  for (const anio of [anioLocal - 1, anioLocal, anioLocal + 1]) {
    const inicio = inicioDelDia(anio, mes, dia, offsetHoras);
    const desde = new Date(inicio.getTime() - antes * DIA_MS);
    const hasta = new Date(inicio.getTime() + (despues + 1) * DIA_MS);
    if (ahora >= desde && ahora < hasta) return { anio, dia: inicio, desde, hasta };
  }
  return null;
}

/**
 * ¿El cumpleaños se cargó con tiempo? Así nadie pone "hoy" en caja para
 * llevarse el regalo en el momento.
 */
export function cumpleConAntiguedad(cargadoEl: Date | null, diaDelCumple: Date): boolean {
  if (!cargadoEl) return false;
  return cargadoEl.getTime() <= diaDelCumple.getTime() - ANTIGUEDAD_MINIMA_DIAS * DIA_MS;
}

/** Desde cuándo puede volver a cambiarlo; null si ya puede. */
export function proximoCambioDeCumple(cargadoEl: Date | null, ahora: Date): Date | null {
  if (!cargadoEl) return null;
  const desde = new Date(cargadoEl.getTime() + CAMBIO_CADA_DIAS * DIA_MS);
  return desde > ahora ? desde : null;
}

/** Clave única del regalo de un año: "cumple-2027". */
export function ocasionDeCumple(anio: number): string {
  return `cumple-${anio}`;
}

export const OCASION_BIENVENIDA = "welcome";
