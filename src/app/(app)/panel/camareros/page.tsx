import { Nfc, Users } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { StatsFilters } from "@/components/stats/stats-filters";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { listLocationOptions } from "@/db/queries/locations";
import { getWaiterPeriodStats } from "@/db/queries/stats";
import { listWaiters } from "@/db/queries/waiters";
import { parsePageParams, type RawPageParams } from "@/lib/pagination";
import { requireRestaurantUser } from "@/lib/session";
import { parseStatsParams, type StatsSearchParams } from "@/lib/stats-params";
import { todayLocalKey } from "@/lib/time";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { NewWaiterDialog, WaiterRowActions } from "./waiter-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Camareros");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

import { getLocale, getTranslations } from "next-intl/server";

/**
 * Empleados: una tarjeta por persona con lo que rindió en el período —
 * interacciones, cuántas fueron a Google y la conversión—, ordenadas de más a
 * menos. Las acciones de siempre (editar, desactivar, borrar) siguen en el
 * menú de cada tarjeta.
 */
export default async function PanelWaitersPage({
  searchParams,
}: {
  searchParams: Promise<RawPageParams & StatsSearchParams>;
}) {
  const [user, t, ts, locale, timeZone] = await Promise.all([
    requireRestaurantUser(),
    getTranslations("Camareros"),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const params = await searchParams;
  const pagina = parsePageParams(params);
  const { period } = parseStatsParams(params);

  const [camareros, locations, porEmpleado] = await Promise.all([
    listWaiters({ accountId: user.accountId }, pagina),
    listLocationOptions(user.accountId),
    getWaiterPeriodStats({ accountId: user.accountId }, period),
  ]);

  const variosLocales = locations.length > 1;

  const filas = camareros.data
    .map((camarero) => ({
      camarero,
      datos: porEmpleado.get(camarero.id) ?? { scans: 0, reviewClicks: 0 },
    }))
    .sort(
      (a, b) =>
        Number(b.camarero.active) - Number(a.camarero.active) ||
        b.datos.scans - a.datos.scans
    );

  const pct = (parte: number, total: number) =>
    total === 0
      ? "—"
      : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format((parte / total) * 100)} %`;

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtitulo")}>
        <NewWaiterDialog locations={locations} />
      </PageHeader>

      {camareros.total === 0 ? (
        <Card>
          <EmptyState icon={<Users className="size-6" />}>{t("sinCamareros")}</EmptyState>
        </Card>
      ) : (
        <>
          <StatsFilters
            locations={locations}
            showLocation={false}
            showGranularity={false}
            maxDate={todayLocalKey()}
          />

          <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {filas.map(({ camarero, datos }, i) => (
              <li
                key={camarero.id}
                className={cn(
                  "flex animate-fade-up flex-col gap-3.5 rounded-[20px] border border-ex-border bg-ex-surface p-[18px] shadow-card",
                  !camarero.active && "opacity-60"
                )}
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-[46px] shrink-0 place-items-center rounded-full bg-ex-ink text-[17px] font-semibold text-ex-cyan">
                    {camarero.name.charAt(0).toLocaleUpperCase(locale)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-ex-text">{camarero.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ex-text-muted">
                      <Badge tone={camarero.active ? "active" : "inactive"}>
                        {camarero.active ? t("activo") : t("inactivo")}
                      </Badge>
                      {variosLocales ? <span className="truncate">{camarero.locationName}</span> : null}
                    </p>
                  </div>
                  <WaiterRowActions waiter={camarero} />
                </div>

                <dl className="grid grid-cols-3 rounded-2xl bg-ex-elevated px-1 py-3 text-center">
                  <div className="flex flex-col-reverse gap-0.5">
                    <dt className="text-[11.5px] text-ex-text-muted">{ts("colInteraccionesLargo")}</dt>
                    <dd className="text-[20px] font-semibold tabular-nums tracking-tight text-ex-text">
                      {formatNumber(datos.scans, locale)}
                    </dd>
                  </div>
                  <div className="flex flex-col-reverse gap-0.5 border-x border-ex-border">
                    <dt className="text-[11.5px] text-ex-text-muted">{ts("kpiGoogleCorto")}</dt>
                    <dd className="text-[20px] font-semibold tabular-nums tracking-tight text-ex-text">
                      {formatNumber(datos.reviewClicks, locale)}
                    </dd>
                  </div>
                  <div className="flex flex-col-reverse gap-0.5">
                    <dt className="text-[11.5px] text-ex-text-muted">{ts("conversion")}</dt>
                    <dd className="text-[20px] font-semibold tabular-nums tracking-tight text-ex-blue">
                      {pct(datos.reviewClicks, datos.scans)}
                    </dd>
                  </div>
                </dl>

                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ex-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Nfc className="size-3.5" aria-hidden />
                    {t("dispositivosAsignados", { n: camarero.braceletCount })}
                  </span>
                  <span className="ml-auto">
                    {t("altaEl", { fecha: formatDate(camarero.createdAt, locale, timeZone) })}
                  </span>
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <Pagination
              paged={camareros}
              basePath="/panel/camareros"
              searchParams={params}
              itemLabel={t("itemLabel")}
            />
          </div>
        </>
      )}
    </>
  );
}
