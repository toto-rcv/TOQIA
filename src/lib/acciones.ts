/**
 * Las cosas que puede tocar el cliente en la página después de abrirla, tal
 * como se guardan en `scan_events.kind`.
 *
 * Vive acá, sin dependencias, y no en `db/schema.ts`: la usan también
 * componentes de cliente (el filtro de Interacciones), y el esquema arrastra
 * drizzle consigo.
 *
 * El orden es el que se usa en los filtros: primero lo que se busca sentado a
 * la mesa, después lo de contactar y llegar.
 */
export const ACCIONES = [
  "carta",
  "idioma",
  "wifi",
  "horarios",
  "whatsapp",
  "llamar",
  "mapa",
  "reservar",
  "web",
  "instagram",
  // La tarjeta del Club de recompensas, debajo de la reseña.
  "club",
] as const;

export type Accion = (typeof ACCIONES)[number];

export function esAccion(valor: unknown): valor is Accion {
  return typeof valor === "string" && (ACCIONES as readonly string[]).includes(valor);
}
