import { env } from "@/lib/env";

/**
 * Extrae la IP del cliente de los headers del reverse proxy.
 *
 * Recibe un `Headers` para poder usarse tanto desde un Route Handler
 * (`request.headers`) como desde un Server Component (`await headers()`).
 *
 * Por qué se lee X-Forwarded-For DESDE LA DERECHA
 * ------------------------------------------------
 * Cada proxy AGREGA al final de X-Forwarded-For la IP de quien le abrió la
 * conexión. Lo que viene a la izquierda lo escribió el cliente y se puede
 * inventar: con "X-Forwarded-For: 1.2.3.4" en cada pedido, un atacante tendría
 * una IP nueva cada vez y el freno del login (que cuenta por IP + email) nunca
 * llegaría a bloquearlo.
 *
 * Lo único confiable son las entradas que agregaron NUESTROS proxies. Con N
 * proxies de confianza delante (TRUSTED_PROXY_HOPS), la IP real del cliente es
 * la N-ésima contando desde el final:
 *
 *   - Coolify (Traefik) o Caddy solo           → 1 (valor por defecto)
 *   - Cloudflare → Traefik/Caddy               → 2
 *   - Sin proxy (la app expuesta directamente) → 0: no se cree en el header
 *     y se devuelve null.
 *
 * En local con `next dev` no hay proxy, pero Next completa X-Forwarded-For con
 * la IP del socket cuando el pedido no lo trae (base-server.js), así que con el
 * valor por defecto se obtiene ::1 / 127.0.0.1, que es lo razonable.
 *
 * X-Real-IP y CF-Connecting-IP ya no se leen: solo son confiables si el proxy
 * los sobrescribe siempre, y eso depende de la configuración del servidor. Si
 * llegan sin que el proxy los toque, los controla el cliente.
 *
 * Devuelve null si no se puede determinar; en ese caso el escaneo se guarda sin
 * ip_hash y el freno del login solo usa el contador por email.
 */
export function getClientIp(headers: Headers): string | null {
  const saltos = env.trustedProxyHops;
  if (saltos === 0) return null;

  const forwardedFor = headers.get("x-forwarded-for");
  if (!forwardedFor) return null;

  const entradas = forwardedFor
    .split(",")
    .map((parte) => parte.trim())
    .filter((parte) => parte !== "");
  if (entradas.length === 0) return null;

  // Si hay menos entradas que saltos configurados, ningún valor lo puso el
  // cliente por encima de nuestros proxies: la más lejana que vemos es la que
  // agregó el primer proxy de confianza.
  const indice = Math.max(0, entradas.length - saltos);
  return normalize(entradas[indice]);
}

/**
 * ::ffff:192.168.0.10 es la misma IP que 192.168.0.10 (IPv4 mapeada en IPv6).
 * Sin normalizar, el mismo cliente generaría dos hashes distintos y la
 * deduplicación de recargas no funcionaría.
 */
function normalize(ip: string | undefined): string | null {
  if (!ip) return null;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  return mapped ? mapped[1] : ip;
}
