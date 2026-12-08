import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import { metadatosDeEmpresa } from "@/components/sitio-nuevo/metadatos";
import { getLocationById } from "@/db/queries/locations";
import { dispositivoActual, empleadoDelTurno } from "@/lib/club/caja";
import { reglaDelSello } from "@/lib/club/programa";
import { programaDelLocal } from "@/lib/club/servicio";
import { Caja } from "./caja-cliente";
import { VincularCaja } from "./vincular-cliente";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ClubCaja");
  return {
    ...(await metadatosDeEmpresa(await getLocale(), "/validar")),
    title: t("titulo"),
    robots: { index: false, follow: false },
  };
}

/**
 * El modo validación: la pantalla de la caja. Oscura y a pantalla completa,
 * con botones grandes para usar con una mano. Solo funciona en un
 * dispositivo vinculado a un local: si no lo está, pide el código de
 * vinculación que el dueño genera en /panel/club → Caja (sin iniciar sesión).
 */
export default async function ValidarPage({
  searchParams,
}: {
  searchParams: Promise<{ vincular?: string }>;
}) {
  const [t, locale, dispositivo, { vincular }] = await Promise.all([
    getTranslations("ClubCaja"),
    getLocale(),
    dispositivoActual(),
    searchParams,
  ]);

  if (!dispositivo) {
    const codigo = typeof vincular === "string" ? vincular.slice(0, 20) : null;
    return (
      <Fondo>
        <div className="mx-auto max-w-[420px] space-y-5 px-6 pt-20 text-center">
          <h1 className="text-[24px] font-semibold">{t("noVinculadoTitulo")}</h1>
          <p className="text-[15px] leading-relaxed text-[#94A8BE]">{t("noVinculadoTexto")}</p>
          <VincularCaja codigoInicial={codigo} />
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
