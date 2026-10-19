import { TriangleAlert } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Pastilla, pct, type TonoDePastilla } from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import { listAccountIdsOfDistributor, listAccounts } from "@/db/queries/accounts";
import { listLocations } from "@/db/queries/locations";
import { getAccountPeriodStats } from "@/db/queries/stats";
import { requireDistributor } from "@/lib/session";
import { buildPeriod } from "@/lib/time";
import { formatDate, formatNumber } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { DeleteAccountDialog, NuevoRestauranteDialog } from "./dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Distribuidor");
  return { title: t("restaurantes") };
}
export const dynamic = "force-dynamic";

/** El tono es visual; el nombre del estado sale de las traducciones. */
const ESTADOS: Record<string, { clave: string; tono: TonoDePastilla }> = {
  trial: { clave: "estadoPrueba", tono: "azul" },
  active: { clave: "estadoActiva", tono: "verde" },
  past_due: { clave: "estadoImpaga", tono: "ambar" },
  cancelled: { clave: "estadoCancelada", tono: "gris" },
};

/**
 * Las empresas del distribuidor, una tarjeta por empresa: estado de la
 * suscripción, cuántos locales y pulseras tiene, cómo rindió en los últimos
 * 30 días y, si hay algo que la frena, un aviso con qué es.
 */
export default async function RestaurantesPage() {
  const user = await requireDistributor();

  // El filtro sale de la sesión, no de la URL.
  const accountIds = await listAccountIdsOfDistributor(user.id);
  const [cuentas, locales, porCuenta, t, tc, ts, locale, timeZone] = await Promise.all([
    listAccounts({ distributorId: user.id }),
    listLocations({ accountIds }),
    getAccountPeriodStats({ accountIds }, buildPeriod("30d")),
    getTranslations("Distribuidor"),
    getTranslations("Cuentas"),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const ahora = Date.now();

  /** Lo primero que frena a la empresa, o null si está todo bien. */
  function avisoDe(cuenta: (typeof cuentas)[number], interacciones: number): string | null {
    if (cuenta.subscriptionStatus === "past_due") return t("avisoImpaga");
    if (cuenta.subscriptionExpiresAt && new Date(cuenta.subscriptionExpiresAt).getTime() < ahora) {
      return t("avisoVencida");
    }
    const sinResena = locales.filter(
      (local) => local.accountId === cuenta.id && local.active && !local.googleReviewUrl
    );
    if (sinResena.length === 1) return t("avisoLocalSinResena", { local: sinResena[0]!.name });
    if (sinResena.length > 1) return t("avisoLocalesSinResena", { n: sinResena.length });
    if (cuenta.braceletCount === 0) return t("avisoSinPulseras");
    if (interacciones === 0 && cuenta.scanCount === 0) return t("avisoSinInteracciones");
    return null;
  }

  return (
    <>
      <PageHeader title={t("restaurantes")} subtitle={t("subtituloRestaurantes")}>
        <NuevoRestauranteDialog />
      </PageHeader>

      {cuentas.length === 0 ? (
        <Card>
          <EmptyState>{t("sinRestaurantes")}</EmptyState>
        </Card>
      ) : (
        <ul className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))]">
          {cuentas.map((cuenta, i) => {
            const estado = ESTADOS[cuenta.subscriptionStatus];
            const datos = porCuenta.get(cuenta.id) ?? { scans: 0, reviewClicks: 0 };
            const aviso = cuenta.active ? avisoDe(cuenta, datos.scans) : null;

            return (
              <li
                key={cuenta.id}
                className={
                  "flex animate-fade-up flex-col gap-3.5 rounded-[20px] border border-ex-border bg-ex-surface p-[18px] shadow-card " +
                  (cuenta.active ? "" : "opacity-60")
                }
                style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-[46px] shrink-0 place-items-center rounded-[13px] bg-ex-ink text-[17px] font-semibold text-ex-cyan"
                  >
                    {cuenta.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-ex-text">{cuenta.name}</p>
                    <p className="mt-0.5 flex min-w-0 items-center gap-2 text-[12.5px] text-ex-text-muted">
                      <span className="truncate">{cuenta.businessType || t("empresaGenerica")}</span>
                      <Pastilla tono={cuenta.active ? (estado?.tono ?? "gris") : "gris"}>
                        {cuenta.active
                          ? estado
                            ? tc(estado.clave)
                            : cuenta.subscriptionStatus
                          : t("deBaja")}
                      </Pastilla>
                    </p>
                  </div>
                  <DeleteAccountDialog cuenta={cuenta} />
                </div>

                <dl className="grid grid-cols-4 rounded-[14px] bg-ex-elevated px-1 py-2.5 text-center">
                  {[
                    { etiqueta: t("locales"), valor: formatNumber(cuenta.locationCount, locale) },
                    { etiqueta: t("pulseras"), valor: formatNumber(cuenta.braceletCount, locale) },
                    { etiqueta: t("interacciones30"), valor: formatNumber(datos.scans, locale) },
                    { etiqueta: ts("colConversion"), valor: pct(datos.reviewClicks, datos.scans, locale), acento: true },
                  ].map((item) => (
                    <div key={item.etiqueta} className="flex min-w-0 flex-col-reverse gap-0.5">
                      <dt className="truncate px-0.5 text-[11px] text-ex-text-muted">{item.etiqueta}</dt>
                      <dd
                        className={
                          "text-[18px] font-semibold tabular-nums " +
                          (item.acento ? "text-ex-blue" : "text-ex-text")
                        }
                      >
                        {item.valor}
                      </dd>
                    </div>
                  ))}
                </dl>

                {aviso ? (
                  <p className="flex gap-2 rounded-xl bg-[#FFF8EB] dark:bg-[#2A2113] px-3 py-2.5 text-[13px] leading-snug text-[#5C3D00] dark:text-[#F2D8A0]">
                    <TriangleAlert className="mt-px size-4 shrink-0 text-[#B7791F] dark:text-[#F0A23B]" aria-hidden />
                    {aviso}
                  </p>
                ) : null}

                <p className="text-[12.5px] text-ex-text-muted">
                  {t("altaEl", { fecha: formatDate(cuenta.createdAt, locale, timeZone) })}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
