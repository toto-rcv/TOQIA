import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { AccountFilter } from "@/components/admin/account-filter";
import { Buscador } from "@/components/admin/buscador";
import {
  Acciones,
  BarraDeFiltros,
  Estado,
  Fila,
  Identidad,
  ListaDeFilas,
  Metricas,
  Pastilla,
  conParametro,
} from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { listAccountOptions, listDistributors } from "@/db/queries/accounts";
import {
  contarEtapas,
  etapasDePulsera,
  listBracelets,
  type EtapaDePulsera,
} from "@/db/queries/bracelets";
import { getBraceletPeriodStats } from "@/db/queries/stats";
import { buildPeriod } from "@/lib/time";
import { cn } from "@/lib/utils";
import { listLocations } from "@/db/queries/locations";
import { listWaiterOptions } from "@/db/queries/waiters";
import { parsePageParams } from "@/lib/pagination";
import { requireAdmin } from "@/lib/session";
import { braceletUrl, formatDateTime, formatNumber } from "@/lib/utils";
import { CreditCard, Nfc } from "lucide-react";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { BraceletRowActions, BulkCreateDialog, NewBraceletDialog } from "./bracelet-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Pulseras");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

type Busqueda = {
  cuenta?: string;
  local?: string;
  etapa?: string;
  q?: string;
  page?: string;
  limit?: string;
};

/**
 * Dispositivos: arriba el recorrido del stock (Toqia → distribuidores →
 * locales) como filtros con su conteo, y abajo una fila por pulsera o placa
 * con dónde está, a quién está asignada y lo que rindió en los últimos 30 días.
 */
export default async function AdminBraceletsPage({
  searchParams,
}: {
  searchParams: Promise<Busqueda>;
}) {
  await requireAdmin();
  const [params, t, ts, locale, timeZone] = await Promise.all([
    searchParams,
    getTranslations("Pulseras"),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const { cuenta, local } = params;
  const pagina = parsePageParams(params);

  const cuentaId = cuenta ? Number.parseInt(cuenta, 10) : NaN;
  const localId = local ? Number.parseInt(local, 10) : NaN;

  const filtroCuenta = Number.isFinite(cuentaId) ? cuentaId : undefined;
  const filtroLocal = Number.isFinite(localId) ? localId : undefined;
  const etapa = (etapasDePulsera as readonly string[]).includes(params.etapa ?? "")
    ? (params.etapa as EtapaDePulsera)
    : undefined;
  const q = params.q?.trim() || undefined;

  const [pulseras, locales, cuentas, distribuidores, etapas, porPulsera] = await Promise.all([
    listBracelets({ accountId: filtroCuenta, locationId: filtroLocal, etapa, q }, pagina),
    listLocations({ accountId: filtroCuenta }),
    listAccountOptions(),
    listDistributors(),
    contarEtapas(),
    getBraceletPeriodStats({}, buildPeriod("30d")),
  ]);

  const opcionesLocales = locales.map((item) => ({
    id: item.id,
    name: item.name,
    accountName: item.accountName,
  }));

  const camareros = await listWaiterOptions(locales.map((item) => item.id));

  const tarjetas: Array<{ clave: string; valor: EtapaDePulsera | null; n: number; label: string; sub: string }> = [
    { clave: "todas", valor: null, n: etapas.total, label: t("etapaTodas"), sub: t("etapaTodasSub") },
    { clave: "stock", valor: "stock", n: etapas.stock, label: t("stockDeToqia"), sub: t("etapaStockSub") },
    { clave: "distribuidor", valor: "distribuidor", n: etapas.distribuidor, label: t("etapaDistribuidor"), sub: t("etapaDistribuidorSub") },
    { clave: "local", valor: "local", n: etapas.local, label: t("enUnLocal"), sub: t("etapaLocalSub") },
  ];

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtituloAdmin")}>
        <BulkCreateDialog
          locations={opcionesLocales}
          distributors={distribuidores}
          defaultLocationId={filtroLocal}
        />
        <NewBraceletDialog
          locations={opcionesLocales}
          distributors={distribuidores}
          defaultLocationId={filtroLocal}
        />
      </PageHeader>

      <nav aria-label={t("etapaTodas")} className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tarjetas.map((tarjeta) => {
          const activa = (etapa ?? null) === tarjeta.valor;
          return (
            <Link
              key={tarjeta.clave}
              href={conParametro("/admin/pulseras", params, "etapa", tarjeta.valor)}
              aria-current={activa ? "true" : undefined}
              className={cn(
                "flex flex-col gap-1.5 rounded-[18px] border p-4 shadow-subtle transition-colors",
                activa
                  ? "border-ex-action bg-ex-action text-ex-on-action"
                  : "border-ex-border bg-ex-surface text-ex-text hover:border-ex-blue/40"
              )}
            >
              <span className="text-[13px] font-medium opacity-85">{tarjeta.label}</span>
              <span className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                {formatNumber(tarjeta.n, locale)}
              </span>
              <span className="text-[12.5px] opacity-75">{tarjeta.sub}</span>
            </Link>
          );
        })}
      </nav>

      <BarraDeFiltros>
        <Buscador placeholder={t("buscarPlaceholder")} etiqueta={t("buscar")} />
        <AccountFilter accounts={cuentas} />
      </BarraDeFiltros>

      {locales.length === 0 && etapas.total === 0 ? (
        <Card>
          <EmptyState>
            {t.rich("primeroUnLocal", {
              enlace: (chunks) => (
                <Link href="/admin/locales" className="text-ex-blue underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </EmptyState>
        </Card>
      ) : pulseras.total === 0 ? (
        <Card>
          <EmptyState>{t("sinPulserasFiltro")}</EmptyState>
        </Card>
      ) : (
        <ListaDeFilas
          pie={
            <Pagination
              paged={pulseras}
              basePath="/admin/pulseras"
              searchParams={params}
              itemLabel={t("itemLabel")}
            />
          }
        >
          {pulseras.data.map((pulsera, i) => {
            const url = braceletUrl(pulsera.code);
            const esPlaca = pulsera.deviceType === "placa";
            const datos = porPulsera.get(pulsera.id) ?? { scans: 0, reviewClicks: 0 };
            // `locationActive` y `accountActive` vienen en null cuando la
            // pulsera está en stock: ahí no hay local ni cuenta que puedan
            // estar dados de baja, así que no cuentan como inactiva.
            const inactiva =
              !pulsera.active ||
              pulsera.locationActive === false ||
              pulsera.accountActive === false;

            const etapaDeFila = pulsera.locationId
              ? { tono: "verde" as const, texto: t("enUnLocal") }
              : pulsera.distributorId
                ? { tono: "azul" as const, texto: t("etapaDistribuidor") }
                : { tono: "gris" as const, texto: t("stockDeToqia") };

            const donde = pulsera.locationName
              ? [pulsera.accountName, pulsera.locationName, pulsera.waiterName ?? pulsera.label]
                  .filter(Boolean)
                  .join(" · ")
              : (pulsera.distributorName ?? t("sinEntregar"));

            return (
              <Fila key={pulsera.id} indice={i} apagada={inactiva}>
                <Identidad
                  className="flex-[0_0_190px]"
                  tono={esPlaca ? "claro" : "oscuro"}
                  avatar={
                    esPlaca ? (
                      <CreditCard className="size-[18px]" aria-hidden />
                    ) : (
                      <Nfc className="size-[18px]" aria-hidden />
                    )
                  }
                  titulo={<span className="font-mono">{pulsera.code}</span>}
                  subtitulo={esPlaca ? t("tipoPlaca") : t("tipoPulsera")}
                />

                <Estado
                  className="min-w-0 flex-[1_1_230px]"
                  arriba={
                    <span className="flex flex-wrap gap-1.5">
                      <Pastilla tono={etapaDeFila.tono}>{etapaDeFila.texto}</Pastilla>
                      {!pulsera.active ? <Pastilla tono="gris">{t("off")}</Pastilla> : null}
                      {pulsera.active && pulsera.locationActive === false ? (
                        <Pastilla tono="ambar">{t("localOff")}</Pastilla>
                      ) : null}
                      {pulsera.active && pulsera.accountActive === false ? (
                        <Pastilla tono="rojo">{t("cuentaBaja")}</Pastilla>
                      ) : null}
                      {pulsera.overrideUrl ? (
                        <Pastilla tono="cian" title={pulsera.overrideUrl}>
                          {t("directo")}
                        </Pastilla>
                      ) : null}
                    </span>
                  }
                  abajo={donde}
                />

                <Metricas
                  items={[
                    { etiqueta: ts("colInteraccionesLargo"), valor: formatNumber(datos.scans, locale) },
                    { etiqueta: ts("colGoogle"), valor: formatNumber(datos.reviewClicks, locale) },
                    {
                      etiqueta: t("colUltimo"),
                      valor: (
                        <span className="text-[12.5px]">
                          {formatDateTime(pulsera.lastScanAt, locale, timeZone)}
                        </span>
                      ),
                    },
                  ]}
                />

                <Acciones>
                  <CopyButton
                    value={url}
                    label={t("copiarUrl")}
                    className="size-10 rounded-[10px] border border-ex-border"
                  />
                  <BraceletRowActions
                    bracelet={pulsera}
                    locations={opcionesLocales}
                    distributors={distribuidores}
                    waiters={camareros}
                  />
                </Acciones>
              </Fila>
            );
          })}
        </ListaDeFilas>
      )}
    </>
  );
}
