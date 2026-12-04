/**
 * Colores elegidos por el local (hoy: el de los precios de la carta).
 *
 * Este valor termina en un atributo `style` de la página pública, así que la
 * regla es una sola y estricta: `#RRGGBB`, seis dígitos hexadecimales, nada
 * más. Ni `#abc`, ni `rgb(...)`, ni nombres (`red`), ni espacios, ni comas: un
 * texto libre en CSS es la puerta para meter `url(...)`, `;` o `}`. Lo que no
 * encaja se rechaza, no se "arregla".
 *
 * Sin dependencias del servidor: lo usan la acción y el editor del panel.
 */

const HEX_ESTRICTO = /^#[0-9A-Fa-f]{6}$/;

/**
 * Valida y normaliza (a mayúsculas) un color `#RRGGBB`.
 *
 *   - `""` o solo espacios → `{ ok: true, color: null }` (sin color elegido).
 *   - `#RRGGBB`            → `{ ok: true, color: "#RRGGBB" }`.
 *   - cualquier otra cosa  → `{ ok: false }`.
 */
export function leerColorHex(
  valor: string | null | undefined
): { ok: true; color: string | null } | { ok: false } {
  const texto = (valor ?? "").trim();
  if (texto === "") return { ok: true, color: null };
  if (!HEX_ESTRICTO.test(texto)) return { ok: false };
  return { ok: true, color: texto.toUpperCase() };
}

/**
 * Color de la base de datos listo para un `style`. Si el valor guardado no
 * pasa la validación (alguien tocó la base a mano) se ignora: mejor el color
 * por defecto que un texto raro en el CSS.
 */
export function colorSeguro(valor: string | null | undefined): string | undefined {
  const leido = leerColorHex(valor);
  return leido.ok && leido.color ? leido.color : undefined;
}

/** Luminancia relativa (WCAG 2.x) de un `#RRGGBB`. */
function luminancia(hex: string): number {
  const canal = (desde: number) => {
    const c = Number.parseInt(hex.slice(desde, desde + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** Relación de contraste WCAG entre dos `#RRGGBB` (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

/** El color por defecto de los precios en la carta pública (`tq-champagne`). */
export const COLOR_PRECIO_POR_DEFECTO = "#0B5ED7";
/** El fondo de las tarjetas de la carta pública. */
export const FONDO_TARJETA_CARTA = "#FFFFFF";
/** Por debajo de esto se avisa (no se bloquea): 3:1 es el mínimo WCAG para texto grande o semibold. */
export const CONTRASTE_MINIMO_AVISO = 3;
