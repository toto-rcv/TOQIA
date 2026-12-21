import type { Metadata } from "next";
import { simboloDeMoneda } from "@/lib/moneda";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { LandingHeader } from "@/components/landing/landing-view";
import { getLocationById } from "@/db/queries/locations";
import { clubDelCodigo } from "@/lib/club/local";
import {
  condicionesDelPremio,
  fraseDelPrograma,
  reglaDelSello,
  textoDelPremio,
  titularDelPrograma,
} from "@/lib/club/programa";
import {
  asegurarRegaloDeCumple,
  cumpleDelSocio,
  movimientosDeTarjeta,
  recompensasPendientes,
  tarjetaDelSocio,
} from "@/lib/club/servicio";
import { proximoCambioDeCumple } from "@/lib/club/regalos";
import { socioActual } from "@/lib/club/sesion";
import { formatDate } from "@/lib/utils";
import { ClubCliente, type EstadoDelCliente } from "./club-cliente";

/**
 * El Club de recompensas del local, tal como lo ve el cliente.
 *
 * Tres estados: sin sesión (pide email y código), con sesión pero sin tarjeta
 * en este local (un toque para unirse) y socio (su tarjeta, su QR y su
 * recompensa). Si el Club del local está apagado, vuelve a la landing.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const club = await clubDelCodigo(code);
  const t = await getTranslations("Club");
  const nombre = club ? club.datos.landing.displayName || club.datos.landing.name : null;
  return {
    title: { absolute: nombre ? `${t("titulo")} · ${nombre}` : t("titulo") },
    robots: { index: false, follow: false },
  };
}

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ e?: string; codigo?: string }>;
}) {
  const [{ code: rawCode }, query] = await Promise.all([params, searchParams]);
  const club = await clubDelCodigo(rawCode);
  if (!club) redirect(`/r/${encodeURIComponent(rawCode)}`);

  const { code, datos, programa } = club;
  const [t, locale, local, socio] = await Promise.all([
    getTranslations("Club"),
    getLocale(),
    getLocationById(datos.locationId),
    socioActual(),
  ]);
  const simbolo = simboloDeMoneda(local?.currency);
  const nombre = datos.landing.displayName?.trim() || datos.landing.name;
  const tt = (clave: string, valores?: Record<string, string | number>) => t(clave, valores);

  let estado: EstadoDelCliente;
  if (!socio) {
    estado = {
      tipo: "anonimo",
      emailInicial: typeof query.e === "string" ? query.e : "",
      codigoInicial: typeof query.codigo === "string" ? query.codigo.replace(/\D/g, "").slice(0, 6) : "",
    };
  } else {
    const tarjeta = await tarjetaDelSocio(socio.id, datos.locationId);
    if (!tarjeta) {
      estado = { tipo: "sinTarjeta", email: socio.email };
    } else {
      await asegurarRegaloDeCumple(tarjeta.id, programa);
      const [recompensas, movimientos, cumple] = await Promise.all([
        recompensasPendientes(tarjeta.id),
        movimientosDeTarjeta(tarjeta.id),
        programa.cumple.enabled ? cumpleDelSocio(socio.id) : Promise.resolve(null),
      ]);
      estado = {
        tipo: "socio",
        email: socio.email,
        tarjeta: { id: tarjeta.id, stamps: tarjeta.stamps },
        recompensas: recompensas.map((recompensa) => ({
          id: recompensa.id,
          tipo: recompensa.kind,
          titulo: textoDelPremio(recompensa.snapshot, tt, locale, simbolo),
          condiciones: condicionesDelPremio(recompensa.snapshot, tt, locale, simbolo),
          caduca: recompensa.expiresAt ? formatDate(recompensa.expiresAt, locale) : null,
        })),
        // Si el local da regalo de cumpleaños y el socio no cargó el suyo, se
        // lo pide (es opcional). No si lo borró hace poco: todavía no podría
        // volver a cargarlo.
        pedirCumple:
          cumple && !cumple.fecha && !proximoCambioDeCumple(cumple.cargadoEl, new Date())
            ? { premio: textoDelPremio(programa.cumple, tt, locale, simbolo) }
            : null,
        movimientos: movimientos.map((m) => ({
          id: m.id,
          tipo: m.kind,
          fecha: formatDate(m.createdAt, locale),
        })),
      };
    }
  }

  return (
    <main className="tq-page" lang={locale}>
      <div className="relative mx-auto w-full max-w-[460px]">
        <LandingHeader landing={datos.landing} nombre={nombre} />
        <div className="relative -mt-8 rounded-t-[28px] bg-tq-cream px-4 pb-9 pt-6">
          <ClubCliente
            code={code}
            local={nombre}
            volver={`/r/${encodeURIComponent(code)}`}
            programa={{
              titular: titularDelPrograma(programa, tt, locale, simbolo),
              regla: reglaDelSello(programa, tt, locale, simbolo),
              frase: fraseDelPrograma(programa, tt, locale, simbolo),
              icono: programa.stampIcon,
              requeridos: programa.stampsRequired,
              condiciones: condicionesDelPremio(
                {
                  type: programa.rewardType,
                  value: programa.rewardValue,
                  label: programa.rewardLabel,
                  minRedeemCents: programa.minRedeemCents,
                  maxDiscountCents: programa.maxDiscountCents,
                  terms: programa.terms,
                  stampsRequired: programa.stampsRequired,
                },
                tt,
                locale,
                simbolo
              ),
              caducidad: programa.rewardExpiryDays
                ? t("caducaEnDias", { n: programa.rewardExpiryDays })
                : null,
              regalos: [
                programa.bienvenida.enabled
                  ? {
                      tipo: "welcome" as const,
                      texto: t("regaloBienvenidaDe", {
                        premio: textoDelPremio(programa.bienvenida, tt, locale, simbolo),
                      }),
                      nota: programa.bienvenida.alUnirse ? t("bienvenidaAlUnirseNota") : t("bienvenidaPrimerSelloNota"),
                    }
                  : null,
                programa.cumple.enabled
                  ? {
                      tipo: "birthday" as const,
                      texto: t("regaloCumpleDe", { premio: textoDelPremio(programa.cumple, tt, locale, simbolo) }),
                      nota: t("cumpleNota"),
                    }
                  : null,
              ].filter((regalo) => regalo !== null),
            }}
            estado={estado}
          />
          <p className="mt-8 text-center text-[11px] tracking-[0.14em] text-tq-muted">
            POWERED BY <span className="font-semibold tracking-[0.18em] text-tq-ink">TOQIA</span>
          </p>
        </div>
      </div>
    </main>
  );
}
