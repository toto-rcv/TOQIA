import { createHash } from "node:crypto";

import { and, eq, inArray, sql } from "drizzle-orm";

import { contentTranslations, db } from "@/db";
import { IDIOMA_POR_DEFECTO, IDIOMAS, type Idioma } from "@/i18n/locales";
import {
  normalizarBloquesDeHorario,
  renglonesDelBloque,
  type BloqueDeHorario,
} from "@/lib/horarios";

import { limpiarMarcas } from "./marcas";
import { hayTraductor, traducir } from "./proveedor";

export { limpiarMarcas } from "./marcas";

/**
 * Traducción del contenido que carga cada local.
 *
 * El problema que resuelve: la interfaz está traducida en `messages/*.json`,
 * pero "Milanesa napolitana" y "Tabla de quesos de la casa" los escribe el
 * restaurante y no hay archivo de mensajes que los contenga. Un cliente alemán
 * veía la página en alemán y la carta en español.
 *
 * **Cuándo se traduce: al guardar, no al mostrar.**
 *
 * Traducir al mostrar sería una llamada a una API externa en el camino crítico
 * de una página que se abre con el celular en la mano y con la conexión del
 * local.
 * Traducir al guardar mueve ese costo al panel, donde ya se está esperando a
 * que un formulario responda, y la carta pública queda con lo que siempre tuvo:
 * una consulta a la base.
 *
 * **Qué pasa si el traductor no contesta.** Nada grave: se guarda igual y el
 * texto se
 * muestra como lo escribió el local. Es exactamente lo que pasaba antes
 * de que esto existiera. Ninguna falla del traductor puede impedir que alguien
 * guarde un plato.
 */

/* ── Qué se traduce ───────────────────────────────────────────────────────── */

export type Entidad = "menu_category" | "menu_item" | "location";

/**
 * Los campos traducibles de cada entidad.
 *
 * Lo que **no** está acá es tan importante como lo que sí: el nombre del local
 * no se traduce (una marca no se traduce), ni la dirección, ni los teléfonos,
 * ni las URLs. Traducir "Bar La Esquina" al alemán sería un error, no una
 * mejora.
 */
export const CAMPOS_TRADUCIBLES = {
  menu_category: ["name", "description"],
  menu_item: ["name", "description"],
  location: [
    "tagline",
    "welcomeKicker",
    "welcomeTitle",
    "closingMessage",
    "menuButtonLabel",
    "menuButtonSub",
    // Las aclaraciones de los paneles: frases sueltas, como el mensaje de
    // cierre. Los bloques de horarios en sí quedan afuera — viven dentro de
    // una columna JSON y este mecanismo superpone campos de texto sueltos,
    // no estructuras.
    "hoursNote",
    "wifiNote",
  ],
} as const satisfies Record<Entidad, readonly string[]>;

/** Un texto original y su huella. */
type Pendiente = { campo: string; texto: string; huella: string };

/**
 * Identifica la versión de un texto.
 *
 * sha1 y no una comparación contra el valor guardado porque la fila guardada
 * es la *traducción*, no el original: sin la huella no hay forma de saber si
 * el francés que está en la base salió del nombre de plato que hay ahora o del
 * que había antes de la última edición.
 */
function huellaDe(texto: string): string {
  return createHash("sha1").update(texto).digest("hex");
}

/** Deja solo los campos traducibles que tienen texto de verdad. */
function textosDe(entidad: Entidad, campos: Record<string, unknown>): Pendiente[] {
  const permitidos = CAMPOS_TRADUCIBLES[entidad] as readonly string[];
  const salida: Pendiente[] = [];

  for (const campo of permitidos) {
    const valor = campos[campo];
    if (typeof valor !== "string") continue;
    const texto = valor.trim();
    if (!texto) continue;
    salida.push({ campo, texto, huella: huellaDe(texto) });
  }

  // Los horarios viven en una columna JSON: se traducen el título de cada
  // bloque y la parte de texto de cada renglón ("Lunes a jueves"), nunca las
  // horas. Cada pieza es un campo virtual: `h<bloque>t` y `h<bloque>r<renglón>`.
  if (entidad === "location" && "hoursBlocks" in campos) {
    for (const [campo, texto] of piezasDeHorario(campos.hoursBlocks)) {
      salida.push({ campo, texto, huella: huellaDe(texto) });
    }
  }

  return salida;
}

/** Las piezas traducibles de los horarios, como pares [campo, texto]. */
function piezasDeHorario(valor: unknown): Array<[string, string]> {
  const piezas: Array<[string, string]> = [];

  normalizarBloquesDeHorario(valor).forEach((bloque, i) => {
    if (bloque.title.trim()) piezas.push([`h${i}t`, bloque.title.trim()]);

    renglonesDelBloque(bloque.text).forEach((renglon, j) => {
      // Un renglón que es solo horas ("13:00–16:00") no tiene nada que traducir.
      if (/\p{L}/u.test(renglon.izquierda)) {
        piezas.push([`h${i}r${j}`, renglon.izquierda]);
      }
    });
  });

  return piezas;
}

/** ¿Es uno de los campos virtuales de los horarios? */
function esCampoDeHorario(campo: string): boolean {
  return /^h\d+(t|r\d+)$/.test(campo);
}

/* ── Escritura: al guardar en el panel ────────────────────────────────────── */

/**
 * Traduce y guarda los textos de una entidad a los siete idiomas.
 *
 * Se llama después de cada `INSERT`/`UPDATE` del panel. Es idempotente y
 * barata cuando no hay nada nuevo: si el texto no cambió desde la última vez,
 * la huella coincide y la función se va sin llamar a nadie. Guardar el precio
 * de un plato veinte veces no cuesta veinte traducciones: cuesta cero.
 *
 * Nunca lanza. El guardado del panel ya terminó cuando esto corre, y que la
 * traducción falle no puede convertirse en un error para el usuario.
 */
export async function traducirYGuardar(
  entidad: Entidad,
  entityId: number,
  campos: Record<string, unknown>
): Promise<void> {
  try {
    const pendientes = textosDe(entidad, campos);

    const guardadas = await db
      .select({
        field: contentTranslations.field,
        locale: contentTranslations.locale,
        sourceHash: contentTranslations.sourceHash,
      })
      .from(contentTranslations)
      .where(
        and(
          eq(contentTranslations.entity, entidad),
          eq(contentTranslations.entityId, entityId)
        )
      );

    // Los campos que quedaron vacíos —el local borró la descripción o un
    // bloque de horarios— no pueden dejar su traducción vieja dando vueltas:
    // se mostraría un texto que ya no existe en el original.
    const conTexto = new Set(pendientes.map((p) => p.campo));
    const tocaHorarios = entidad === "location" && "hoursBlocks" in campos;
    const candidatos = new Set<string>(
      CAMPOS_TRADUCIBLES[entidad] as readonly string[]
    );
    if (tocaHorarios) {
      for (const fila of guardadas) {
        if (esCampoDeHorario(fila.field)) candidatos.add(fila.field);
      }
    }
    const aBorrar = [...candidatos].filter((campo) => !conTexto.has(campo));
    if (aBorrar.length > 0) {
      await db
        .delete(contentTranslations)
        .where(
          and(
            eq(contentTranslations.entity, entidad),
            eq(contentTranslations.entityId, entityId),
            inArray(contentTranslations.field, aBorrar)
          )
        );
    }

    if (pendientes.length === 0 || !hayTraductor()) return;

    // Qué falta traducir de verdad. Un campo se rehace entero (los siete
    // idiomas) o no se toca: media traducción vieja y media nueva sería peor
    // que ninguna.
    const alDia = new Map<string, Set<string>>();
    for (const fila of guardadas) {
      const clave = `${fila.field}:${fila.sourceHash}`;
      const set = alDia.get(clave) ?? new Set<string>();
      set.add(fila.locale);
      alDia.set(clave, set);
    }

    const faltantes = pendientes.filter((p) => {
      const idiomas = alDia.get(`${p.campo}:${p.huella}`);
      return !idiomas || IDIOMAS.some((idioma) => !idiomas.has(idioma));
    });

    if (faltantes.length === 0) return;

    const filas = await pedirTraducciones(faltantes);
    if (filas.length === 0) return;

    // Primero afuera lo viejo de esos campos: si el original cambió, sus
    // traducciones anteriores no sirven, y las que el traductor no haya devuelto
    // vez tienen que faltar (se muestra el original) en lugar de seguir
    // mostrando el plato anterior traducido.
    await db
      .delete(contentTranslations)
      .where(
        and(
          eq(contentTranslations.entity, entidad),
          eq(contentTranslations.entityId, entityId),
          inArray(
            contentTranslations.field,
            faltantes.map((p) => p.campo)
          )
        )
      );

    await db
      .insert(contentTranslations)
      .values(
        filas.map((fila) => ({
          entity: entidad,
          entityId,
          field: fila.campo,
          locale: fila.idioma,
          value: fila.texto,
          sourceHash: fila.huella,
        }))
      )
      // Dos guardados simultáneos del mismo plato son raros pero posibles; sin
      // esto, el segundo explotaría contra el índice único.
      .onDuplicateKeyUpdate({
        set: {
          value: sql`values(${contentTranslations.value})`,
          sourceHash: sql`values(${contentTranslations.sourceHash})`,
        },
      });
  } catch (error) {
    console.error("[traduccion] no se pudo guardar la traducción", {
      entidad,
      entityId,
      error,
    });
  }
}

type FilaTraducida = {
  campo: string;
  idioma: Idioma;
  texto: string;
  huella: string;
};

/**
 * Pide todos los textos en todos los idiomas.
 *
 * **El castellano no se le pide a nadie.** Los locales escriben su carta en
 * castellano, y para ese idioma se guarda el texto exactamente como lo
 * escribieron: sin traducir "de vuelta" ni corregir nada. Antes el idioma de
 * origen lo adivinaba el traductor, y cuando se equivocaba —un nombre de plato
 * suelto, como "boletus", puede parecerle latín— pedía también el castellano
 * y guardaba "boleto".
 *
 * Se guarda igual la fila en castellano —con el original— para que el
 * recuento de "entidades al día" del mantenimiento siga viendo siete idiomas.
 */
async function pedirTraducciones(
  pendientes: Pendiente[]
): Promise<FilaTraducida[]> {
  const textos = pendientes.map((p) => p.texto);
  const destinos = IDIOMAS.filter((idioma) => idioma !== IDIOMA_POR_DEFECTO);

  // En paralelo: son seis pedidos independientes y el usuario está esperando
  // con el formulario abierto.
  const respuestas = await Promise.all(
    destinos.map(async (idioma) => [idioma, await traducir(textos, idioma)] as const)
  );

  const porIdioma = new Map<Idioma, string[]>();
  for (const [idioma, respuesta] of respuestas) {
    if (respuesta) porIdioma.set(idioma, respuesta.map((t) => t.texto));
  }

  // Ninguna traducción: el proveedor está caído. Se avisa con una lista vacía
  // para que el que llama no borre lo que ya tenía guardado.
  if (porIdioma.size === 0) return [];

  const filas: FilaTraducida[] = [];

  pendientes.forEach((pendiente, i) => {
    for (const idioma of IDIOMAS) {
      const texto =
        idioma === IDIOMA_POR_DEFECTO ? pendiente.texto : porIdioma.get(idioma)?.[i];
      if (!texto) continue;
      filas.push({
        campo: pendiente.campo,
        idioma,
        texto,
        huella: pendiente.huella,
      });
    }
  });

  return filas;
}

/**
 * Borra las traducciones de algo que ya no existe.
 *
 * Hace falta porque la tabla es polimórfica y no tiene foreign key: MySQL no
 * puede limpiarla sola cuando se borra un plato.
 */
export async function olvidarTraducciones(
  entidad: Entidad,
  entityId: number
): Promise<void> {
  try {
    await db
      .delete(contentTranslations)
      .where(
        and(
          eq(contentTranslations.entity, entidad),
          eq(contentTranslations.entityId, entityId)
        )
      );
  } catch (error) {
    console.error("[traduccion] no se pudo borrar la traducción", {
      entidad,
      entityId,
      error,
    });
  }
}

/* ── Lectura: al mostrar la página pública ────────────────────────────────── */

/**
 * Las traducciones de un idioma para un conjunto de entidades.
 *
 * La clave del mapa es `"<id>:<campo>"`. Una sola consulta por entidad para
 * toda la carta: sesenta platos no son sesenta consultas.
 */
export type Traducciones = Map<string, string>;

export async function traduccionesDe(
  entidad: Entidad,
  ids: number[],
  idioma: Idioma
): Promise<Traducciones> {
  const mapa: Traducciones = new Map();
  if (ids.length === 0) return mapa;

  // En castellano se muestra siempre lo que escribió el local, tal cual. Las
  // filas en castellano de la base (de antes de este cambio podía haber
  // alguna "corregida" por el traductor) no se usan para leer.
  if (idioma === IDIOMA_POR_DEFECTO) return mapa;

  try {
    const filas = await db
      .select({
        entityId: contentTranslations.entityId,
        field: contentTranslations.field,
        value: contentTranslations.value,
      })
      .from(contentTranslations)
      .where(
        and(
          eq(contentTranslations.entity, entidad),
          eq(contentTranslations.locale, idioma),
          inArray(contentTranslations.entityId, ids)
        )
      );

    for (const fila of filas) {
      mapa.set(`${fila.entityId}:${fila.field}`, fila.value);
    }
  } catch (error) {
    // Que la tabla no exista todavía (base sin migrar) no puede tumbar la
    // carta de nadie: se muestra en el idioma en que la cargó el local.
    console.error("[traduccion] no se pudieron leer las traducciones", error);
  }

  return mapa;
}

/**
 * Los textos del local (título de bienvenida, mensaje de cierre, etiqueta del
 * botón de menú, horarios) en el idioma pedido, sin los asteriscos que marcan
 * las palabras que no se traducen.
 *
 * Aparte de `conTraduccion` porque el objeto de la landing no lleva el `id` del
 * local adentro: viaja armado desde `queries/landing.ts` con lo justo para
 * pintar la página.
 */
export async function landingTraducida<T extends Record<string, unknown>>(
  locationId: number,
  landing: T,
  idioma: Idioma
): Promise<T> {
  const traducciones = await traduccionesDe("location", [locationId], idioma);
  const copia: Record<string, unknown> = { ...landing };

  for (const campo of CAMPOS_TRADUCIBLES.location as readonly string[]) {
    const original = landing[campo];
    if (typeof original !== "string") continue;
    const traducido = traducciones.get(`${locationId}:${campo}`);
    copia[campo] = limpiarMarcas(traducido ?? original);
  }

  if ("hoursBlocks" in landing) {
    copia.hoursBlocks = horariosTraducidos(
      landing.hoursBlocks,
      (campo) => traducciones.get(`${locationId}:${campo}`)
    );
  }

  return copia as T;
}

/** Rearma los bloques de horarios con las piezas traducidas. */
function horariosTraducidos(
  valor: unknown,
  traduccion: (campo: string) => string | undefined
): BloqueDeHorario[] | null {
  const bloques = normalizarBloquesDeHorario(valor);
  if (bloques.length === 0) return null;

  return bloques.map((bloque, i) => {
    const renglones = renglonesDelBloque(bloque.text).map((renglon, j) => {
      const izquierda = limpiarMarcas(traduccion(`h${i}r${j}`) ?? renglon.izquierda);
      // Las dos columnas se separan con dos espacios, como las escribe el local.
      return renglon.derecha ? `${izquierda}  ${renglon.derecha}` : izquierda;
    });

    return {
      icon: bloque.icon,
      title: limpiarMarcas(traduccion(`h${i}t`) ?? bloque.title),
      text: renglones.join("\n"),
    };
  });
}

/**
 * Reemplaza los campos traducidos de un objeto, dejando el original donde no
 * haya traducción, y quita los asteriscos de las palabras protegidas.
 *
 * El `?? original` no es una precaución teórica: es lo que se ve cuando el
 * local acaba de cargar un plato y el traductor estaba caído.
 */
export function conTraduccion<T extends Record<string, unknown>>(
  entidad: Entidad,
  fila: T & { id: number },
  traducciones: Traducciones
): T {
  let copia: T | null = null;

  for (const campo of CAMPOS_TRADUCIBLES[entidad] as readonly string[]) {
    const original = fila[campo];
    if (typeof original !== "string") continue;

    const final = limpiarMarcas(traducciones.get(`${fila.id}:${campo}`) ?? original);
    if (final === original) continue;

    copia ??= { ...fila };
    (copia as Record<string, unknown>)[campo] = final;
  }

  return copia ?? fila;
}
