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
  return (
    <span
      className={className + " whitespace-nowrap"}
      style={colores?.precio ? { color: colores.precio } : undefined}
    >
      {texto}
      <span style={colores?.simbolo ? { color: colores.simbolo } : undefined}>
        {" "}
        {currency}
      </span>
    </span>
  );
}

/**
 * El precio llega como string desde MySQL (columna decimal) para no perder
 * centavos en el camino. Se le saca el ".00" cuando es redondo, que es como lo
 * escribe una carta de verdad.
 *
 * El separador decimal lo pone `Intl`, no nosotros: castellano e italiano
 * escriben 12,50 y el inglés 12.50.
 *
 * Solo devuelve el número: `currency` es el símbolo que cargó el local ("€",
 * "$"), no un código ISO, así que no se puede usar `style: "currency"`, y se
 * dibuja aparte, después ("9,90 €" y no "€9,90", como en la mayoría de las
 * cartas europeas), para que pueda llevar su propio color.
 */
export function formatNumber(price: string, idioma: string): string {
  const numero = Number(price);
  if (!Number.isFinite(numero)) return price;

  return new Intl.NumberFormat(idioma, {
    minimumFractionDigits: Number.isInteger(numero) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numero);
}
