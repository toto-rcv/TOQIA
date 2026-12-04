/**
 * Los 14 alérgenos de declaración obligatoria (Reglamento UE 1169/2011).
 *
 * Es una lista cerrada y fija: cada plato guarda solo los códigos de esta
 * lista, cada uno como máximo una vez. El texto que llega de un formulario
 * nunca se guarda tal cual; se compara contra `ALERGENOS` y lo que no esté se
 * rechaza (`leerAlergenos`) o se descarta al leer (`alergenosGuardados`).
 *
 * Los códigos son estables: son lo que va a la base. El nombre que se ve vive
 * en `messages/*.json` (espacio `Alergenos`), una clave por código.
 *
 * Sin dependencias del servidor: lo usan la acción, el editor y la carta.
 */

export const ALERGENOS = [
  "gluten",
  "crustaceos",
  "huevo",
  "pescado",
  "cacahuetes",
  "soja",
  "lacteos",
  "frutos_secos",
  "apio",
  "mostaza",
  "sesamo",
  "sulfitos",
  "altramuces",
  "moluscos",
] as const;

export type Alergeno = (typeof ALERGENOS)[number];

const CONOCIDOS: ReadonlySet<string> = new Set(ALERGENOS);

export function esAlergeno(valor: unknown): valor is Alergeno {
  return typeof valor === "string" && CONOCIDOS.has(valor);
}

/**
 * Valida lo que mandó un formulario. Rechaza cualquier código desconocido o
 * repetido (devuelve `ok: false`); no "corrige" nada. El resultado sale en el
 * orden de la lista fija, no en el que llegó, para que sea siempre el mismo.
 */
export function leerAlergenos(
  valores: FormDataEntryValue[]
): { ok: true; codigos: Alergeno[] } | { ok: false } {
  const vistos = new Set<string>();
  for (const valor of valores) {
    if (!esAlergeno(valor) || vistos.has(valor)) return { ok: false };
    vistos.add(valor);
  }
  return { ok: true, codigos: ALERGENOS.filter((codigo) => vistos.has(codigo)) };
}

/**
 * Lo que hay en la columna JSON, listo para usar: solo códigos conocidos, sin
 * repetir y en el orden de la lista fija. Cualquier otra cosa (columna nula,
 * un valor que alguien cambió a mano) se ignora.
 */
export function alergenosGuardados(valor: unknown): Alergeno[] {
  if (!Array.isArray(valor)) return [];
  const presentes = new Set(valor.filter(esAlergeno));
  return ALERGENOS.filter((codigo) => presentes.has(codigo));
}
