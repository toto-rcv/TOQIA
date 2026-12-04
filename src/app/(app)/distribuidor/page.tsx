import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { etiquetaDePeriodo } from "@/i18n/periodo";

import { PageHeader } from "@/components/admin/page-header";
import { EvolutionChart } from "@/components/stats/evolution-chart";
import {
  ContenidoMasUtilizado,
  HeroDeResumen,
  IdiomasMasUtilizados,
  PieGris,
  RankingConConversion,
  Resaltado,
  Tarjeta,
  Variacion,
} from "@/components/stats/resumen";
import { StatsFilters } from "@/components/stats/stats-filters";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import {
  listAccountIdsOfDistributor,
  listAccounts,
} from "@/db/queries/accounts";
import { getStockDeDistribuidor } from "@/db/queries/bracelets";
import { listLocations } from "@/db/queries/locations";
import {
  getActionSummary,
  getLanguageBreakdown,
  getLocationBreakdown,
  getSeries,
  getStatsSummary,
  type StatsScope,
} from "@/db/queries/stats";
import { requireDistributor } from "@/lib/session";
import { parseStatsParams, type StatsSearchParams } from "@/lib/stats-params";
import { todayLocalKey } from "@/lib/time";
import { cn, formatNumber } from "@/lib/utils";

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
 * Lo que rinde la red del distribuidor, de un vistazo: una frase con lo
 * importante, sus pulseras, lo que frena a sus empresas y cómo va cada local.
 *
 * Todo sale de `listAccountIdsOfDistributor`, que se alimenta de la sesión y
 * nunca de la URL: esa lista es la única barrera entre un distribuidor y los
 * datos de otro.
 */
export default async function DistribuidorPage({
  searchParams,
}: {
  searchParams: Promise<StatsSearchParams>;
}) {
  const user = await requireDistributor();
  const [crudos, t, ts, locale] = await Promise.all([
    searchParams,
    getTranslations("Distribuidor"),
    getTranslations("Stats"),
    getLocale(),
  ]);
  const params = parseStatsParams(crudos);

  const accountIds = await listAccountIdsOfDistributor(user.id);
  const scope: StatsScope = { accountIds };

  const [cuentas, locales, resumen, serie, porLocal, stock, acciones, idiomas] =
    await Promise.all([
      listAccounts({ distributorId: user.id }),
      listLocations({ accountIds }),
      getStatsSummary(scope, params.period),
      getSeries(scope, params.period, params.granularity),
      getLocationBreakdown(accountIds, params.period),
      getStockDeDistribuidor(user.id),
      getActionSummary(scope, params.period),
      getLanguageBreakdown(scope, params.period),
    ]);

  if (accountIds.length === 0 && stock.total === 0) {
    return (
      <>
        <PageHeader title={ts("resumen")} />
        <Card>
          <EmptyState>
            {t.rich("sinNada", {
              enlace: (chunks) => (
                <Link
                  href="/distribuidor/restaurantes"
                  className="text-ex-blue underline underline-offset-4"
                >
                  {chunks}
                </Link>
              ),
            })}
          </EmptyState>
        </Card>
      </>
    );
  }

  const n = (valor: number) => formatNumber(valor, locale);
  const fmtPct = (valor: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(valor);
  const periodLabel = etiquetaDePeriodo(ts, params.period, locale);
  const b = (trozo: React.ReactNode) => <Resaltado>{trozo}</Resaltado>;

  // Lo que frena a la red: sin enlace de reseñas el local no puede llevar a
  // Google; una suscripción impaga o vencida apaga las pulseras.
  const sinResena = locales.filter((local) => local.active && !local.googleReviewUrl);
  const ahora = Date.now();
  const conProblemaDePago = cuentas.filter(
    (cuenta) =>
      cuenta.active &&
      (cuenta.subscriptionStatus === "past_due" ||
        (cuenta.subscriptionExpiresAt !== null &&
          new Date(cuenta.subscriptionExpiresAt).getTime() < ahora))
  );
  const lista = (nombres: string[]) =>
    nombres.slice(0, 3).join(", ") + (nombres.length > 3 ? "…" : "");

  const pendientes: Array<{ clave: string; titulo: string; sub: string; href: string; aviso: boolean }> = [];
  if (sinResena.length > 0) {
    pendientes.push({
      clave: "resena",
      titulo: t("pendienteSinResena", { n: sinResena.length }),
      sub: t("pendienteSinResenaSub", {
        lista: lista(sinResena.map((local) => `${local.accountName} · ${local.name}`)),
      }),
      href: "/distribuidor/restaurantes",
      aviso: true,
    });
  }
  if (stock.enStock > 0) {
    pendientes.push({
      clave: "stock",
      titulo: t("pendienteSinColocar", { n: stock.enStock }),
      sub: t("pendienteSinColocarSub"),
      href: "/distribuidor/pulseras?estado=stock",
      aviso: false,
    });
  }
  if (conProblemaDePago.length > 0) {
    pendientes.push({
      clave: "pago",
      titulo: t("pendientePago", { n: conProblemaDePago.length }),
      sub: lista(conProblemaDePago.map((cuenta) => cuenta.name)),
      href: "/distribuidor/restaurantes",
      aviso: true,
    });
  }

  const colocadasPct = stock.total ? (stock.colocadas / stock.total) * 100 : 0;
  const totalLocales = locales.length;

  return (
    <>
      <PageHeader title={ts("resumen")} subtitle={periodLabel} />

      <StatsFilters locations={[]} showLocation={false} maxDate={todayLocalKey()} />

      <HeroDeResumen
        titulo={t("tuRed")}
        periodLabel={periodLabel}
        total={resumen.scans}
        cambio={resumen.variation.scans}
        frase={
          <>
            {t.rich("fraseRed", {
              empresas: cuentas.length,
              n: n(resumen.scans),
              locales: n(totalLocales),
              b,
            })}
            {resumen.reviewClicks > 0
              ? ` ${ts.rich("fraseGoogleConversion", {
                  google: n(resumen.reviewClicks),
                  conv: fmtPct(resumen.conversionRate),
                  b,
                })}`
              : null}
            {stock.enStock > 0 ? ` ${t.rich("fraseSinColocar", { n: stock.enStock, b })}` : null}
          </>
        }
        kpis={[
          {
            etiqueta: ts("colInteraccionesLargo"),
            valor: n(resumen.scans),
            pie: <Variacion valor={resumen.variation.scans} />,
          },
          {
            etiqueta: ts("kpiGoogleCorto"),
            valor: n(resumen.reviewClicks),
            pie: <Variacion valor={resumen.variation.reviewClicks} />,
          },
          {
            etiqueta: ts("kpiConversion"),
            valor: `${fmtPct(resumen.conversionRate)} %`,
            pie: <PieGris>{ts("antesPct", { val: fmtPct(resumen.previous.conversionRate) })}</PieGris>,
          },
          {
            etiqueta: t("restaurantes"),
            valor: n(cuentas.length),
            pie: <PieGris>{t("nLocales", { n: totalLocales })}</PieGris>,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta
          titulo={t("tusPulseras")}
          subtitulo={t("entregadasPorToqia", { n: stock.total })}
          accion={
            stock.enStock > 0 ? (
              <Link
                href="/distribuidor/pulseras?estado=stock"
                className="inline-flex min-h-10 shrink-0 items-center rounded-[10px] bg-ex-action px-3.5 text-[13.5px] font-semibold text-ex-on-action transition-opacity hover:opacity-90"
              >
                {t("colocarPulseras")}
              </Link>
            ) : null
          }
        >
          <div
            role="img"
            aria-label={t("barraPulseras", { colocadas: stock.colocadas, sinColocar: stock.enStock })}
            className="flex h-3.5 overflow-hidden rounded-pill bg-ex-border-subtle"
          >
            <span className="h-full origin-left animate-bar-grow-x bg-ex-blue-bright" style={{ width: `${colocadasPct}%` }} />
            <span className="h-full bg-[#F2C46D]" style={{ width: `${stock.total ? 100 - colocadasPct : 0}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: t("colocadas"), valor: stock.colocadas, color: "bg-ex-blue-bright" },
              { label: t("sinColocar"), valor: stock.enStock, color: "bg-[#F2C46D]" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col gap-0.5 rounded-2xl bg-ex-elevated p-3">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ex-text-secondary">
                  <span aria-hidden className={cn("size-[9px] rounded-[3px]", item.color)} />
                  {item.label}
                </span>
                <span className="text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-ex-text">
                  {n(item.valor)}
                </span>
              </div>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo={t("paraRevisar")} subtitulo={t("paraRevisarSub")}>
          {pendientes.length === 0 ? (
            <p className="rounded-2xl bg-[#ECFDF3] dark:bg-[#0F3324] px-4 py-4 text-[13.5px] font-medium text-[#166534] dark:text-[#6EE7A8]">
              {t("todoEnOrden")}
            </p>
          ) : (
            <ul className="-mt-1 flex flex-col gap-2">
              {pendientes.map((item) => (
                <li key={item.clave}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 transition-colors",
                      item.aviso ? "bg-[#FFF8EB] dark:bg-[#2A2113] hover:bg-[#FFF2D9] dark:hover:bg-[#33281A]" : "bg-ex-elevated hover:bg-ex-border-subtle"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-white dark:bg-ex-surface font-bold",
                        item.aviso ? "text-[#8A5A00] dark:text-[#F2C46D]" : "text-ex-blue"
                      )}
                    >
                      !
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-semibold text-ex-text">{item.titulo}</span>
                      <span className="truncate text-[12.5px] text-ex-text-muted">{item.sub}</span>
                    </span>
                    <ChevronRight className="size-[18px] shrink-0 text-ex-text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo={ts("evolucion")} subtitulo={t("evolucionRed")}>
          <EvolutionChart data={serie} />
        </Tarjeta>

        <RankingConConversion
          titulo={t("tusLocales")}
          columna={ts("colLocal")}
          medallas
          vacio={ts("sinEscaneosPeriodo")}
          filas={porLocal.slice(0, 8).map((fila) => ({
            id: fila.locationId,
            titulo: fila.name,
            tipo: "placa" as const,
            interacciones: fila.scans,
            google: fila.reviewClicks,
          }))}
        />

        <ContenidoMasUtilizado
          acciones={acciones}
          interacciones={resumen.scans}
          google={resumen.reviewClicks}
          subtitulo={t("contenidoRed")}
        />

        <IdiomasMasUtilizados idiomas={idiomas} subtitulo={t("idiomasRed")} />
      </div>
    </>
  );
}
