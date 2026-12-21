import Link from "next/link";
import { simboloDeMoneda } from "@/lib/moneda";
import { Gift, Info, Monitor, Users } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/table";
import { getLocationById, listLocationOptions } from "@/db/queries/locations";
import { dispositivoActual } from "@/lib/club/caja";
import { fraseDelPrograma, titularDelPrograma } from "@/lib/club/programa";
import {
  dispositivosDelLocal,
  empleadosDelLocal,
  historialDelLocal,
  programaDelLocal,
  resumenDelClub,
  sociosDelLocal,
  tarjetasEnCurso,
} from "@/lib/club/servicio";
import { parsePageParams } from "@/lib/pagination";
import { requireRestaurantUser } from "@/lib/session";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { cn, formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import { LocationPicker } from "../configuracion/location-picker";
import {
  AnularMovimiento,
  DefinirPin,
  FormularioDelClub,
  InterruptorDelClub,
  RevocarDispositivo,
  VincularDispositivo,
} from "./club-panel-cliente";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("ClubPanel");
  return { title: t("titulo") };
}

const PESTANAS = ["resumen", "socios", "historial", "ajustes", "caja"] as const;
type Pestana = (typeof PESTANAS)[number];
const PERIODOS = [7, 30, 90, 365] as const;

/**
 * El Club de recompensas de cada local: cifras, socios, historial,
 * configuración y caja (dispositivos y PIN de empleados).
 *
 * Privacidad: nada de lo que se muestra acá lleva el email del socio. El
 * negocio lo identifica por el alias de la tarjeta y, si el cliente lo
 * escribió, por su nombre de pila.
 */
export default async function ClubPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ local?: string; tab?: string; dias?: string; page?: string }>;
}) {
  const [user, t, tc, locale, timeZone, params] = await Promise.all([
    requireRestaurantUser(),
    getTranslations("ClubPanel"),
    getTranslations("Club"),
    getLocale(),
    getViewerTimeZone(),
    searchParams,
  ]);

  const misLocales = await listLocationOptions(user.accountId);
  if (misLocales.length === 0) {
    return (
      <>
        <PageHeader title={t("titulo")} />
        <Card>
          <EmptyState>{t("sinLocales")}</EmptyState>
        </Card>
      </>
    );
  }

  const pedido = params.local ? Number.parseInt(params.local, 10) : Number.NaN;
  const elegido = misLocales.find((item) => item.id === pedido) ?? misLocales[0];
  const pestana: Pestana = (PESTANAS as readonly string[]).includes(params.tab ?? "")
    ? (params.tab as Pestana)
    : "resumen";

  const [programa, local] = await Promise.all([
    programaDelLocal(elegido.id),
    getLocationById(elegido.id),
  ]);
  const simbolo = simboloDeMoneda(local?.currency);
  const tt = (clave: string, valores?: Record<string, string | number>) => tc(clave, valores);
  const enlace = (tab: Pestana, extra = "") => `/panel/club?local=${elegido.id}&tab=${tab}${extra}`;

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtitulo", { local: elegido.name })}>
        <InterruptorDelClub locationId={elegido.id} enabled={programa.enabled} />
      </PageHeader>

      {misLocales.length > 1 ? (
        <LocationPicker locations={misLocales} current={elegido.id} basePath="/panel/club" />
      ) : null}

      {!programa.enabled ? (
        <div className="mb-4 flex items-start gap-3 rounded-card border border-ex-warning/30 bg-ex-warning/10 px-4 py-3 text-[14px] text-ex-text">
          <Info className="mt-0.5 size-4 shrink-0 text-ex-warning" aria-hidden />
          <p>{t("avisoApagado")}</p>
        </div>
      ) : null}

      <nav
        aria-label={t("titulo")}
        className="mb-5 flex flex-wrap gap-1 rounded-control border border-ex-border bg-ex-surface p-1"
      >
        {PESTANAS.map((tab) => (
          <Link
            key={tab}
            href={enlace(tab)}
            aria-current={tab === pestana ? "page" : undefined}
            className={cn(
              "rounded-[8px] px-3.5 py-2 text-[13.5px] font-medium transition-colors",
              tab === pestana ? "bg-ex-action text-ex-on-action" : "text-ex-text-secondary hover:text-ex-text"
            )}
          >
            {t(`tab.${tab}`)}
          </Link>
        ))}
      </nav>

      {pestana === "resumen" ? (
        <PestanaResumen
          locationId={elegido.id}
          dias={PERIODOS.find((d) => String(d) === params.dias) ?? 30}
          enlace={(dias) => enlace("resumen", `&dias=${dias}`)}
          titular={titularDelPrograma(programa, tt, locale, simbolo)}
          frase={fraseDelPrograma(programa, tt, locale, simbolo)}
          locale={locale}
        />
      ) : null}

      {pestana === "socios" ? (
        <PestanaSocios
          locationId={elegido.id}
          requeridos={programa.stampsRequired}
          params={params}
          basePath="/panel/club"
          locale={locale}
          timeZone={timeZone}
        />
      ) : null}

      {pestana === "historial" ? (
        <PestanaHistorial locationId={elegido.id} params={params} locale={locale} timeZone={timeZone} />
      ) : null}

      {pestana === "ajustes" ? (
        <FormularioDelClub
          locationId={elegido.id}
          programa={programa}
          simbolo={simbolo}
          tarjetasEnCurso={await tarjetasEnCurso(elegido.id)}
        />
      ) : null}

      {pestana === "caja" ? (
        <PestanaCaja locationId={elegido.id} locale={locale} timeZone={timeZone} />
      ) : null}
    </>
  );
}

/* ── Resumen ───────────────────────────────────────────────────────────────── */

async function PestanaResumen({
  locationId,
  dias,
  enlace,
  titular,
  frase,
  locale,
}: {
  locationId: number;
  dias: number;
  enlace: (dias: number) => string;
  titular: string;
  frase: string;
  locale: string;
}) {
  const t = await getTranslations("ClubPanel");
  const desde = new Date(Date.now() - dias * 24 * 60 * 60_000);
  const datos = await resumenDelClub(locationId, desde);
  const tasa = datos.desbloqueadas > 0 ? Math.round((datos.canjes / datos.desbloqueadas) * 100) : null;

  const cifras: Array<{ valor: string; etiqueta: string; nota?: string }> = [
    { valor: formatNumber(datos.socios, locale), etiqueta: t("kpiSocios"), nota: t("kpiNuevos", { n: datos.nuevos }) },
    { valor: formatNumber(datos.sellos, locale), etiqueta: t("kpiSellos") },
    { valor: formatNumber(datos.desbloqueadas, locale), etiqueta: t("kpiDesbloqueadas") },
    {
      valor: formatNumber(datos.canjes, locale),
      etiqueta: t("kpiCanjes"),
      nota: tasa === null ? undefined : t("kpiTasa", { n: tasa }),
    },
    { valor: formatNumber(datos.vuelven, locale), etiqueta: t("kpiVuelven") },
    {
      valor: formatNumber(datos.pendientes, locale),
      etiqueta: t("kpiPendientes"),
      nota: datos.porCaducar > 0 ? t("kpiPorCaducar", { n: datos.porCaducar }) : undefined,
    },
  ];
  const regalos = datos.regalosBienvenida + datos.regalosCumple;
  if (regalos > 0 || datos.regalosCanjeados > 0) {
    cifras.push({
      valor: formatNumber(regalos, locale),
      etiqueta: t("kpiRegalos", { bienvenida: datos.regalosBienvenida, cumple: datos.regalosCumple }),
      nota: t("kpiRegalosCanjeados", { n: datos.regalosCanjeados }),
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1 rounded-control border border-ex-border bg-ex-surface p-1 sm:inline-flex">
        {PERIODOS.map((d) => (
          <Link
            key={d}
            href={enlace(d)}
            className={cn(
              "rounded-[8px] px-3 py-1.5 text-[13px]",
              d === dias ? "bg-ex-blue-wash font-semibold text-ex-blue-deep" : "text-ex-text-muted hover:text-ex-text"
            )}
          >
            {t(`periodo.${d}`)}
          </Link>
        ))}
      </div>

      <Card className="p-5">
        <p className="text-[13px] text-ex-text-muted">{t("resumenFrase", { dias })}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-ex-text">
          {t("resumenTexto", {
            socios: datos.socios,
            sellos: datos.sellos,
            desbloqueadas: datos.desbloqueadas,
            canjes: datos.canjes,
          })}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cifras.map((cifra) => (
            <div key={cifra.etiqueta} className="rounded-2xl border border-ex-border bg-ex-elevated px-4 py-3.5">
              <p className="text-[26px] font-semibold tabular-nums tracking-tight text-ex-text">{cifra.valor}</p>
              <p className="text-[13px] text-ex-text-muted">{cifra.etiqueta}</p>
              {cifra.nota ? <p className="mt-1 text-[12px] font-semibold text-ex-success">{cifra.nota}</p> : null}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[16px] font-semibold text-ex-text">{t("rankingTitulo")}</h2>
          <p className="text-[13px] text-ex-text-muted">{t("rankingSub")}</p>
          {datos.ranking.length === 0 ? (
            <p className="mt-4 text-[14px] text-ex-text-muted">{t("sinSellos")}</p>
          ) : (
            <ol className="mt-4 space-y-2.5">
              {datos.ranking.map((fila, i) => (
                <li key={`${fila.nombre}-${i}`} className="flex items-center gap-3 text-[14px]">
                  <span className="grid size-6 place-items-center rounded-full bg-ex-elevated text-[12px] font-semibold text-ex-text-secondary">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-ex-text">{fila.nombre ?? t("sinEmpleado")}</span>
                  <span className="font-semibold tabular-nums text-ex-text">{formatNumber(fila.sellos, locale)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ex-text">
            <Gift className="size-4 text-ex-blue" aria-hidden />
            {t("asiLoVe")}
          </h2>
          <p className="mt-2 text-[17px] font-semibold text-ex-text">{titular}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ex-text-secondary">«{frase}»</p>
        </Card>
      </div>
    </div>
  );
}

/* ── Socios ────────────────────────────────────────────────────────────────── */

async function PestanaSocios({
  locationId,
  requeridos,
  params,
  basePath,
  locale,
  timeZone,
}: {
  locationId: number;
  requeridos: number;
  params: Record<string, string | undefined>;
  basePath: string;
  locale: string;
  timeZone: string;
}) {
  const t = await getTranslations("ClubPanel");
  const pagina = parsePageParams(params, 20);
  const { total, filas } = await sociosDelLocal(locationId, pagina.limit, (pagina.page - 1) * pagina.limit);

  if (total === 0) {
    return (
      <Card>
        <EmptyState icon={<Users className="size-6" />}>{t("sinSocios")}</EmptyState>
      </Card>
    );
  }

  return (
    <Card>
      <p className="border-b border-ex-border-subtle px-5 py-3 text-[13px] text-ex-text-muted">{t("sociosPrivacidad")}</p>
      <ul className="divide-y divide-ex-border-subtle">
        {filas.map((fila) => (
          <li key={fila.cardId} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3.5">
            <span className="grid size-10 place-items-center rounded-full bg-ex-ink text-[13px] font-semibold text-ex-cyan">
              {(fila.nombre ?? fila.alias).charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ex-text">
                {fila.nombre ?? t("socio")} <span className="font-mono text-[13px] text-ex-text-muted">#{fila.alias}</span>
              </p>
              <p className="text-[12.5px] text-ex-text-muted">
                {t("ultimaVisita")}: {fila.lastStampAt ? formatDate(fila.lastStampAt, locale, timeZone) : "—"} ·{" "}
                {t("altaEl", { fecha: formatDate(fila.createdAt, locale, timeZone) })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {fila.recompensa ? <Badge tone="warning">{t("recompensaDisponible")}</Badge> : null}
              <span className="text-[16px] font-semibold tabular-nums text-ex-text">
                {fila.stamps} <span className="text-ex-text-muted">/ {requeridos}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Pagination
        className="border-t border-ex-border-subtle px-5 py-3"
        paged={{
          page: pagina.page,
          limit: pagina.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / pagina.limit)),
        }}
        basePath={basePath}
        searchParams={params}
        itemLabel={t("itemSocios")}
      />
    </Card>
  );
}

/* ── Historial ─────────────────────────────────────────────────────────────── */

async function PestanaHistorial({
  locationId,
  params,
  locale,
  timeZone,
}: {
  locationId: number;
  params: Record<string, string | undefined>;
  locale: string;
  timeZone: string;
}) {
  const t = await getTranslations("ClubPanel");
  const pagina = parsePageParams(params, 25);
  const { total, filas } = await historialDelLocal(locationId, pagina.limit, (pagina.page - 1) * pagina.limit);

  if (total === 0) {
    return (
      <Card>
        <EmptyState>{t("sinMovimientos")}</EmptyState>
      </Card>
    );
  }

  return (
    <Card>
      <ul className="divide-y divide-ex-border-subtle">
        {filas.map((fila) => (
          <li
            key={fila.id}
            className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3.5", fila.voidedAt && "opacity-60")}
          >
            <Badge tone={fila.kind === "stamp" ? "accent" : "active"}>
              {fila.kind === "stamp" ? t("movSello") : t("movCanje")}
            </Badge>
            <div className="min-w-0 flex-1">
              <p className={cn("text-[14.5px] text-ex-text", fila.voidedAt && "line-through")}>
                #{fila.alias}
                {fila.desbloqueo ? ` · ${t("completoTarjeta")}` : ""}
                {fila.regalo === "welcome" ? ` · ${t("regaloBienvenida")}` : ""}
                {fila.regalo === "birthday" ? ` · ${t("regaloCumple")}` : ""}
              </p>
              <p className="text-[12.5px] text-ex-text-muted">
                {formatDateTime(fila.createdAt, locale, timeZone)} · {fila.empleado ?? t("sinEmpleado")}
                {fila.dispositivo ? ` · ${fila.dispositivo}` : ""}
              </p>
              {fila.voidedAt ? (
                <p className="mt-0.5 text-[12.5px] text-ex-danger">
                  {t("anuladoPor", {
                    quien: fila.voidedBy ?? "—",
                    fecha: formatDateTime(fila.voidedAt, locale, timeZone),
                    motivo: fila.voidReason ?? "—",
                  })}
                </p>
              ) : null}
            </div>
            {!fila.voidedAt ? <AnularMovimiento locationId={locationId} eventId={fila.id} /> : null}
          </li>
        ))}
      </ul>
      <Pagination
        className="border-t border-ex-border-subtle px-5 py-3"
        paged={{
          page: pagina.page,
          limit: pagina.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / pagina.limit)),
        }}
        basePath="/panel/club"
        searchParams={params}
        itemLabel={t("itemMovimientos")}
      />
    </Card>
  );
}

/* ── Caja ──────────────────────────────────────────────────────────────────── */

async function PestanaCaja({
  locationId,
  locale,
  timeZone,
}: {
  locationId: number;
  locale: string;
  timeZone: string;
}) {
  const t = await getTranslations("ClubPanel");
  const [dispositivos, empleados, esteDispositivo] = await Promise.all([
    dispositivosDelLocal(locationId),
    empleadosDelLocal(locationId),
    dispositivoActual(),
  ]);
  const esteEsCaja = esteDispositivo?.locationId === locationId;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ex-text">
          <Monitor className="size-4 text-ex-blue" aria-hidden />
          {t("cajaTitulo")}
        </h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ex-text-muted">{t("cajaTexto")}</p>
        <div className="mt-4">
          {esteEsCaja ? (
            <Link
              href="/validar"
              className="inline-flex h-10 items-center rounded-[10px] bg-ex-action px-4 text-sm font-medium text-ex-on-action"
            >
              {t("abrirValidacion")}
            </Link>
          ) : (
            <VincularDispositivo locationId={locationId} />
          )}
        </div>
        <ul className="mt-5 divide-y divide-ex-border-subtle rounded-2xl border border-ex-border">
          {dispositivos.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-ex-text">
                  {d.name}
                  {esteDispositivo?.id === d.id ? (
                    <span className="ml-2 text-[12px] text-ex-blue">{t("esteDispositivo")}</span>
                  ) : null}
                </p>
                <p className="text-[12.5px] text-ex-text-muted">
                  {t("vinculadoEl", { fecha: formatDate(d.createdAt, locale, timeZone) })}
                  {d.lastUsedAt ? ` · ${t("usadoEl", { fecha: formatDateTime(d.lastUsedAt, locale, timeZone) })}` : ""}
                </p>
              </div>
              <RevocarDispositivo locationId={locationId} deviceId={d.id} nombre={d.name} />
            </li>
          ))}
          {dispositivos.length === 0 ? (
            <li className="px-4 py-3 text-[13.5px] text-ex-text-muted">{t("sinDispositivos")}</li>
          ) : null}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ex-text">
          <Users className="size-4 text-ex-blue" aria-hidden />
          {t("pinTitulo")}
        </h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ex-text-muted">{t("pinTexto")}</p>
        <ul className="mt-4 divide-y divide-ex-border-subtle rounded-2xl border border-ex-border">
          {empleados.map((e) => (
            <li key={e.id} className={cn("flex items-center gap-3 px-4 py-3", !e.active && "opacity-60")}>
              <span className="flex-1 text-[14px] font-medium text-ex-text">{e.name}</span>
              <Badge tone={e.tienePin ? "active" : "inactive"}>{e.tienePin ? t("conPin") : t("sinPin")}</Badge>
              <DefinirPin waiterId={e.id} nombre={e.name} tienePin={e.tienePin} />
            </li>
          ))}
          {empleados.length === 0 ? (
            <li className="px-4 py-3 text-[13.5px] text-ex-text-muted">{t("sinEmpleados")}</li>
          ) : null}
        </ul>
      </Card>
    </div>
  );
}
