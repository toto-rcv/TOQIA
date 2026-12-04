import { CreditCard, Nfc } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Pastilla } from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { listAccountIdsOfDistributor } from "@/db/queries/accounts";
import { getStockDeDistribuidor, listBracelets } from "@/db/queries/bracelets";
import { listLocations } from "@/db/queries/locations";
import { getBraceletPeriodStats } from "@/db/queries/stats";
import { parsePageParams } from "@/lib/pagination";
import { requireDistributor } from "@/lib/session";
import { buildPeriod } from "@/lib/time";
import { braceletUrl, cn, formatNumber } from "@/lib/utils";
import { ColocarSelect } from "./colocar";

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
 * Las pulseras que Toqia le entregó a este distribuidor.
 *
 * Arriba, los tres conteos funcionan como filtros; abajo, una tarjeta por
 * pulsera con el desplegable para colocarla. Las que siguen en stock se
 * marcan en ámbar: son las que todavía no suman.
 *
 * Puede moverlas entre sus locales y devolverlas al stock, pero no crear
 * códigos: los códigos existen porque alguien grabó un chip físico, y
 * inventarlos desde acá rompería la correspondencia entre lo que hay en la
 * base y lo que hay en la caja.
 */
export default async function PulserasDistribuidorPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; page?: string; limit?: string }>;
}) {
  const user = await requireDistributor();
  const [params, t, tp, locale] = await Promise.all([
    searchParams,
    getTranslations("Distribuidor"),
    getTranslations("Pulseras"),
    getLocale(),
  ]);
  const pagina = parsePageParams(params);

  // "stock" y "colocadas" son las dos preguntas que uno le hace a esta
  // pantalla; cualquier otro valor se ignora y se muestran todas.
  const estado = params.estado === "stock" || params.estado === "colocadas" ? params.estado : undefined;
  const filtro =
    estado === "stock" ? { sinLocal: true } : estado === "colocadas" ? { sinLocal: false } : {};

  const accountIds = await listAccountIdsOfDistributor(user.id);

  const [pulseras, locales, stock, porPulsera] = await Promise.all([
    listBracelets({ distributorId: user.id, ...filtro }, pagina),
    listLocations({ accountIds }),
    getStockDeDistribuidor(user.id),
    getBraceletPeriodStats({ accountIds }, buildPeriod("30d")),
  ]);

  const opcionesLocales = locales.map((local) => ({
    id: local.id,
    name: local.name,
    accountName: local.accountName,
  }));

  const filtros = [
    { valor: undefined, label: t("filtroTodas"), n: stock.total },
    { valor: "stock", label: t("sinColocar"), n: stock.enStock },
    { valor: "colocadas", label: t("colocadas"), n: stock.colocadas },
  ];

  return (
    <>
      <PageHeader title={tp("titulo")} subtitle={t("subtituloPulseras")} />

      <nav aria-label={t("filtroEstado")} className="mb-4 grid max-w-[620px] grid-cols-3 gap-2.5">
        {filtros.map((opcion) => {
          const activo = estado === opcion.valor;
          return (
            <Link
              key={opcion.label}
              href={opcion.valor ? `/distribuidor/pulseras?estado=${opcion.valor}` : "/distribuidor/pulseras"}
              aria-current={activo ? "true" : undefined}
              className={cn(
                "flex flex-col gap-1 rounded-2xl border px-3.5 py-3 transition-colors",
                activo
                  ? "border-ex-action bg-ex-action text-ex-on-action"
                  : opcion.valor === "stock" && opcion.n > 0
                    ? "border-[#F0D49B] dark:border-[#5C4720] bg-[#FFF8EB] dark:bg-[#2A2113] text-[#5C3D00] dark:text-[#F2D8A0] hover:border-[#E3BE6E] dark:hover:border-[#7A5E2A]"
                    : "border-ex-border bg-ex-surface text-ex-text hover:border-ex-blue/40"
              )}
            >
              <span className="truncate text-[12.5px] font-medium opacity-85">{opcion.label}</span>
              <span className="text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums">
                {formatNumber(opcion.n, locale)}
              </span>
            </Link>
          );
        })}
      </nav>

      {stock.total === 0 ? (
        <Card>
          <EmptyState>{t("sinPulserasEntregadas")}</EmptyState>
        </Card>
      ) : pulseras.total === 0 ? (
        <Card>
          <EmptyState>{t("sinPulserasFiltro")}</EmptyState>
        </Card>
      ) : (
        <>
          <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]">
            {pulseras.data.map((pulsera, i) => {
              const url = braceletUrl(pulsera.code);
              const colocada = pulsera.locationId !== null;
              const esPlaca = pulsera.deviceType === "placa";
              const datos = porPulsera.get(pulsera.id) ?? { scans: 0, reviewClicks: 0 };
              const tipoCrudo = esPlaca ? tp("tipoPlaca") : tp("tipoPulsera");
              const tipo = tipoCrudo.charAt(0).toLocaleUpperCase(locale) + tipoCrudo.slice(1);
              const detalle = colocada
                ? `${tipo} · ${
                    datos.scans > 0
                      ? t("interaccionesUltimos30", { n: datos.scans })
                      : tp("sinInteraccionesTodavia")
                  }`
                : `${tipo} · ${t("enTuStock")}`;
              const idSelect = `local-${pulsera.id}`;

              return (
                <li
                  key={pulsera.id}
                  className={cn(
                    "flex animate-fade-up flex-col gap-3 rounded-[18px] border bg-ex-surface p-4 shadow-card",
                    colocada ? "border-ex-border" : "border-[#F6DDAE] dark:border-[#5C4720]",
                    !pulsera.active && "opacity-60"
                  )}
                  style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-[42px] shrink-0 place-items-center rounded-xl",
                        esPlaca ? "bg-ex-blue-wash text-ex-blue" : "bg-ex-ink text-ex-cyan"
                      )}
                    >
                      {esPlaca ? <CreditCard className="size-[18px]" /> : <Nfc className="size-[18px]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[16px] font-semibold text-ex-text">{pulsera.code}</span>
                        <Pastilla tono={colocada ? "verde" : "ambar"}>
                          {colocada ? t("colocada") : t("sinColocarUna")}
                        </Pastilla>
                        {!pulsera.active ? <Pastilla tono="gris">{tp("off")}</Pastilla> : null}
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] text-ex-text-muted">{detalle}</p>
                    </div>
                    <CopyButton
                      value={url}
                      label={tp("copiarUrl")}
                      className="size-11 shrink-0 rounded-xl border border-ex-border"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={idSelect} className="text-[12px] font-medium text-ex-text-muted">
                      {t("localDondeEsta")}
                    </label>
                    <ColocarSelect
                      id={idSelect}
                      braceletId={pulsera.id}
                      locationId={pulsera.locationId}
                      locales={opcionesLocales}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <Card className="mt-4 overflow-hidden">
            <Pagination
              paged={pulseras}
              basePath="/distribuidor/pulseras"
              searchParams={params}
              itemLabel={tp("itemLabel")}
            />
          </Card>
        </>
      )}
    </>
  );
}
