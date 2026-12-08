import { getLocale, getTranslations } from "next-intl/server";

import { simboloDeMoneda } from "@/lib/moneda";
import type { TarjetaDelClub } from "@/components/landing/landing-view";
import { getLocationById } from "@/db/queries/locations";
import { reglaDelSello, titularDelPrograma } from "@/lib/club/programa";
import { programaActivo, recompensaPendiente, tarjetaDelSocio } from "@/lib/club/servicio";
import { socioActual } from "@/lib/club/sesion";

/**
 * La tarjeta del Club para la landing, o null si el local no lo tiene
 * encendido. Si el cliente ya es socio de este local, muestra su progreso.
 * Un fallo del Club nunca tira la landing: la reseña es lo primero.
 * La usan la landing real (/r/[code]) y la vista previa del panel.
 */
export async function tarjetaDelClubParaLanding(
  locationId: number,
  rutaPropia: string
): Promise<TarjetaDelClub | null> {
  try {
    const programa = await programaActivo(locationId);
    if (!programa) return null;

    const [t, locale, local, socio] = await Promise.all([
      getTranslations("Club"),
      getLocale(),
      getLocationById(locationId),
      socioActual(),
    ]);
    const simbolo = simboloDeMoneda(local?.currency);
    const tt = (clave: string, valores?: Record<string, string | number>) => t(clave, valores);

    let hechos: number | null = null;
    let progreso: string | null = null;
    if (socio) {
      const tarjeta = await tarjetaDelSocio(socio.id, locationId);
      if (tarjeta) {
        hechos = tarjeta.stamps;
        const premio = await recompensaPendiente(tarjeta.id);
        progreso = premio
          ? t("landingPremioListo")
          : t("teFaltan", { n: programa.stampsRequired - tarjeta.stamps });
      }
    }

    return {
      href: `${rutaPropia}/club`,
      kicker: t("kicker"),
      titular: titularDelPrograma(programa, tt, locale, simbolo),
      regla: reglaDelSello(programa, tt, locale, simbolo),
      boton: hechos === null ? t("landingUnirme") : t("landingVerTarjeta"),
      requeridos: programa.stampsRequired,
      hechos,
      progreso,
    };
  } catch (error) {
    console.error("[club] no se pudo armar la tarjeta del Club", error);
    return null;
  }
}
