import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import {
  anularReserva,
  confirmarIngreso,
  contadoresDeIngreso,
  reservarIntento,
} from "@/lib/login-throttle";
import { getClientIp } from "@/lib/request-ip";

// Better Auth resuelve acá todas sus rutas: sign-in, sign-out, get-session, etc.
const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

/**
 * El POST pasa por un freno antes de llegar a Better Auth.
 *
 * Solo se frena el ingreso con email y contraseña, que es la única ruta de
 * Better Auth que verifica una contraseña sin sesión previa con esta
 * configuración (no hay plugin de username, el registro está apagado y no hay
 * `sendResetPassword`). Cerrar sesión o pedir la sesión actual no tiene sentido
 * limitarlos, y hacerlo rompería la navegación de quien tiene varias pestañas.
 *
 * El conteo va acá y no adentro de Better Auth porque necesitamos ver el
 * resultado: un pedido rechazado queda como fallo, uno exitoso borra el
 * historial. Desde afuera eso es simplemente mirar el código de estado.
 */
export async function POST(request: Request): Promise<Response> {
  if (!esIngresoConContraseña(request)) {
    return handlers.POST(request);
  }

  // Better Auth acepta este endpoint también como formulario
  // (application/x-www-form-urlencoded). Nuestro formulario manda siempre JSON
  // (signIn.email → better-fetch pone application/json), así que cualquier
  // otro formato se corta acá: si llegara a Better Auth, el email no se
  // podría leer y el pedido pasaría sin contar.
  if (!esJson(request)) return respuestaDeFormatoNoAceptado();

  // El cuerpo se puede leer una sola vez: se clona para espiar el email y se
  // le pasa el original intacto a Better Auth.
  const email = await leerEmail(request.clone());
  if (!email) return respuestaDePedidoInvalido();

  // Tres contadores (IP + email a los 7, solo email a los 30, solo IP a los
  // 50). Sin IP confiable solo cuenta el de email. Cualquiera que bloquee da
  // el mismo 429.
  const contadores = contadoresDeIngreso(getClientIp(request.headers), email);

  // La reserva suma el fallo ANTES de verificar la contraseña, para que una
  // ráfaga de pedidos en paralelo no pase entera leyendo "0 fallos".
  const reserva = reservarIntento(contadores);
  if (!reserva.permitido) return respuestaDeBloqueo(reserva.segundosRestantes);

  let respuesta: Response;
  try {
    respuesta = await handlers.POST(request);
  } catch (error) {
    anularReserva(contadores);
    throw error;
  }

  // 401 es contraseña incorrecta o usuario inexistente; 403, email sin
  // verificar. El fallo ya quedó contado en la reserva.
  if (respuesta.status === 401 || respuesta.status === 403) {
    if (reserva.segundosSiFalla !== null) {
      return respuestaDeBloqueo(reserva.segundosSiFalla);
    }
    return respuesta;
  }

  if (respuesta.ok) {
    confirmarIngreso(contadores);
  } else {
    // Un 500 o un 400 no es una contraseña probada: se devuelve el intento.
    anularReserva(contadores);
  }

  return respuesta;
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ── Auxiliares ───────────────────────────────────────────────────────────── */

/**
 * Se compara de forma tolerante (decodificada, sin barras finales, sin
 * mayúsculas): frenar de más una ruta que Better Auth igual va a responder con
 * 404 no cuesta nada; dejar pasar una variante que sí llegue al login, sí.
 */
function esIngresoConContraseña(request: Request): boolean {
  let ruta = new URL(request.url).pathname;
  try {
    ruta = decodeURIComponent(ruta);
  } catch {
    // Un % mal formado: se compara tal cual.
  }
  return ruta
    .toLowerCase()
    .replace(/\/+$/, "")
    .endsWith("/sign-in/email");
}

/** Solo `application/json` exacto (se permiten parámetros como `charset`). */
function esJson(request: Request): boolean {
  const tipo = request.headers.get("content-type") ?? "";
  return tipo.split(";")[0].trim().toLowerCase() === "application/json";
}

async function leerEmail(request: Request): Promise<string | null> {
  try {
    const cuerpo: unknown = await request.json();
    if (typeof cuerpo !== "object" || cuerpo === null) return null;

    const email = (cuerpo as { email?: unknown }).email;
    return typeof email === "string" && email.trim() !== "" ? email : null;
  } catch {
    return null;
  }
}

function respuestaDeFormatoNoAceptado(): Response {
  return Response.json(
    {
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "El ingreso solo acepta Content-Type: application/json.",
    },
    { status: 415, headers: { Accept: "application/json" } }
  );
}

/**
 * Sin email legible no hay a qué contador cargar el intento, y Better Auth lo
 * rechazaría igual con 400: se responde acá sin llegar a verificar nada.
 */
function respuestaDePedidoInvalido(): Response {
  return Response.json(
    { code: "BAD_REQUEST", message: "Falta el email." },
    { status: 400 }
  );
}

/**
 * 429 con los segundos que faltan.
 *
 * Van en tres lugares a propósito: en `Retry-After` porque es el header
 * estándar, en `message` porque es lo único que el cliente de Better Auth
 * expone siempre, y en `segundosRestantes` para que el formulario pueda
 * dibujar la cuenta regresiva sin tener que leer el texto.
 */
function respuestaDeBloqueo(segundos: number): Response {
  return Response.json(
    {
      code: "DEMASIADOS_INTENTOS",
      message: `Demasiados intentos fallidos. Probá de nuevo en ${segundos} segundos.`,
      segundosRestantes: segundos,
    },
    {
      status: 429,
      headers: { "Retry-After": String(segundos) },
    }
  );
}
