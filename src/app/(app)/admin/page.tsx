import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { etiquetaDePeriodo } from "@/i18n/periodo";

import { AvisoAmbar } from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { EvolutionChart } from "@/components/stats/evolution-chart";
import {
  ContenidoMasUtilizado,
  FranjaHoraria,
  HeroDeResumen,
  IdiomasMasUtilizados,
  PieGris,
  RankingConConversion,
  Resaltado,
  Tarjeta,
  Variacion,
  idiomaExtranjeroMasUsado,
} from "@/components/stats/resumen";
import { StatsFilters } from "@/components/stats/stats-filters";
import { listAccounts } from "@/db/queries/accounts";
import { contarEtapas } from "@/db/queries/bracelets";
import {
  getAccountPeriodStats,
  getActionSummary,
  getBraceletRanking,
  getHourlyBreakdown,
  getLanguageBreakdown,
  getSeries,
  getStatsSummary,
  getWaiterRanking,
  type StatsScope,
} from "@/db/queries/stats";
import { requireAdmin } from "@/lib/session";
import { parseStatsParams, type StatsSearchParams } from "@/lib/stats-params";
import { todayLocalKey } from "@/lib/time";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { formatNumber } from "@/lib/utils";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Stats");
  return { title: t("dashboard") };
}
export const dynamic = "force-dynamic";

/**
 * El panel del admin: lo mismo que ve cada negocio en su Resumen, pero de
 * todo el sistema junto — todas las cuentas, todos los locales, todos los
 * idiomas y todo lo que tocan los clientes.
 */
export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<StatsSearchParams>;
}) {
  const [, t, ta, locale, timeZone] = await Promise.all([
    requireAdmin(),
    getTranslations("Stats"),
    getTranslations("Admin"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const params = parseStatsParams(await searchParams);

  // Alcance global: el admin ve el sistema entero.
  const scope: StatsScope = {};

  const [
    summary,
    series,
    acciones,
    idiomas,
    franja,
    braceletRanking,
    waiterRanking,
    cuentas,
    porCuenta,
    etapas,
  ] = await Promise.all([
    getStatsSummary(scope, params.period),
    getSeries(scope, params.period, params.granularity),
    getActionSummary(scope, params.period),
    getLanguageBreakdown(scope, params.period),
    getHourlyBreakdown(scope, params.period, timeZone),
    getBraceletRanking(scope, params.period, 6),
    getWaiterRanking(scope, params.period, 6),
    listAccounts(),
    getAccountPeriodStats(scope, params.period),
    contarEtapas(),
  ]);

  const n = (valor: number) => formatNumber(valor, locale);
  const activas = cuentas.filter((cuenta) => cuenta.active).length;
  const locales = cuentas.reduce((suma, cuenta) => suma + cuenta.locationCount, 0);
  const porVencer = cuentas.filter(
    (cuenta) =>
      cuenta.active &&
      cuenta.subscriptionExpiresAt &&
      new Date(cuenta.subscriptionExpiresAt).getTime() < Date.now()
  );
  const listaCuentasVencidas =
    porVencer
      .slice(0, 4)
      .map((cuenta) => cuenta.name)
      .join(", ") + (porVencer.length > 4 ? "…" : "");

  const rankingCuentas = cuentas
    .map((cuenta) => ({
      cuenta,
      datos: porCuenta.get(cuenta.id) ?? { scans: 0, reviewClicks: 0 },
    }))
    .sort((a, b) => b.datos.scans - a.datos.scans);
  const top = rankingCuentas[0]?.datos.scans ? rankingCuentas[0].cuenta.name : null;
  const idiomaTop = idiomaExtranjeroMasUsado(idiomas, locale);
  const conversion = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    summary.conversionRate
  );

  const periodLabel = etiquetaDePeriodo(t, params.period, locale);
  const b = (trozo: React.ReactNode) => <Resaltado>{trozo}</Resaltado>;

  return (
    <>
      <PageHeader
        title={t("dashboard")}
        subtitle={`${periodLabel} · ${t("todoElSistema")}`}
      />

      <StatsFilters locations={[]} showLocation={false} maxDate={todayLocalKey()} />

      {porVencer.length > 0 ? (
        <AvisoAmbar
          accion={
            <Link
              href="/admin/cuentas?estado=vencidas"
              className="inline-flex min-h-10 items-center rounded-[10px] border border-[#F0D49B] dark:border-[#5C4720] bg-white dark:bg-ex-surface px-3.5 text-[13.5px] font-semibold text-[#5C3D00] dark:text-[#F2D8A0]"
            >
              {t("revisar")}
            </Link>
          }
        >
          {porVencer.length === 1
            ? t("suscripcionVencidaSingular", { n: 1, lista: listaCuentasVencidas })
            : t("suscripcionVencidaPlural", { n: porVencer.length, lista: listaCuentasVencidas })}
        </AvisoAmbar>
      ) : null}

      <HeroDeResumen
        titulo={ta("todoElSistemaTitulo")}
        periodLabel={periodLabel}
        total={summary.scans}
        cambio={summary.variation.scans}
        frase={
          <>
            {t.rich("fraseAdmin", { cuentas: activas, n: n(summary.scans), locales: n(locales), b })}
            {summary.reviewClicks > 0
              ? ` ${t.rich("fraseGoogleConversion", { google: n(summary.reviewClicks), conv: conversion, b })}`
              : null}
            {top ? ` ${t.rich("fraseCuentaTop", { cuenta: top, b })}` : null}
            {idiomaTop ? ` ${t.rich("fraseIdiomaTop", { idioma: idiomaTop, b })}` : null}
          </>
        }
        kpis={[
          {
            etiqueta: t("colInteraccionesLargo"),
            valor: n(summary.scans),
            pie: <Variacion valor={summary.variation.scans} />,
          },
          {
            etiqueta: t("kpiGoogleCorto"),
            valor: n(summary.reviewClicks),
            pie: <Variacion valor={summary.variation.reviewClicks} />,
          },
          {
            etiqueta: t("kpiConversion"),
            valor: `${conversion} %`,
            pie: (
              <PieGris>
                {t("antesPct", {
                  val: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
                    summary.previous.conversionRate
                  ),
                })}
              </PieGris>
            ),
          },
          {
            etiqueta: t("cuentasActivas"),
            valor: n(activas),
            pie: <PieGris>{t("deNEnTotal", { n: cuentas.length })}</PieGris>,
          },
          {
            etiqueta: ta("dispositivosColocados"),
            valor: n(etapas.local),
            pie: <PieGris>{ta("sinColocarN", { n: etapas.stock + etapas.distribuidor })}</PieGris>,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo={t("evolucion")} subtitulo={ta("evolucionSistema")}>
          <EvolutionChart data={series} />
        </Tarjeta>

        <RankingConConversion
          titulo={t("cuentasPorEscaneos")}
          columna={ta("colCuenta")}
          medallas
          vacio={t("todaviaSinCuentas")}
          accion={
            <Link
              href="/admin/cuentas"
              className="flex min-h-10 shrink-0 items-center text-[13.5px] font-semibold text-ex-blue hover:text-ex-blue-deep"
            >
              {t("verTodas")}
            </Link>
          }
          filas={rankingCuentas.slice(0, 6).map(({ cuenta, datos }) => ({
            id: cuenta.id,
            titulo: cuenta.name,
            subtitulo: cuenta.active ? null : t("inactiva"),
            tipo: "placa" as const,
            interacciones: datos.scans,
            google: datos.reviewClicks,
          }))}
        />

        <ContenidoMasUtilizado
          acciones={acciones}
          interacciones={summary.scans}
          google={summary.reviewClicks}
          subtitulo={ta("contenidoSistema")}
        />

        <IdiomasMasUtilizados idiomas={idiomas} subtitulo={ta("idiomasSistema")} />

        <RankingConConversion
          titulo={t("dispositivosMasUsados")}
          columna={t("colDispositivo")}
          vacio={t("sinEscaneosPeriodo")}
          accion={
            <Link
              href="/admin/pulseras"
              className="flex min-h-10 shrink-0 items-center text-[13.5px] font-semibold text-ex-blue hover:text-ex-blue-deep"
            >
              {t("verTodos")}
            </Link>
          }
          filas={braceletRanking.map((fila) => ({
            id: fila.braceletId,
            titulo: fila.code,
            subtitulo: [fila.locationName, fila.waiterName ?? fila.label].filter(Boolean).join(" · "),
            tipo: fila.deviceType === "placa" ? ("placa" as const) : ("pulsera" as const),
            interacciones: fila.scans,
            google: fila.reviewClicks,
          }))}
        />

        <RankingConConversion
          titulo={t("camarerosDelSistema")}
          columna={t("colEmpleado")}
          medallas
          vacio={t("sinCamarerosSistema")}
          accion={
            <Link
              href="/admin/camareros"
              className="flex min-h-10 shrink-0 items-center text-[13.5px] font-semibold text-ex-blue hover:text-ex-blue-deep"
            >
              {t("verTodos")}
            </Link>
          }
          filas={waiterRanking.map((fila) => ({
            id: fila.waiterId,
            titulo: fila.name,
            subtitulo: fila.locationName,
            tipo: "persona" as const,
            interacciones: fila.scans,
            google: fila.reviewClicks,
          }))}
        />

        <FranjaHoraria franja={franja} className="lg:col-span-2" />
      </div>
    </>
  );
}
