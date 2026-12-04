import { Clock, CreditCard, Nfc } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/admin/page-header";
import { StatsFilters } from "@/components/stats/stats-filters";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { listBracelets } from "@/db/queries/bracelets";
import { listLocationOptions } from "@/db/queries/locations";
import { getBraceletPeriodStats } from "@/db/queries/stats";
import { listWaiterOptions } from "@/db/queries/waiters";
import { parsePageParams, type RawPageParams } from "@/lib/pagination";
import { requireRestaurantUser } from "@/lib/session";
import { parseStatsParams, type StatsSearchParams } from "@/lib/stats-params";
import { todayLocalKey } from "@/lib/time";
import { braceletUrl, cn, formatDateTime, formatNumber } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { WaiterSelect } from "./waiter-select";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Pulseras");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

/**
 * Dispositivos: una tarjeta por pulsera o placa.
 *
 * Cada una dice a quién está asignada (y se cambia ahí mismo), cuántas
 * interacciones tuvo en el período, cuántas terminaron en Google y la
 * conversión — lo mismo que el ranking del Resumen, pero de todas.
 */
export default async function PanelBraceletsPage({
  searchParams,
}: {
  searchParams: Promise<RawPageParams & StatsSearchParams>;
}) {
  const [user, t, ts, locale, timeZone] = await Promise.all([
    requireRestaurantUser(),
    getTranslations("Pulseras"),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const params = await searchParams;

  const pagina = parsePageParams(params);
  const { period } = parseStatsParams(params);

  const [pulseras, locations, porPulsera] = await Promise.all([
    listBracelets({ accountId: user.accountId }, pagina),
    listLocationOptions(user.accountId),
    getBraceletPeriodStats({ accountId: user.accountId }, period),
  ]);

  const waiters = await listWaiterOptions(locations.map((item) => item.id));
  const variosLocales = locations.length > 1;

  const camarerosDe = (locationId: number | null) =>
    locationId === null
      ? []
      : waiters.filter((camarero) => camarero.locationId === locationId);

  const activos = pulseras.data.filter((p) => p.active && p.locationActive !== false);
  const sinEmpleado = activos.filter((p) => p.waiterId === null).length;
  const apagados = pulseras.data.length - activos.length;

  const pct = (parte: number, total: number) =>
    total === 0
      ? "—"
      : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format((parte / total) * 100)} %`;

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtitulo")} />

      {pulseras.total === 0 ? (
        <Card>
          <EmptyState icon={<Nfc className="size-6" />}>{t("sinPulseras")}</EmptyState>
        </Card>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            <Chip color="bg-ex-success">{t("chipActivos", { n: activos.length })}</Chip>
            {sinEmpleado > 0 ? (
              <Chip color="bg-ex-warning">{t("chipSinEmpleado", { n: sinEmpleado })}</Chip>
            ) : null}
            {apagados > 0 ? (
              <Chip color="bg-ex-text-disabled">{t("chipApagados", { n: apagados })}</Chip>
            ) : null}
          </div>

          <StatsFilters
            locations={locations}
            showLocation={false}
            showGranularity={false}
            maxDate={todayLocalKey()}
          />

          <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {pulseras.data.map((pulsera, i) => {
              const url = braceletUrl(pulsera.code);
              const inactiva = !pulsera.active || pulsera.locationActive === false;
              const esPlaca = pulsera.deviceType === "placa";
              const datos = porPulsera.get(pulsera.id) ?? { scans: 0, reviewClicks: 0 };

              return (
                <li
                  key={pulsera.id}
                  className={cn(
                    "flex animate-fade-up flex-col gap-3.5 rounded-[20px] border border-ex-border bg-ex-surface p-[18px] shadow-card",
                    inactiva && "opacity-60"
                  )}
                  style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-[13px]",
                        esPlaca ? "bg-ex-blue-wash text-ex-blue" : "bg-ex-ink text-ex-cyan"
                      )}
                    >
                      {esPlaca ? (
                        <CreditCard className="size-5" aria-hidden />
                      ) : (
                        <Nfc className="size-5" aria-hidden />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2">
                        <span className="font-mono text-[16px] font-semibold text-ex-text">
                          {pulsera.code}
                        </span>
                        <span className="truncate text-[13px] text-ex-text-muted">
                          {[
                            esPlaca ? t("unaPlaca") : t("unaPulsera"),
                            pulsera.label,
                            variosLocales ? pulsera.locationName : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ex-text-secondary">
                        <span
                          aria-hidden
                          className={cn(
                            "size-[7px] rounded-full",
                            inactiva
                              ? "bg-ex-text-disabled"
                              : pulsera.waiterId
                                ? "bg-ex-success"
                                : "bg-ex-warning"
                          )}
                        />
                        {inactiva
                          ? t("estadoApagado")
                          : pulsera.waiterId
                            ? t("estadoActivo")
                            : t("estadoSinEmpleado")}
                      </p>
                    </div>

                    <CopyButton
                      value={url}
                      label={t("copiarUrl")}
                      className="size-11 shrink-0 rounded-xl border border-ex-border"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[12px] font-medium text-ex-text-muted">{t("colCamarero")}</p>
                    <WaiterSelect
                      braceletId={pulsera.id}
                      waiterId={pulsera.waiterId}
                      waiters={camarerosDe(pulsera.locationId)}
                    />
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

                  <p className="flex items-center gap-1.5 text-[12.5px] text-ex-text-muted">
                    <Clock className="size-3.5" aria-hidden />
                    {pulsera.lastScanAt
                      ? t("ultimaInteraccion", {
                          fecha: formatDateTime(pulsera.lastScanAt, locale, timeZone),
                        })
                      : t("sinInteraccionesTodavia")}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-4">
            <Pagination
              paged={pulseras}
              basePath="/panel/pulseras"
              searchParams={params}
              itemLabel={t("itemLabel")}
            />
          </div>
        </>
      )}
    </>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-pill border border-ex-border bg-ex-surface px-3 text-[13px] font-medium text-ex-text">
      <span aria-hidden className={cn("size-2 rounded-full", color)} />
      {children}
    </span>
  );
}
