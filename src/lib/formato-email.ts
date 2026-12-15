/**
 * El formato de email que TOQIA acepta, en un solo lugar.
 *
 * A propósito más estricto que el RFC: sin espacios de ningún tipo (incluido
 * el espacio duro U+00A0), un solo "@", y sin los caracteres que el RFC usa
 * para comentarios, nombres o listas: ( ) < > , ; : " [ ] \
 *
 * El motivo es que el parser de direcciones de nodemailer interpreta esas
 * formas raras distinto que un validador: "user@evil.com\u00A0@empresa.com" lo
 * entrega a evil.com, y "user(x).name@dominio" a otro buzón del mismo dominio.
 * Una dirección que pasa este control no tiene ninguna parte que nodemailer
 * pueda leer como nombre o comentario, así que se entrega exactamente a lo que
 * se validó.
 */
const PARTE = String.raw`[^\s@()<>,;:"\[\]\\]`;
const FORMATO = new RegExp(`^${PARTE}+@${PARTE}+\\.${PARTE}{2,}$`);

export function esFormatoDeEmailSeguro(valor: string): boolean {
  return valor.length <= 254 && FORMATO.test(valor);
}
