import Link from "next/link";
import { Eye, Store } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { AccountFilter } from "@/components/admin/account-filter";
import { Buscador } from "@/components/admin/buscador";
import {
  Acciones,
  BarraDeFiltros,
  ChipsDeFiltro,
  Estado,
  Fila,
  Identidad,
  ListaDeFilas,
  Metricas,
  Pastilla,
  conParametro,
  pct,
} from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import { listAccountOptions } from "@/db/queries/accounts";
import { listLocations } from "@/db/queries/locations";
import { getLocationPeriodStats } from "@/db/queries/stats";
import { requireAdmin } from "@/lib/session";
import { buildPeriod } from "@/lib/time";
import { formatNumber } from "@/lib/utils";
import { LocationRowActions, NewLocationDialog } from "./location-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Locales");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

/**
 * Locales: una fila por local con su cuenta, si tiene cargado el enlace de
 * reseñas —sin él, la página no lleva a Google— y lo que rindió en los últimos
 * 30 días. Un filtro deja ver de un toque los que no tienen enlace.
 */
export default async function AdminLocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ cuenta?: string; q?: string; resena?: string }>;
}) {
  await requireAdmin();
  const [params, t, ts, locale] = await Promise.all([
    searchParams,
    getTranslations("Locales"),
    getTranslations("Stats"),
    getLocale(),
  ]);

  const cuentaId = params.cuenta ? Number.parseInt(params.cuenta, 10) : NaN;
  const filtro = Number.isFinite(cuentaId) ? cuentaId : undefined;

  const [locales, cuentas, porLocal] = await Promise.all([
    listLocations({ accountId: filtro }),
    listAccountOptions(),
    getLocationPeriodStats(filtro ? { accountId: filtro } : {}, buildPeriod("30d")),
  ]);

  const sinResena = locales.filter((local) => !local.googleReviewUrl);
  const soloSinResena = params.resena === "falta";
  const texto = (params.q ?? "").trim().toLocaleLowerCase(locale);
  const visibles = (soloSinResena ? sinResena : locales).filter(
    (local) =>
      !texto ||
      [local.name, local.slug, local.accountName].some((valor) =>
        valor.toLocaleLowerCase(locale).includes(texto)
      )
  );

  return (
    <>
      <PageHeader
        title={t("titulo")}
        subtitle={t("resumenLista", { total: locales.length, sinResena: sinResena.length })}
      >
        <NewLocationDialog accounts={cuentas} defaultAccountId={filtro} />
      </PageHeader>

      {cuentas.length === 0 ? (
        <Card>
          <EmptyState>
            {t.rich("primeroUnaCuenta", {
              enlace: (chunks) => (
                <Link href="/admin/cuentas" className="text-ex-blue underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </EmptyState>
        </Card>
      ) : (
        <>
          <BarraDeFiltros>
            <Buscador placeholder={t("buscarPlaceholder")} etiqueta={t("buscar")} />
            <AccountFilter accounts={cuentas} />
            <ChipsDeFiltro
              etiqueta={t("colResenas")}
              items={[
                {
                  clave: "todos",
                  label: t("filtroTodos"),
                  n: locales.length,
                  href: conParametro("/admin/locales", params, "resena", null),
                  activo: !soloSinResena,
                },
                ...(sinResena.length > 0 || soloSinResena
                  ? [
                      {
                        clave: "falta",
                        label: t("filtroSinResena"),
                        n: sinResena.length,
                        href: conParametro("/admin/locales", params, "resena", "falta"),
                        activo: soloSinResena,
                        aviso: true,
                      },
                    ]
                  : []),
              ]}
            />
          </BarraDeFiltros>

          {visibles.length === 0 ? (
            <Card>
              <EmptyState>
                {locales.length === 0
                  ? filtro
                    ? t("sinLocalesDeCuenta")
                    : t("sinLocales")
                  : t("sinResultados")}
              </EmptyState>
            </Card>
          ) : (
            <ListaDeFilas
              pie={
                <p className="px-[18px] py-3 text-[13px] text-ex-text-muted">
                  {t("pieLista", { n: visibles.length })}
                </p>
              }
            >
              {visibles.map((local, i) => {
                const datos = porLocal.get(local.id) ?? { scans: 0, reviewClicks: 0 };

                return (
                  <Fila key={local.id} indice={i} apagada={!local.active}>
                    <Identidad
                      tono="claro"
                      avatar={<Store className="size-[19px]" aria-hidden />}
                      titulo={
                        <Link
                          href={`/admin/pulseras?local=${local.id}`}
                          className="transition-colors hover:text-ex-blue"
                        >
                          {local.name}
                        </Link>
                      }
                      subtitulo={local.accountName}
                    />

                    <Estado
                      className="flex-[0_0_190px]"
                      arriba={
                        local.googleReviewUrl ? (
                          <Pastilla tono="verde">✓ {t("resenaCargadaLarga")}</Pastilla>
                        ) : (
                          <Pastilla tono="ambar" title={t("resenaFaltaHint")}>
                            {t("resenaFaltaLarga")}
                          </Pastilla>
                        )
                      }
                      abajo={local.active ? t("activo") : t("inactivo")}
                    />

                    <Metricas
                      items={[
                        { etiqueta: t("colPulseras"), valor: formatNumber(local.braceletCount, locale) },
                        { etiqueta: ts("colInteraccionesLargo"), valor: formatNumber(datos.scans, locale) },
                        { etiqueta: ts("conversion"), valor: pct(datos.reviewClicks, datos.scans, locale), acento: true },
                      ]}
                    />

                    <Acciones>
                      <Link
                        href={`/vista-previa?local=${local.id}`}
                        target="_blank"
                        title={t("verPaginaPublica")}
                        aria-label={t("verPaginaPublica")}
                        className="grid size-10 place-items-center rounded-[10px] border border-ex-border text-ex-text-secondary transition-colors hover:border-ex-blue/40 hover:text-ex-text"
                      >
                        <Eye className="size-4" />
                      </Link>
                      <LocationRowActions location={local} accounts={cuentas} />
                    </Acciones>
                  </Fila>
                );
              })}
            </ListaDeFilas>
          )}
        </>
      )}
    </>
  );
}
