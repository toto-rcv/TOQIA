import { getLocale, getTranslations } from "next-intl/server";

import { AccountFilter } from "@/components/admin/account-filter";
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
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { getWaiterPeriodStats } from "@/db/queries/stats";
import { buildPeriod } from "@/lib/time";
import { listAccountOptions } from "@/db/queries/accounts";
import { listWaiters } from "@/db/queries/waiters";
import { parsePageParams } from "@/lib/pagination";
import { requireAdmin } from "@/lib/session";
import { formatDate, formatNumber } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { DeleteWaiterDialog } from "./waiter-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Camareros");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

/**
 * Vista global de camareros.
 *
 * Es de solo lectura a propósito: los camareros los administra cada
 * restaurante desde su panel, que es quien sabe quién entra y quién se va.
 * Acá sirve para diagnosticar ("este local dice que el ranking está vacío") sin
 * tener que entrar con las credenciales del cliente.
 */
/**
 * Empleados de todas las empresas, con lo que rindió cada uno en los últimos
 * 30 días. Los administra cada empresa desde su panel; acá el admin solo los
 * ve y, si hace falta, los borra.
 */
export default async function AdminWaitersPage({
  searchParams,
}: {
  searchParams: Promise<{ cuenta?: string; estado?: string; page?: string; limit?: string }>;
}) {
  await requireAdmin();
  const [params, t, ts, locale, timeZone] = await Promise.all([
    searchParams,
    getTranslations("Camareros"),
    getTranslations("Stats"),
    getLocale(),
    getViewerTimeZone(),
  ]);
  const { cuenta } = params;
  const pagina = parsePageParams(params);

  const cuentaId = cuenta ? Number.parseInt(cuenta, 10) : NaN;
  const filtro = Number.isFinite(cuentaId) ? cuentaId : undefined;
  const estado =
    params.estado === "activos" ? true : params.estado === "inactivos" ? false : undefined;

  const [camareros, cuentas, porEmpleado] = await Promise.all([
    listWaiters({ accountId: filtro, active: estado }, pagina),
    listAccountOptions(),
    getWaiterPeriodStats(filtro ? { accountId: filtro } : {}, buildPeriod("30d")),
  ]);

  const chips = [
    { clave: "todos", valor: null, label: t("filtroTodos") },
    { clave: "activos", valor: "activos", label: t("filtroActivos") },
    { clave: "inactivos", valor: "inactivos", label: t("filtroInactivos") },
  ];
  const estadoActual =
    estado === true ? "activos" : estado === false ? "inactivos" : null;

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtituloAdminMetricas")} />

      <BarraDeFiltros>
        <AccountFilter accounts={cuentas} />
        <ChipsDeFiltro
          etiqueta={t("colEstado")}
          items={chips.map((chip) => ({
            clave: chip.clave,
            label: chip.label,
            href: conParametro("/admin/camareros", params, "estado", chip.valor),
            activo: estadoActual === chip.valor,
          }))}
        />
      </BarraDeFiltros>

      {camareros.total === 0 ? (
        <Card>
          <EmptyState>{t("sinCamarerosAdmin")}</EmptyState>
        </Card>
      ) : (
        <ListaDeFilas
          pie={
            <Pagination
              paged={camareros}
              basePath="/admin/camareros"
              searchParams={params}
              itemLabel={t("itemLabel")}
            />
          }
        >
          {camareros.data.map((camarero, i) => {
            const datos = porEmpleado.get(camarero.id) ?? { scans: 0, reviewClicks: 0 };

            return (
              <Fila key={camarero.id} indice={i} apagada={!camarero.active}>
                <Identidad
                  forma="redonda"
                  avatar={camarero.name.charAt(0).toLocaleUpperCase(locale)}
                  titulo={camarero.name}
                  extra={
                    <Pastilla tono={camarero.active ? "verde" : "gris"}>
                      {camarero.active ? t("activo") : t("inactivo")}
                    </Pastilla>
                  }
                  subtitulo={`${camarero.accountName} · ${camarero.locationName}`}
                />

                <Estado
                  className="flex-[0_0_150px]"
                  arriba={
                    <span className="text-[13px] text-ex-text-secondary">
                      {t("dispositivosAsignados", { n: camarero.braceletCount })}
                    </span>
                  }
                  abajo={t("altaEl", { fecha: formatDate(camarero.createdAt, locale, timeZone) })}
                />

                <Metricas
                  items={[
                    { etiqueta: ts("colInteraccionesLargo"), valor: formatNumber(datos.scans, locale) },
                    { etiqueta: ts("colGoogle"), valor: formatNumber(datos.reviewClicks, locale) },
                    { etiqueta: ts("conversion"), valor: pct(datos.reviewClicks, datos.scans, locale), acento: true },
                  ]}
                />

                <Acciones>
                  <DeleteWaiterDialog waiter={camarero} />
                </Acciones>
              </Fila>
            );
          })}
        </ListaDeFilas>
      )}
    </>
  );
}
