import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { proximoCambioDeCumple } from "@/lib/club/regalos";
import { cumpleDelSocio, tarjetasDelSocio } from "@/lib/club/servicio";
import { formatDate } from "@/lib/utils";
import { socioActual } from "@/lib/club/sesion";
import { CuentaDelSocio } from "./cuenta-cliente";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Club");
  return { title: { absolute: t("miCuenta") }, robots: { index: false, follow: false } };
}

async function datosDelCumple(memberId: number, locale: string) {
  const cumple = await cumpleDelSocio(memberId);
  const bloqueado = proximoCambioDeCumple(cumple.cargadoEl, new Date());
  return {
    actual: cumple.fecha,
    cambiaDesde: bloqueado ? formatDate(bloqueado, locale) : null,
  };
}

/** Lo que el socio puede hacer con su cuenta: sus tarjetas, su email, salir o borrarla. */
export default async function CuentaPage({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string }>;
}) {
  const [{ volver }, t, locale, socio] = await Promise.all([
    searchParams,
    getTranslations("Club"),
    getLocale(),
    socioActual(),
  ]);
  // Solo se vuelve a una página propia del Club: nada de redirecciones abiertas.
  const destino = volver && /^\/r\/[A-Za-z0-9_-]+\/club$/.test(volver) ? volver : null;

  return (
    <main className="tq-page" lang={locale}>
      <div className="mx-auto w-full max-w-[460px] space-y-4 px-4 py-6">
        {destino ? (
          <Link href={destino} className="inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-tq-ink-soft">
            <ChevronLeft className="size-4" aria-hidden />
            {t("volverATarjeta")}
          </Link>
        ) : null}
        <h1 className="text-[26px] font-semibold text-tq-ink">{t("miCuenta")}</h1>

        {socio ? (
          <CuentaDelSocio
            email={socio.email}
            nombre={socio.firstName ?? ""}
            cumple={await datosDelCumple(socio.id, locale)}
            volver={destino}
            tarjetas={(await tarjetasDelSocio(socio.id)).map((tarjeta) => ({
              id: tarjeta.cardId,
              local: tarjeta.nombre,
              stamps: tarjeta.stamps,
              requeridos: tarjeta.required,
              activo: tarjeta.enabled,
            }))}
          />
        ) : (
          <section className="tq-card p-5 text-[14.5px] leading-relaxed text-tq-ink-soft">
            {t("sinSesionCuenta")}
          </section>
        )}
      </div>
    </main>
  );
}
