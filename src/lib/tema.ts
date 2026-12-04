/**
 * Modo oscuro del panel interno.
 *
 * Solo existe en /admin, /panel y /distribuidor (más /empresa, que redirige a
 * uno de ellos). El layout raíz de `(app)` también envuelve el login, la
 * landing y la carta, que usan los mismos tokens `ex-*` y tienen que quedarse
 * claros, así que la clase `dark` de <html> se pone solo en esas rutas.
 *
 * El oscuro es el tema por defecto: quien nunca tocó el botón sol/luna ve el
 * panel en oscuro, sin importar la preferencia de su sistema. La elección, si
 * la hay, se guarda en localStorage y se respeta.
 */

export const CLAVE_TEMA = "toqia-tema";

export type Tema = "claro" | "oscuro";

/** Rutas del panel, las únicas que pueden ir en oscuro. */
export const RUTAS_PANEL = /^\/(admin|panel|distribuidor|empresa)(\/|$)/;

/**
 * Corre en el <head>, antes de que se pinte nada, para que recargar una
 * página del panel en oscuro no muestre primero un destello claro. Va como
 * texto porque se inyecta tal cual en el HTML; cualquier error se ignora para
 * no romper la página por un localStorage bloqueado.
 */
export const SCRIPT_TEMA = `(function(){try{if(!${RUTAS_PANEL}.test(location.pathname))return;var t=localStorage.getItem("${CLAVE_TEMA}");if(t!=="claro")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}})()`;

/** El tema que corresponde hoy: el guardado o, si no hay, el oscuro. */
export function temaPreferido(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA);
    if (guardado === "oscuro" || guardado === "claro") return guardado;
  } catch {
    // localStorage bloqueado (navegación privada estricta): el de por defecto.
  }
  return "oscuro";
}

export function guardarTema(tema: Tema) {
  try {
    localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // Sin localStorage la elección dura hasta recargar; no es grave.
  }
}
