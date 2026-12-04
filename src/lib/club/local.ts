import { normalizeCode, resolverPulsera } from "@/lib/resolver-pulsera";
import type { Programa } from "./programa";
import { programaActivo } from "./servicio";

/**
 * Del código de la pulsera al Club de su local.
 *
 * Mismas reglas que la landing: una cuenta dada de baja, un local o una
 * pulsera desactivados no muestran nada. Y además el Club tiene que estar
 * encendido. Las Server Actions del cliente vuelven a pasar por acá: no
 * confían en que la página que las llamó siga siendo válida.
 */
export async function clubDelCodigo(rawCode: string) {
  const code = normalizeCode(rawCode);
  if (!code) return null;

  const resolucion = await resolverPulsera(code, "club");
  if (resolucion.estado !== "ok") return null;
  const datos = resolucion.datos;

  const habilitada = datos.accountActive && datos.subscriptionStatus !== "cancelled";
  if (!habilitada || !datos.locationActive || !datos.braceletActive) return null;

  const programa: Programa | null = await programaActivo(datos.locationId);
  if (!programa) return null;

  return { code, datos, programa };
}
