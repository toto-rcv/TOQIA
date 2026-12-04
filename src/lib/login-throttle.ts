/**
 * Freno de intentos de ingreso.
 *
 * Después de 7 contraseñas mal, el mismo cliente no puede volver a probar
 * durante un minuto. Sin esto, `/api/auth/sign-in/email` acepta todos los
 * pedidos que le manden: un script prueba miles de contraseñas por minuto
 * contra una cuenta y nadie se entera.
 *
 * **La clave fina es IP + email, no una sola de las dos.** Contar solo por IP
 * con un umbral bajo dejaría afuera a todo un restaurante que sale por el mismo
 * router cuando un empleado se equivoca siete veces. Contar solo por email con
 * un umbral bajo deja que cualquiera bloquee la cuenta ajena a propósito. La
 * combinación frena lo que hay que frenar —alguien insistiendo contra una
 * cuenta desde una máquina— sin ninguno de los dos efectos. Los otros dos
 * contadores (solo email, solo IP) son respaldos con umbrales altos.
 *
 * **El intento se reserva ANTES de verificar la contraseña.** Si se contara
 * recién al ver la respuesta, cien pedidos en paralelo leerían todos "0 fallos"
 * antes de que el primero terminara, y pasarían todos. Por eso cada intento
 * suma un fallo al entrar (de forma síncrona, sin `await` entre mirar y sumar)
 * y se devuelve si al final no fue un fallo de credenciales.
 *
 * El contador vive en memoria del proceso. Eso implica dos cosas que conviene
 * tener presentes: se pierde en cada despliegue (el peor caso es que un
 * atacante recupere sus siete intentos justo cuando sale una versión nueva), y
 * si algún día hay más de una instancia, cada una lleva su propia cuenta. Para
 * el volumen de Toqia alcanza y no agrega una dependencia externa.
 */

/** Cuántas contraseñas mal se toleran antes de frenar (IP + email). */
export const MAX_INTENTOS = 7;

/**
 * Respaldo contando solo por email, sin importar la IP.
 *
 * La clave IP + email depende de que la IP sea la real. Si alguna vez falla esa
 * detección (proxy mal configurado, muchas IPs en manos del atacante), este
 * segundo contador sigue frenando el ataque contra una cuenta. El umbral es
 * alto a propósito: un usuario legítimo no llega a 30 errores en 15 minutos, y
 * a quien quiera bloquear la cuenta ajena le cuesta 30 pedidos por cada minuto
 * de bloqueo. Cuenta igual para emails existentes e inexistentes, así que no
 * revela cuáles existen.
 */
export const MAX_INTENTOS_POR_EMAIL = 30;

/**
 * Respaldo contando solo por IP, sin importar el email.
 *
 * Frena a quien prueba UNA contraseña contra muchas cuentas distintas desde la
 * misma máquina (password spraying), que no llega a tocar ninguno de los otros
 * dos contadores. El umbral es alto para no castigar a un local entero detrás
 * del mismo router.
 */
export const MAX_INTENTOS_POR_IP = 50;

/** Cuánto dura el bloqueo. */
export const BLOQUEO_MS = 60_000;

/**
 * Cuánto se recuerda un fallo suelto.
 *
 * Sin esto, seis errores repartidos a lo largo de un mes bloquearían a alguien
 * que simplemente tiene mala memoria. La ventana hace que el contador se
 * refiera a "intentos seguidos" y no a "intentos de toda la vida".
 */
const VENTANA_MS = 15 * 60_000;

type Registro = {
  fallos: number;
  /** Cuándo fue el último fallo, para vencer la ventana. */
  ultimo: number;
  /** Si está bloqueado, hasta cuándo. */
  bloqueadoHasta: number;
};

/**
 * El orden de inserción del Map es el orden de "último fallo": cada fallo
 * borra y vuelve a insertar la clave, así queda al final. Lo usa la expulsión.
 */
const registros = new Map<string, Registro>();

/** Tope de claves, para que un ataque con emails al azar no coma la memoria. */
const MAX_CLAVES = 10_000;

/**
 * Al llegar al tope se expulsa hasta este tamaño y no hasta MAX_CLAVES - 1: así
 * el barrido completo no corre en cada uno de los pedidos siguientes.
 */
const OBJETIVO_TRAS_EXPULSAR = Math.floor(MAX_CLAVES * 0.9);

export function claveDeIntento(ip: string, email: string): string {
  return `ip-email|${ip}|${email.trim().toLowerCase()}`;
}

/** Clave del contador de respaldo por email. No choca con las otras. */
export function claveDeEmail(email: string): string {
  return `email|${email.trim().toLowerCase()}`;
}

/** Clave del contador de respaldo por IP. No choca con las otras. */
export function claveDeIp(ip: string): string {
  return `ip|${ip}`;
}

export type EstadoDeIntentos = {
  bloqueado: boolean;
  /** Segundos que faltan para poder volver a probar. 0 si no está bloqueado. */
  segundosRestantes: number;
  /** Intentos que quedan antes del bloqueo. */
  intentosRestantes: number;
};

export function estadoDeIntentos(
  clave: string,
  max: number = MAX_INTENTOS
): EstadoDeIntentos {
  const ahora = Date.now();
  const registro = registros.get(clave);

  if (!registro) {
    return { bloqueado: false, segundosRestantes: 0, intentosRestantes: max };
  }

  if (registro.bloqueadoHasta > ahora) {
    return {
      bloqueado: true,
      // Se redondea para arriba: decir "0 segundos" cuando todavía faltan 400
      // milisegundos hace que el siguiente intento vuelva a fallar.
      segundosRestantes: Math.ceil((registro.bloqueadoHasta - ahora) / 1000),
      intentosRestantes: 0,
    };
  }

  // Venció el bloqueo, o pasó tanto tiempo desde el último fallo que ya no
  // cuenta: se arranca de cero.
  if (estaVencido(registro, ahora)) {
    registros.delete(clave);
    return { bloqueado: false, segundosRestantes: 0, intentosRestantes: max };
  }

  return {
    bloqueado: false,
    segundosRestantes: 0,
    intentosRestantes: Math.max(0, max - registro.fallos),
  };
}

/** Suma un fallo y devuelve cómo queda el cliente después de sumarlo. */
export function registrarFallo(
  clave: string,
  max: number = MAX_INTENTOS
): EstadoDeIntentos {
  const ahora = Date.now();
  limpiarVencidos(ahora);

  const previo = registros.get(clave);
  const vigente = previo !== undefined && !estaVencido(previo, ahora);
  const fallos = (vigente ? previo.fallos : 0) + 1;

  const registro: Registro = {
    fallos,
    ultimo: ahora,
    bloqueadoHasta: fallos >= max ? ahora + BLOQUEO_MS : 0,
  };

  // Borrar antes de insertar la manda al final del orden del Map.
  registros.delete(clave);
  registros.set(clave, registro);

  if (registro.bloqueadoHasta > 0) {
    return {
      bloqueado: true,
      segundosRestantes: Math.ceil(BLOQUEO_MS / 1000),
      intentosRestantes: 0,
    };
  }

  return {
    bloqueado: false,
    segundosRestantes: 0,
    intentosRestantes: max - fallos,
  };
}

/**
 * Devuelve un fallo reservado que al final no fue un fallo de credenciales
 * (error del servidor, pedido mal formado, o el ingreso correcto de alguien
 * detrás de la misma IP). Si con eso queda por debajo del umbral, se levanta el
 * bloqueo que había puesto la reserva.
 */
export function deshacerFallo(clave: string, max: number = MAX_INTENTOS): void {
  const registro = registros.get(clave);
  if (!registro) return;

  const fallos = registro.fallos - 1;
  if (fallos <= 0) {
    registros.delete(clave);
    return;
  }

  registro.fallos = fallos;
  if (fallos < max) registro.bloqueadoHasta = 0;
}

/** Un ingreso correcto borra el historial: el que entró no es el que atacaba. */
export function limpiarIntentos(clave: string): void {
  registros.delete(clave);
}

/* ── Reserva de un intento de ingreso ─────────────────────────────────────── */

export type Contador = {
  clave: string;
  max: number;
  /**
   * Si un ingreso correcto borra el contador. El de solo IP no: lo comparten
   * todos los que salen por esa IP, y si se borrara, un atacante con una
   * cuenta propia lo reiniciaría entrando con ella cada 49 intentos. A ese
   * solo se le devuelve el intento reservado.
   */
  seBorraAlEntrar: boolean;
};

/**
 * Los contadores que aplican a un intento.
 *
 * Sin IP confiable (TRUSTED_PROXY_HOPS=0, o el proxy no mandó el header) solo
 * queda el de email: meter a todos bajo una misma IP "desconocida" haría que
 * los 7 fallos de un atacante bloquearan esa cuenta desde cualquier lugar, y
 * los 50 del contador por IP, el login de todo el sistema.
 */
export function contadoresDeIngreso(
  ip: string | null,
  email: string
): Contador[] {
  const contadores: Contador[] = [];

  if (ip !== null) {
    contadores.push(
      { clave: claveDeIntento(ip, email), max: MAX_INTENTOS, seBorraAlEntrar: true },
      { clave: claveDeIp(ip), max: MAX_INTENTOS_POR_IP, seBorraAlEntrar: false }
    );
  }

  contadores.push({
    clave: claveDeEmail(email),
    max: MAX_INTENTOS_POR_EMAIL,
    seBorraAlEntrar: true,
  });

  return contadores;
}

export type Reserva =
  | { permitido: false; segundosRestantes: number }
  | {
      permitido: true;
      /**
       * Si la reserva ya alcanzó un umbral: segundos de bloqueo a informar si
       * este intento termina mal. null si todavía no bloquea.
       */
      segundosSiFalla: number | null;
    };

/**
 * Mira los contadores y, si ninguno bloquea, suma un fallo en todos.
 *
 * Es síncrona a propósito: entre mirar y sumar no hay `await`, así que dos
 * pedidos simultáneos no pueden leer el mismo estado. El pedido que alcanza el
 * umbral igual se deja pasar (es el intento número 7, que está permitido); los
 * que llegan después ya ven el bloqueo.
 */
export function reservarIntento(contadores: Contador[]): Reserva {
  const bloqueo = peorBloqueo(
    contadores.map((c) => estadoDeIntentos(c.clave, c.max))
  );
  if (bloqueo !== null) return { permitido: false, segundosRestantes: bloqueo };

  const despues = peorBloqueo(
    contadores.map((c) => registrarFallo(c.clave, c.max))
  );
  return { permitido: true, segundosSiFalla: despues };
}

/** El intento salió bien: se limpia lo que corresponde y se devuelve el resto. */
export function confirmarIngreso(contadores: Contador[]): void {
  for (const c of contadores) {
    if (c.seBorraAlEntrar) limpiarIntentos(c.clave);
    else deshacerFallo(c.clave, c.max);
  }
}

/** El intento no llegó a ser un fallo de credenciales: se devuelve la reserva. */
export function anularReserva(contadores: Contador[]): void {
  for (const c of contadores) deshacerFallo(c.clave, c.max);
}

/** Segundos de espera del bloqueo más largo, o null si ninguno bloquea. */
function peorBloqueo(estados: EstadoDeIntentos[]): number | null {
  const bloqueados = estados.filter((estado) => estado.bloqueado);
  if (bloqueados.length === 0) return null;
  return Math.max(...bloqueados.map((estado) => estado.segundosRestantes));
}

/* ── Memoria ──────────────────────────────────────────────────────────────── */

/**
 * Un registro que ya no aporta nada: o tuvo un bloqueo que ya terminó, o su
 * último fallo quedó fuera de la ventana. Es el mismo criterio con el que
 * `estadoDeIntentos` decide arrancar de cero.
 */
function estaVencido(registro: Registro, ahora: number): boolean {
  if (registro.bloqueadoHasta !== 0) return registro.bloqueadoHasta <= ahora;
  return ahora - registro.ultimo > VENTANA_MS;
}

/**
 * Saca de la memoria lo que ya no sirve.
 *
 * Corre en cada fallo y no con un `setInterval`: un temporizador quedaría vivo
 * para siempre y mantendría el proceso despierto sin necesidad.
 */
function limpiarVencidos(ahora: number): void {
  // Barrido barato: solo cuando hay algo para barrer.
  if (registros.size < 128) return;

  for (const [clave, registro] of registros) {
    if (estaVencido(registro, ahora)) registros.delete(clave);
  }

  if (registros.size < MAX_CLAVES) return;

  // Sigue lleno: es un ataque con muchos emails o IPs distintos. Se expulsan
  // los contadores más viejos (los primeros del Map), pero NUNCA uno que está
  // bloqueando ahora: vaciarlo le devolvería los intentos al atacante. Si todo
  // lo que queda está bloqueado, el Map crece por encima del tope; ese exceso
  // se limita solo, porque cada bloqueo dura BLOQUEO_MS.
  for (const [clave, registro] of registros) {
    if (registros.size <= OBJETIVO_TRAS_EXPULSAR) break;
    if (registro.bloqueadoHasta > ahora) continue;
    registros.delete(clave);
  }
}

/** Solo para las pruebas: deja el contador como recién arrancado. */
export function reiniciarIntentos(): void {
  registros.clear();
}

/** Solo para las pruebas: cuántas claves hay en memoria. */
export function cantidadDeClaves(): number {
  return registros.size;
}

/** Solo para las pruebas: ¿sigue en memoria esta clave? */
export function existeClave(clave: string): boolean {
  return registros.has(clave);
}
