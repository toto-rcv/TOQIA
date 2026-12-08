/**
 * Cómo se escriben los importes en toda la app: la carta pública, el panel,
 * el Club (cliente, caja y panel) y el sitio de TOQIA.
 *
 * Cada local guarda su moneda como el símbolo que eligió (`locations.currency`:
 * "€", "$"…), no como un código ISO. De ese símbolo sale la regla:
 *
 *   Pesos argentinos   $10.000    $1.500    $12.500,50
 *   Euros              1000 €     29,90 €   12500 €
 *
 * - Pesos: el signo adelante y pegado, y siempre con punto de miles.
 * - Euros: el signo detrás, separado por un espacio, y sin separador de miles.
 * - En los dos, los decimales van con coma y solo si el importe no es redondo.
 * - Es igual en los siete idiomas: un precio no cambia de forma porque alguien
 *   lea la carta en inglés.
 * - Un local sin moneda cargada muestra euros: el signo nunca falta.
 *
 * Cualquier otro símbolo (US$, £…) se respeta tal cual, detrás del número.
 */

export type Moneda = "ARS" | "EUR" | "otra";

const PESOS = new Set(["$", "ARS", "$ARS", "ARS$", "AR$", "$AR", "PESOS", "PESO"]);
const EUROS = new Set(["€", "EUR", "EURO", "EUROS"]);

/** El símbolo que se muestra: el del local o, si no cargó ninguno, "€". */
export function simboloDeMoneda(simbolo: string | null | undefined): string {
  const s = (simbolo ?? "").trim();
  if (!s) return "€";
  const m = monedaDe(s);
  if (m === "ARS") return "$";
  if (m === "EUR") return "€";
  return s;
}

export function monedaDe(simbolo: string | null | undefined): Moneda {
  const s = (simbolo ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!s || EUROS.has(s)) return "EUR";
  if (PESOS.has(s)) return "ARS";
  return "otra";
}

/** Solo el número, con la regla de la moneda: "10.000", "1000", "29,90". */
export function numeroDeMonto(valor: number, simbolo: string | null | undefined): string {
  const redondo = Number.isInteger(Math.round(valor * 100) / 100);
  const opciones: Intl.NumberFormatOptions = {
    minimumFractionDigits: redondo ? 0 : 2,
    maximumFractionDigits: 2,
  };
  switch (monedaDe(simbolo)) {
    case "ARS":
      return new Intl.NumberFormat("es-AR", { ...opciones, useGrouping: true }).format(valor);
    case "EUR":
      return new Intl.NumberFormat("es-ES", { ...opciones, useGrouping: false }).format(valor);
    default:
      return new Intl.NumberFormat("es-ES", opciones).format(valor);
  }
}

/** Las piezas por separado, para pintar número y símbolo con colores propios. */
export function partesDeMonto(valor: number, simbolo: string | null | undefined) {
  const s = simboloDeMoneda(simbolo);
  return {
    numero: numeroDeMonto(valor, s),
    simbolo: s,
    /** `true` para pesos: "$10.000". */
    simboloAntes: monedaDe(s) === "ARS",
  };
}

/** El importe completo: "$10.000", "1000 €", "12 US$". */
export function textoDeMonto(valor: number, simbolo: string | null | undefined): string {
  const p = partesDeMonto(valor, simbolo);
  return p.simboloAntes ? `${p.simbolo}${p.numero}` : `${p.numero} ${p.simbolo}`;
}

/**
 * Lo que escribe una persona en un campo de importe → número.
 *
 * Desempata el último separador: lo que va detrás del último punto o coma son
 * céntimos si son uno o dos dígitos, y un grupo de miles si son tres.
 *
 *   "12,50" → 12.5   "18.500" → 18500   "$10.000" → 10000   "1.234,56" → 1234.56
 *
 * Vacío → `null`. Sin ningún dígito → `NaN`.
 */
export function leerMonto(texto: string): number | null {
  const t = texto.trim();
  if (t === "") return null;
  const limpio = t.replace(/[^\d.,]/g, "");
  if (!/\d/.test(limpio)) return Number.NaN;
  const corte = Math.max(limpio.lastIndexOf(","), limpio.lastIndexOf("."));
  const decimales = corte === -1 ? "" : limpio.slice(corte + 1);
  const esDecimal = decimales.length === 1 || decimales.length === 2;
  const enteros = (esDecimal ? limpio.slice(0, corte) : limpio).replace(/[.,]/g, "");
  return Number(esDecimal ? `${enteros || "0"}.${decimales}` : enteros);
}
