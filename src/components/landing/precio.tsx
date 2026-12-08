import { monedaDe, numeroDeMonto, simboloDeMoneda } from "@/lib/moneda";

/**
 * El precio de un plato, tal como lo ve el cliente: números y símbolo de
 * moneda en dos `<span>` para poder pintarlos por separado.
 *
 * Sin estado ni hooks: lo usan la lista de la carta (servidor) y la vista de
 * detalle (cliente). El color llega ya validado como `#RRGGBB` (ver
 * `lib/color.ts`) y se aplica con `style`, nunca armando CSS con texto. Sin
 * color elegido no se pone `style` y vale el de `className` (el azul de
 * siempre en `tq-price`).
 */

export type ColoresDePrecio = {
  /** Color de los números. Sin valor, el de siempre. */
  precio?: string;
  /** Color del símbolo de moneda. Sin valor, sigue al de los números. */
  simbolo?: string;
};

export function Precio({
  texto,
  currency,
  colores,
  className = "tq-price",
}: {
  /** El número ya formateado (`formatNumber`). */
  texto: string;
  currency: string;
  colores?: ColoresDePrecio;
  className?: string;
}) {
  // Pesos: "$10.000", con el signo adelante. El resto: "1000 €". Ver lib/moneda.ts.
  const simbolo = simboloDeMoneda(currency);
  const antes = monedaDe(simbolo) === "ARS";
  const estiloSimbolo = colores?.simbolo ? { color: colores.simbolo } : undefined;
  return (
    <span
      className={className + " whitespace-nowrap"}
      style={colores?.precio ? { color: colores.precio } : undefined}
    >
      {antes ? <span style={estiloSimbolo}>{simbolo}</span> : null}
      {texto}
      {antes ? null : (
        <span style={estiloSimbolo}>
          {" "}
          {simbolo}
        </span>
      )}
    </span>
  );
}

/**
 * El precio llega como string desde MySQL (columna decimal) para no perder
 * centavos en el camino. Se le saca el ".00" cuando es redondo, que es como lo
 * escribe una carta de verdad.
 *
 * Solo devuelve el número; el símbolo lo dibuja `Precio`, aparte, para que
 * pueda llevar su propio color. La forma la decide la moneda del local, igual
 * en todos los idiomas (ver lib/moneda.ts): "10.000" en pesos, "1000" en euros.
 */
export function formatNumber(price: string, _idioma: string, currency?: string | null): string {
  const numero = Number(price);
  if (!Number.isFinite(numero)) return price;
  return numeroDeMonto(numero, currency ?? "€");
}
