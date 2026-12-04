/**
 * Palabras que no se traducen.
 *
 * El local pone un asterisco delante de una palabra —`Revuelto de *boletus`—
 * y esa palabra queda igual en todos los idiomas. El asterisco es solo una
 * marca para el traductor: no se muestra nunca, tampoco en castellano.
 *
 * Una "palabra" es una tira de letras y números, con apóstrofes o guiones en
 * el medio (`*Can-Roca`, `*d'Or`). Para proteger varias palabras seguidas se
 * marca cada una: `*Arroz *a *banda`.
 *
 * Archivo aparte, sin dependencias, porque lo usan tanto el traductor (en el
 * servidor) como la carta y la página públicas.
 */

// El asterisco tiene que estar al principio de la palabra: en "5*2" no marca
// nada.
const MARCA = /(?<![\p{L}\p{N}])\*([\p{L}\p{N}](?:[\p{L}\p{N}'’-]*[\p{L}\p{N}])?)/gu;

/** El texto como se muestra: sin los asteriscos de las palabras protegidas. */
export function limpiarMarcas(texto: string): string {
  return texto.includes("*") ? texto.replace(MARCA, "$1") : texto;
}

/** Las palabras protegidas de un texto, sin el asterisco y sin repetir. */
export function palabrasProtegidas(texto: string): string[] {
  if (!texto.includes("*")) return [];
  return [...new Set(Array.from(texto.matchAll(MARCA), (m) => m[1]!))];
}

/** ¿Tiene alguna palabra protegida? */
export function tieneMarcas(texto: string): boolean {
  MARCA.lastIndex = 0;
  const hay = MARCA.test(texto);
  MARCA.lastIndex = 0;
  return hay;
}

/**
 * Cambia cada palabra protegida por un marcador numerado (`[1]`, `[2]`…) que
 * el traductor deja pasar sin tocar, y devuelve las palabras para ponerlas de
 * vuelta después.
 */
export function protegerPalabras(texto: string): {
  texto: string;
  palabras: string[];
} {
  const palabras: string[] = [];
  const conMarcadores = texto.replace(MARCA, (_completo, palabra: string) => {
    palabras.push(palabra);
    return `[${palabras.length}]`;
  });
  return { texto: conMarcadores, palabras };
}

/**
 * Vuelve a poner las palabras protegidas en el texto traducido.
 *
 * Devuelve null si el traductor se comió o duplicó algún marcador: en ese
 * caso el que llama traduce por tramos, que es más tosco pero no puede perder
 * la palabra.
 */
export function restaurarPalabras(
  traducido: string,
  palabras: string[]
): string | null {
  const vistos = new Map<number, number>();
  const resultado = traducido.replace(/\[\s*(\d{1,2})\s*\]/g, (completo, n: string) => {
    const indice = Number(n);
    if (indice < 1 || indice > palabras.length) return completo;
    vistos.set(indice, (vistos.get(indice) ?? 0) + 1);
    return palabras[indice - 1];
  });

  for (let i = 1; i <= palabras.length; i++) {
    if (vistos.get(i) !== 1) return null;
  }
  return resultado;
}

/**
 * Parte el texto en tramos: los que se traducen y las palabras protegidas,
 * en orden. Es el plan B cuando los marcadores no sobreviven al traductor.
 */
export function tramos(texto: string): Array<{ protegido: boolean; texto: string }> {
  const salida: Array<{ protegido: boolean; texto: string }> = [];
  let ultimo = 0;

  for (const coincidencia of texto.matchAll(MARCA)) {
    const inicio = coincidencia.index ?? 0;
    if (inicio > ultimo) salida.push({ protegido: false, texto: texto.slice(ultimo, inicio) });
    salida.push({ protegido: true, texto: coincidencia[1] });
    ultimo = inicio + coincidencia[0].length;
  }
  if (ultimo < texto.length) salida.push({ protegido: false, texto: texto.slice(ultimo) });

  return salida;
}
