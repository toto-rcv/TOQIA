/**
 * Freno en memoria para lo que se puede probar a ciegas: pedir códigos por
 * email desde una misma IP y teclear PIN en una caja. Vive en el proceso, como
 * el freno del login (`lib/login-throttle.ts`): con una sola instancia de la
 * app alcanza, y un reinicio solo regala unos intentos de más.
 */

const marcas = new Map<string, number[]>();

/** true si todavía se permite; si se permite, cuenta este intento. */
export function permitir(clave: string, maximo: number, ventanaMs: number): boolean {
  const ahora = Date.now();
  const recientes = (marcas.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  if (recientes.length >= maximo) {
    marcas.set(clave, recientes);
    return false;
  }
  recientes.push(ahora);
  marcas.set(clave, recientes);

  // Limpieza perezosa para que el mapa no crezca sin fin.
  if (marcas.size > 5000) {
    for (const [k, v] of marcas) {
      if (v.every((t) => ahora - t >= ventanaMs)) marcas.delete(k);
    }
  }
  return true;
}

export function olvidar(clave: string): void {
  marcas.delete(clave);
}
