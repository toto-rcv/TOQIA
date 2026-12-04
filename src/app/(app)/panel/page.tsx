import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { etiquetaDePeriodo } from "@/i18n/periodo";
import { PageHeader } from "@/components/admin/page-header";
import { EvolutionChart } from "@/components/stats/evolution-chart";
import {
  ContenidoMasUtilizado,
  FranjaHoraria,
  IdiomasMasUtilizados,
  RankingConConversion,
  ResumenDeNegocio,
  Tarjeta,
} from "@/components/stats/resumen";
import { StatsFilters } from "@/components/stats/stats-filters";
import { listLocationOptions } from "@/db/queries/locations";
import {
  getActionSummary,
  getBraceletRanking,
  getHourlyBreakdown,
  getLanguageBreakdown,
  getLocationBreakdown,
  getSeries,
  getStatsSummary,
  getWaiterRanking,
  type StatsScope,
} from "@/db/queries/stats";
import { requireRestaurantUser } from "@/lib/session";
import { parseStatsParams, type StatsSearchParams } from "@/lib/stats-params";
import { todayLocalKey } from "@/lib/time";
import { getViewerTimeZone } from "@/lib/timezone-server";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Stats");
  return { title: t("resumen") };
}
export const dynamic = "force-dynamic";

/**
 * El Resumen del panel del negocio.
 *
 * Pensado para que el dueño entienda en diez segundos qué uso hacen sus
 * clientes de Toqia: arriba una frase con lo importante del período y los
 * cuatro números que la respaldan; abajo, el detalle — evolución, qué tocan
 * después de abrir la página, en qué idioma, a qué hora, y cómo rinde cada
 * empleado y cada dispositivo.
 */
export default async function PanelStatsPage({
  searchParams,
}: {
  searchParams: Promise<StatsSearchParams>;
}) {
  const [user, t, locale, timeZone] = await Promise.all([
    requireRestaurantUser(),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const params = parseStatsParams(await searchParams);

  const locations = await listLocationOptions(user.accountId);

  // El local del filtro tiene que ser de esta cuenta. Si alguien edita el
  // número en la URL, se ignora y se muestran todos los suyos.
  const locationId = locations.some((item) => item.id === params.locationId)
    ? params.locationId
    : undefined;

  // accountId sale SIEMPRE de la sesión, nunca de la query string.
  const scope: StatsScope = { accountId: user.accountId, locationId };

  const [
    summary,
    series,
    acciones,
    idiomas,
    franja,
    braceletRanking,
    waiterRanking,
    breakdown,
  ] = await Promise.all([
    getStatsSummary(scope, params.period),
    getSeries(scope, params.period, params.granularity),
    getActionSummary(scope, params.period),
    getLanguageBreakdown(scope, params.period),
    getHourlyBreakdown(scope, params.period, timeZone),
    getBraceletRanking(scope, params.period, 6),
    getWaiterRanking(scope, params.period, 10),
    locations.length > 1
      ? getLocationBreakdown([user.accountId], params.period)
      : Promise.resolve([]),
  ]);

  const periodLabel = etiquetaDePeriodo(t, params.period, locale);
  const variosLocales = locations.length > 1;

  return (
    <>
      <PageHeader title={t("resumen")} subtitle={`${periodLabel} · ${t("fechasHoraLocal")}`} />

      <StatsFilters locations={locations} maxDate={todayLocalKey()} />

      <ResumenDeNegocio
        summary={summary}
        acciones={acciones}
        idiomas={idiomas}
        franja={franja}
        periodLabel={periodLabel}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo={t("evolucion")} subtitulo={t("subtituloEvolucion")}>
          <EvolutionChart data={series} />
        </Tarjeta>

        <ContenidoMasUtilizado
          acciones={acciones}
          interacciones={summary.scans}
          google={summary.reviewClicks}
        />

        <IdiomasMasUtilizados idiomas={idiomas} />

        <FranjaHoraria franja={franja} />

        <RankingConConversion
          titulo={t("rankingCamareros")}
          columna={t("colEmpleado")}
          medallas
          vacio={t("sinCamareros")}
          filas={waiterRanking.map((fila) => ({
            id: fila.waiterId,
            titulo: fila.name,
            subtitulo: variosLocales ? fila.locationName : null,
            tipo: "persona" as const,
            interacciones: fila.scans,
            google: fila.reviewClicks,
          }))}
        />

        <RankingConConversion
          titulo={t("dispositivosMasUsados")}
          columna={t("colDispositivo")}
          vacio={t("sinEscaneosPeriodo")}
          accion={
            <Link
              href="/panel/pulseras"
              className="flex min-h-10 shrink-0 items-center text-[13.5px] font-semibold text-ex-blue hover:text-ex-blue-deep"
            >
              {t("verTodos")}
            </Link>
          }
          filas={braceletRanking.map((fila) => ({
            id: fila.braceletId,
            titulo: fila.code,
            subtitulo: fila.label ?? fila.waiterName,
            tipo: fila.deviceType === "placa" ? ("placa" as const) : ("pulsera" as const),
            interacciones: fila.scans,
            google: fila.reviewClicks,
          }))}
        />

        {breakdown.length > 1 ? (
          <RankingConConversion
            titulo={t("comparacionLocales")}
            className="lg:col-span-2"
            columna={t("colLocal")}
            vacio={t("sinEscaneosPeriodo")}
            filas={breakdown.map((fila) => ({
              id: fila.locationId,
              titulo: fila.name,
              tipo: "placa" as const,
              interacciones: fila.scans,
              google: fila.reviewClicks,
            }))}
          />
        ) : null}
      </div>
    </>
  );
}
