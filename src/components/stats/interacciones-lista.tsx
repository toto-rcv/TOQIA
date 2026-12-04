import { Activity } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { GoogleG } from "@/components/stats/resumen";
import { dispositivo } from "@/components/stats/scans-table";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import type { ScanRow } from "@/db/queries/scans";
import { esAccion } from "@/lib/acciones";
import type { Paged } from "@/lib/pagination";

/**
 * Las interacciones del panel del negocio, agrupadas por día.
 *
 * Cada fila responde lo que un dueño quiere saber de una visita: a qué hora,
 * desde qué dispositivo y empleado, en qué idioma la vio, qué tocó después y
 * si terminó en Google. La tabla técnica —con IP, cuenta y user agent— sigue
 * existiendo para el admin (`ScansTable`).
 */
export async function InteraccionesLista({
  paged,
  basePath,
  searchParams,
  showLocation,
  showAccount = false,
  timeZone,
}: {
  paged: Paged<ScanRow>;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
  showLocation: boolean;
  /** El admin mira todas las cuentas juntas: cada fila dice de cuál es. */
  showAccount?: boolean;
  timeZone: string;
}) {
  const [t, ta, locale] = await Promise.all([
    getTranslations("Escaneos"),
    getTranslations("Acciones"),
    getLocale(),
  ]);

  if (paged.data.length === 0) {
    return (
      <Card>
        <EmptyState icon={<Activity className="size-6" />}>{t("sinCoincidencias")}</EmptyState>
      </Card>
    );
  }

  const claveDeDia = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  });
  const nombreDeDia = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  });
  const hora = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });

  const hoy = claveDeDia.format(new Date());
  const ayer = claveDeDia.format(new Date(Date.now() - 24 * 60 * 60 * 1000));

  const grupos: Array<{ clave: string; titulo: string; filas: ScanRow[] }> = [];
  for (const fila of paged.data) {
    const clave = claveDeDia.format(fila.scannedAt);
    let grupo = grupos.at(-1);
    if (!grupo || grupo.clave !== clave) {
      const fecha = nombreDeDia.format(fila.scannedAt);
      grupo = {
        clave,
        titulo:
          clave === hoy
            ? `${t("hoy")} · ${fecha}`
            : clave === ayer
              ? `${t("ayer")} · ${fecha}`
              : fecha,
        filas: [],
      };
      grupos.push(grupo);
    }
    grupo.filas.push(fila);
  }

  return (
    <Card className="overflow-hidden">
      {grupos.map((grupo) => (
        <section key={grupo.clave}>
          <h2 className="flex justify-between gap-3 border-b border-ex-border-subtle bg-ex-elevated px-4 py-2.5 text-[12.5px] font-semibold text-ex-text-secondary first-letter:uppercase sm:px-5">
            <span className="first-letter:uppercase">{grupo.titulo}</span>
            <span className="font-medium text-ex-text-muted">
              {t("nInteracciones", { n: grupo.filas.length })}
            </span>
          </h2>

          <ul>
            {grupo.filas.map((fila) => {
              const acciones = fila.acciones.filter(esAccion);

              return (
                <li
                  key={fila.id}
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-b border-ex-border-subtle px-4 py-3.5 last:border-0 sm:px-5"
                >
                  <span className="w-12 shrink-0 font-mono text-[14px] font-semibold tabular-nums text-ex-text">
                    {hora.format(fila.scannedAt)}
                  </span>

                  <div className="flex min-w-0 flex-[1_1_170px] flex-col gap-0.5">
                    <span className="truncate text-[14px] text-ex-text">
                      <strong className="font-mono font-semibold">{fila.braceletCode}</strong>
                      <span className="text-ex-text-secondary">
                        {" · "}
                        {fila.waiterName ?? fila.braceletLabel ?? t("sinEmpleado")}
                      </span>
                    </span>
                    <span className="truncate text-[12.5px] text-ex-text-muted">
                      {[
                        showAccount ? fila.accountName : null,
                        showLocation ? fila.locationName : null,
                        dispositivo(fila.userAgent),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>

                  <div className="flex flex-[2_1_240px] flex-wrap items-center gap-1.5">
                    {fila.locale ? (
                      <span
                        title={t("idiomaEnQueLaVio")}
                        className="inline-flex h-[26px] items-center rounded-lg border border-ex-border px-2 text-[11.5px] font-semibold uppercase text-ex-text-secondary"
                      >
                        {fila.locale}
                      </span>
                    ) : null}
                    {acciones.map((accion) => (
                      <span
                        key={accion}
                        className="inline-flex h-[26px] items-center rounded-lg bg-ex-blue-wash px-2.5 text-[12px] font-medium text-ex-blue-deep"
                      >
                        {ta(accion)}
                      </span>
                    ))}
                    {acciones.length === 0 && !fila.reviewClickedAt ? (
                      <span className="text-[12.5px] text-ex-text-muted">{t("soloAbrio")}</span>
                    ) : null}
                  </div>

                  {fila.reviewClickedAt ? (
                    <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-pill bg-[#1E3A8A] pl-1 pr-2.5 text-[12px] font-semibold text-white">
                      <span className="grid size-5 place-items-center rounded-full bg-white">
                        <GoogleG className="size-3" />
                      </span>
                      {t("fueAGoogle")}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <Pagination
        paged={paged}
        basePath={basePath}
        searchParams={searchParams}
        itemLabel={t("itemLabel")}
      />
    </Card>
  );
}
