import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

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
  type TonoDePastilla,
} from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import { listAccounts, listDistributors } from "@/db/queries/accounts";
import { getAccountPeriodStats } from "@/db/queries/stats";
import { requireAdmin } from "@/lib/session";
import { buildPeriod } from "@/lib/time";
import { formatDate, formatNumber } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { AccountRowActions, NewAccountDialog } from "./account-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Cuentas");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

/** El tono es visual; el nombre del estado sale de las traducciones. */
const ESTADOS: Record<string, { clave: string; tono: TonoDePastilla }> = {
  trial: { clave: "estadoPrueba", tono: "azul" },
  active: { clave: "estadoActiva", tono: "verde" },
  past_due: { clave: "estadoImpaga", tono: "ambar" },
  cancelled: { clave: "estadoCancelada", tono: "gris" },
};

/** Los filtros rápidos y qué estado de suscripción deja pasar cada uno. */
const FILTROS = [
  { clave: "todas", label: "filtroTodas" },
  { clave: "activas", label: "filtroActivas", estado: "active" },
  { clave: "prueba", label: "filtroPrueba", estado: "trial" },
  { clave: "impagas", label: "filtroImpagas", estado: "past_due" },
  { clave: "canceladas", label: "filtroCanceladas", estado: "cancelled" },
  { clave: "vencidas", label: "filtroVencidas" },
] as const;

type Busqueda = { elegir?: string; q?: string; estado?: string };

/**
 * Cuentas: una fila por cliente con su suscripción, su distribuidor y lo que
 * rindieron sus páginas en los últimos 30 días.
 */
export default async function AdminAccountsPage({
  searchParams,
}: {
  searchParams: Promise<Busqueda>;
}) {
  await requireAdmin();

  const periodo = buildPeriod("30d");
  const [params, cuentas, distribuidores, porCuenta, t, ts, locale, timeZone] =
    await Promise.all([
      searchParams,
      listAccounts(),
      listDistributors(),
      getAccountPeriodStats({}, periodo),
      getTranslations("Cuentas"),
      getTranslations("Stats"),
      getLocale(),
      getViewerTimeZone(),
    ]);

  const ahora = Date.now();
  const vencida = (cuenta: (typeof cuentas)[number]) =>
    cuenta.active &&
    cuenta.subscriptionExpiresAt !== null &&
    new Date(cuenta.subscriptionExpiresAt).getTime() < ahora;

  const filtro = FILTROS.find((f) => f.clave === params.estado) ?? FILTROS[0];
  const pasa = (cuenta: (typeof cuentas)[number], f: (typeof FILTROS)[number]) =>
    f.clave === "todas"
      ? true
      : f.clave === "vencidas"
        ? vencida(cuenta)
        : "estado" in f && cuenta.subscriptionStatus === f.estado;

  const texto = (params.q ?? "").trim().toLocaleLowerCase(locale);
  const visibles = cuentas
    .filter((cuenta) => pasa(cuenta, filtro))
    .filter(
      (cuenta) =>
        !texto ||
        [cuenta.name, cuenta.slug, cuenta.businessType, cuenta.distributorName]
          .filter(Boolean)
          .some((valor) => String(valor).toLocaleLowerCase(locale).includes(texto))
    );

  const activas = cuentas.filter((cuenta) => cuenta.active).length;
  const vencidas = cuentas.filter(vencida).length;

  return (
    <>
      <PageHeader
        title={t("titulo")}
        subtitle={t("resumenLista", { total: cuentas.length, activas, vencidas })}
      >
        <NewAccountDialog />
      </PageHeader>

      {params.elegir ? (
        <div className="mb-4 rounded-card border border-ex-warning/30 bg-ex-warning/10 px-4 py-3">
          <p className="text-[12.5px] leading-relaxed text-ex-text">
            {t.rich("avisoElegir", {
              icono: () => (
                <ExternalLink className="inline size-3.5 -translate-y-px" aria-hidden />
              ),
            })}
          </p>
        </div>
      ) : null}

      <BarraDeFiltros>
        <Buscador placeholder={t("buscarPlaceholder")} etiqueta={t("buscar")} />
        <ChipsDeFiltro
          etiqueta={t("colSuscripcion")}
          items={FILTROS.filter((f) => f.clave !== "vencidas" || vencidas > 0).map((f) => ({
            clave: f.clave,
            label: t(f.label),
            n: cuentas.filter((cuenta) => pasa(cuenta, f)).length,
            href: conParametro("/admin/cuentas", params, "estado", f.clave === "todas" ? null : f.clave),
            activo: f.clave === filtro.clave,
            aviso: f.clave === "vencidas",
          }))}
        />
      </BarraDeFiltros>

      {visibles.length === 0 ? (
        <Card>
          <EmptyState>{cuentas.length === 0 ? t("sinCuentas") : t("sinResultados")}</EmptyState>
        </Card>
      ) : (
        <ListaDeFilas
          pie={
            <p className="px-[18px] py-3 text-[13px] text-ex-text-muted">
              {t("pieLista", { n: visibles.length })}
            </p>
          }
        >
          {visibles.map((cuenta, i) => {
            const estado = ESTADOS[cuenta.subscriptionStatus];
            const datos = porCuenta.get(cuenta.id) ?? { scans: 0, reviewClicks: 0 };
            const vence = cuenta.subscriptionExpiresAt
              ? formatDate(cuenta.subscriptionExpiresAt, locale, timeZone)
              : null;

            return (
              <Fila key={cuenta.id} indice={i} apagada={!cuenta.active}>
                <Identidad
                  avatar={cuenta.name.charAt(0).toLocaleUpperCase(locale)}
                  titulo={
                    <Link
                      href={`/admin/locales?cuenta=${cuenta.id}`}
                      className="transition-colors hover:text-ex-blue"
                    >
                      {cuenta.name}
                    </Link>
                  }
                  extra={!cuenta.active ? <Pastilla tono="rojo">{t("baja")}</Pastilla> : null}
                  subtitulo={[
                    cuenta.businessType,
                    cuenta.distributorName ?? t("toqiaDirecto"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />

                <Estado
                  arriba={
                    <Pastilla tono={vencida(cuenta) ? "ambar" : (estado?.tono ?? "gris")} punto>
                      {estado ? t(estado.clave) : cuenta.subscriptionStatus}
                    </Pastilla>
                  }
                  abajo={
                    vence
                      ? vencida(cuenta)
                        ? t("vencio", { fecha: vence })
                        : t("vence", { fecha: vence })
                      : cuenta.subscriptionPrice
                        ? `$${cuenta.subscriptionPrice}`
                        : t("sinVencimiento")
                  }
                />

                <Metricas
                  className="flex-[1_1_300px]"
                  items={[
                    { etiqueta: t("colLocales"), valor: formatNumber(cuenta.locationCount, locale) },
                    { etiqueta: t("colPulseras"), valor: formatNumber(cuenta.braceletCount, locale) },
                    { etiqueta: ts("colInteraccionesLargo"), valor: formatNumber(datos.scans, locale) },
                    { etiqueta: ts("conversion"), valor: pct(datos.reviewClicks, datos.scans, locale), acento: true },
                  ]}
                />

                <Acciones>
                  <AccountRowActions account={cuenta} distributors={distribuidores} />
                </Acciones>
              </Fila>
            );
          })}
        </ListaDeFilas>
      )}
    </>
  );
}
