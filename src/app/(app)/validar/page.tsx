import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { getLocationById } from "@/db/queries/locations";
import { dispositivoActual, empleadoDelTurno } from "@/lib/club/caja";
import { reglaDelSello } from "@/lib/club/programa";
import { programaDelLocal } from "@/lib/club/servicio";
import { Caja } from "./caja-cliente";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ClubCaja");
  return { title: t("titulo"), robots: { index: false, follow: false } };
}

/**
 * El modo validación: la pantalla de la caja. Oscura y a pantalla completa,
 * con botones grandes para usar con una mano. Solo funciona en un
 * dispositivo que el dueño vinculó desde /panel/club → Caja.
 */
export default async function ValidarPage() {
  const [t, locale, dispositivo] = await Promise.all([
    getTranslations("ClubCaja"),
    getLocale(),
    dispositivoActual(),
  ]);

  if (!dispositivo) {
    return (
      <Fondo>
        <div className="mx-auto max-w-[420px] space-y-4 px-6 pt-24 text-center">
          <h1 className="text-[24px] font-semibold">{t("noVinculadoTitulo")}</h1>
          <p className="text-[15px] leading-relaxed text-[#94A8BE]">{t("noVinculadoTexto")}</p>
          <Link
            href="/panel/club?tab=caja"
            className="inline-flex h-12 items-center rounded-2xl bg-[#03CBFD] px-6 text-[15px] font-semibold text-[#020C16]"
          >
            {t("irAlPanel")}
          </Link>
        </div>
      </Fondo>
    );
  }

  const [programa, local, empleado, tc] = await Promise.all([
    programaDelLocal(dispositivo.locationId),
    getLocationById(dispositivo.locationId),
    empleadoDelTurno(dispositivo),
    getTranslations("Club"),
  ]);

  return (
    <Fondo>
      <Caja
        local={dispositivo.localNombre}
        dispositivo={dispositivo.name}
        empleado={empleado}
        activo={programa.enabled}
        regla={reglaDelSello(programa, (c, v) => tc(c, v), locale, local?.currency ?? "€")}
      />
    </Fondo>
  );
}

function Fondo({ children }: { children: React.ReactNode }) {
  return <main className="min-h-dvh bg-[#02080F] font-sans text-[#F0F7FF]">{children}</main>;
}
