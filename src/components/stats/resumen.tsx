import {
  Gift,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Globe,
  Info,
  MapPin,
  Minus,
  Nfc,
  Phone,
  TrendingUp,
  UtensilsCrossed,
  Wifi,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { InstagramIcon, WhatsAppIcon } from "@/components/landing/brand-icons";
import type {
  ActionSummary,
  HourSlot,
  LanguageRow,
  StatsSummary,
} from "@/db/queries/stats";
import { IDIOMA_POR_DEFECTO } from "@/i18n/locales";
import type { Accion } from "@/lib/acciones";
import { cn, formatNumber } from "@/lib/utils";

/**
 * Las piezas del Resumen del panel.
 *
 * El objetivo de la pantalla: que el dueño entre y en diez segundos entienda
 * qué uso hacen sus clientes de Toqia y qué le está aportando. Por eso arriba
 * de todo va una frase escrita —no un número suelto— y después el detalle.
 */

/* ── Utilidades ─────────────────────────────────────────────────────────── */

function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : (parte / total) * 100;
}

function formatPct(valor: number, locale: string, decimales = 1): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimales,
  }).format(valor);
}

function variacion(actual: number, previo: number): number | null {
  return previo === 0 ? null : ((actual - previo) / previo) * 100;
}

function nombreDeIdioma(codigo: string, locale: string): string {
  try {
    const nombre = new Intl.DisplayNames([locale], { type: "language" }).of(codigo);
    return nombre ?? codigo;
  } catch {
    return codigo;
  }
}

function hora(h: number): string {
  return `${String(h % 24).padStart(2, "0")}:00`;
}

/** El tramo de dos horas con más interacciones, si hay alguno. */
export function tramoPico(franja: HourSlot[]): HourSlot | null {
  const pico = franja.reduce<HourSlot | null>(
    (mejor, tramo) => (tramo.total > (mejor?.total ?? 0) ? tramo : mejor),
    null
  );
  return pico && pico.total > 0 ? pico : null;
}

/** El idioma extranjero (no castellano) más usado. */
function idiomaExtranjeroTop(idiomas: LanguageRow[]): LanguageRow | null {
  return idiomas.find((fila) => fila.locale !== IDIOMA_POR_DEFECTO && fila.total > 0) ?? null;
}

/** La G de Google, en colores. */
export function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.6 24.6c0-1.6-.15-3.2-.43-4.6H24v9.1h12.7c-.55 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 7-10.1 7-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.7a14.6 14.6 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.7-3.7-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

const ICONO_DE_ACCION: Record<Accion, LucideIcon | null> = {
  carta: UtensilsCrossed,
  idioma: Globe,
  wifi: Wifi,
  horarios: Clock,
  whatsapp: null,
  llamar: Phone,
  mapa: MapPin,
  reservar: CalendarDays,
  web: Globe,
  instagram: null,
  club: Gift,
};

function IconoDeAccion({ accion, className }: { accion: Accion | "google"; className?: string }) {
  if (accion === "google") return <GoogleG className={className} />;
  if (accion === "whatsapp") return <WhatsAppIcon className={className} monocromo />;
  if (accion === "instagram") return <InstagramIcon className={className} monocromo />;
  const Icono = ICONO_DE_ACCION[accion] ?? Globe;
  return <Icono className={className} aria-hidden />;
}

/* ── Tarjeta base ───────────────────────────────────────────────────────── */

export function Tarjeta({
  titulo,
  subtitulo,
  accion,
  className,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  accion?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 animate-fade-up flex-col gap-4 rounded-[20px] border border-ex-border bg-ex-surface p-5 shadow-card",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16.5px] font-semibold tracking-[-0.01em] text-ex-text">
            {titulo}
          </h2>
          {subtitulo ? (
            <p className="mt-0.5 text-[13px] leading-snug text-ex-text-muted">{subtitulo}</p>
          ) : null}
        </div>
        {accion}
      </div>
      {children}
    </section>
  );
}

function Vacio({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2.5 rounded-2xl bg-ex-elevated px-4 py-4 text-[13px] leading-relaxed text-ex-text-secondary">
      <Info className="mt-0.5 size-4 shrink-0 text-ex-text-muted" aria-hidden />
      {children}
    </p>
  );
}

/* ── Resumen de tu negocio ──────────────────────────────────────────────── */

export async function ResumenDeNegocio({
  summary,
  acciones,
  idiomas,
  franja,
  periodLabel,
}: {
  summary: StatsSummary;
  acciones: ActionSummary;
  idiomas: LanguageRow[];
  franja: HourSlot[];
  periodLabel: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);

  const n = (valor: number) => formatNumber(valor, locale);
  const carta = acciones.actual.carta ?? 0;
  const idioma = acciones.actual.idioma ?? 0;
  const extranjero = idiomaExtranjeroTop(idiomas);
  const pico = tramoPico(franja);
  const cambio = summary.variation.scans;

  // ── La frase ────────────────────────────────────────────────────────────
  const cierre =
    cambio === null
      ? t("frasePunto")
      : Math.round(cambio) === 0
        ? t("fraseIgual")
        : cambio > 0
          ? t("fraseSube", { pct: formatPct(Math.abs(cambio), locale, 0) })
          : t("fraseBaja", { pct: formatPct(Math.abs(cambio), locale, 0) });

  const partes: string[] = [];
  if (carta > 0) partes.push(t("fraseCarta", { n: n(carta) }));
  if (summary.reviewClicks > 0) partes.push(t("fraseGoogle", { n: n(summary.reviewClicks) }));
  if (extranjero) {
    partes.push(t("fraseIdioma", { idioma: nombreDeIdioma(extranjero.locale, locale) }));
  }
  const lista = new Intl.ListFormat(locale, { type: "conjunction" }).format(partes);
  const segunda = lista ? `${lista.charAt(0).toLocaleUpperCase(locale)}${lista.slice(1)}.` : null;

  const tasa = summary.conversionRate;
  const tiles: Array<{
    icono: React.ReactNode;
    valor: string;
    etiqueta: string;
    pie: React.ReactNode;
  }> = [
    {
      icono: <UtensilsCrossed className="size-[22px] text-ex-cyan" aria-hidden />,
      valor: acciones.disponible ? n(carta) : "—",
      etiqueta: t("kpiCarta"),
      pie: <Variacion valor={variacion(carta, acciones.previo.carta ?? 0)} />,
    },
    {
      icono: (
        <span className="grid size-[22px] place-items-center rounded-full bg-white">
          <GoogleG className="size-[14px]" />
        </span>
      ),
      valor: n(summary.reviewClicks),
      etiqueta: t("kpiGoogle"),
      pie: <Variacion valor={summary.variation.reviewClicks} />,
    },
    {
      icono: <Globe className="size-[22px] text-ex-cyan" aria-hidden />,
      valor: acciones.disponible ? n(idioma) : "—",
      etiqueta: t("kpiIdioma"),
      pie: <Variacion valor={variacion(idioma, acciones.previo.idioma ?? 0)} />,
    },
    {
      icono: <TrendingUp className="size-[22px] text-ex-cyan" aria-hidden />,
      valor: `${formatPct(tasa, locale)} %`,
      etiqueta: t("kpiConversion"),
      pie: (
        <span className="text-[12.5px] font-medium text-[#A3B4C7]">
          {t("antesPct", { val: formatPct(summary.previous.conversionRate, locale) })}
        </span>
      ),
    },
  ];

  return (
    <section className="relative mb-4 flex animate-fade-up flex-col gap-5 overflow-hidden rounded-[22px] bg-ex-ink p-5 text-[#F3F7FB] dark:border dark:border-ex-border shadow-[0_24px_48px_-28px_rgba(11,26,43,0.65)] sm:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-56 size-[420px] rounded-full"
        style={{
          background: "radial-gradient(closest-side, rgba(0,184,200,0.28), rgba(0,184,200,0))",
        }}
      />

      <div className="relative">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em]">{t("resumenNegocio")}</h2>
        <p className="mt-1 text-[13px] text-[#A3B4C7]">{periodLabel}</p>
      </div>

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[52px] font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-[64px]">
            {n(summary.scans)}
          </span>
          <span className="text-[20px] font-medium text-[#E2EAF3]">
            {t("interaccionesN", { n: summary.scans })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Variacion valor={cambio} grande />
          <span className="text-[13.5px] text-[#A3B4C7]">{t("vsAnteriores")}</span>
        </div>
      </div>

      <div className="relative max-w-[780px] space-y-1.5 text-[15.5px] leading-relaxed text-[#D5E0EC] sm:text-[16px]">
        <p className="text-pretty">
          {t.rich("frasePrincipal", {
            n: summary.scans,
            b: (trozo) => <strong className="font-semibold text-white">{trozo}</strong>,
          })}
          {cierre}
          {segunda ? ` ${segunda}` : null}
          {pico
            ? ` ${t("fraseFranja", { desde: hora(pico.desde), hasta: hora(pico.desde + 2) })}`
            : null}
        </p>
      </div>

      <div className="relative grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div
            key={tile.etiqueta}
            className="flex flex-col gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.05] p-3.5"
          >
            {tile.icono}
            <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[28px]">
              {tile.valor}
            </span>
            <span className="text-[13px] leading-snug text-[#B4C3D3]">{tile.etiqueta}</span>
            {tile.pie}
          </div>
        ))}
      </div>
    </section>
  );
}

export async function Variacion({ valor, grande = false }: { valor: number | null; grande?: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);

  if (valor === null) {
    return grande ? null : (
      <span className="flex items-center gap-1 text-[12px] text-[#8FA3B8]">
        <Minus className="size-3" aria-hidden />
        {t("sinDatosPeriodoAnterior")}
      </span>
    );
  }

  const redondeado = Math.round(valor);
  const Icono = redondeado === 0 ? Minus : redondeado > 0 ? ArrowUpRight : ArrowDownRight;
  const color =
    redondeado === 0
      ? "bg-white/10 text-[#C9D6E3]"
      : redondeado > 0
        ? "bg-[rgba(43,214,150,0.16)] text-[#5EEAB4]"
        : "bg-[rgba(255,107,107,0.16)] text-[#FF9A9A]";

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-pill font-semibold tabular-nums",
        grande ? "px-2.5 py-1 text-[13px]" : "px-2 py-0.5 text-[12px]",
        color
      )}
    >
      <Icono className={grande ? "size-3.5" : "size-3"} aria-hidden />
      {redondeado === 0 ? t("igual") : `${formatPct(Math.abs(valor), locale, 0)} %`}
    </span>
  );
}

/* ── Tarjeta destacada genérica (admin y distribuidor) ─────────────────── */

/**
 * La misma tarjeta oscura del Resumen, pero con la frase y los números que
 * arma cada pantalla: el admin habla de todo el sistema y el distribuidor de
 * su red de empresas.
 */
export async function HeroDeResumen({
  titulo,
  periodLabel,
  total,
  cambio,
  frase,
  kpis,
}: {
  titulo: string;
  periodLabel: string;
  total: number;
  cambio: number | null;
  frase: React.ReactNode;
  kpis: Array<{ etiqueta: string; valor: string; pie: React.ReactNode }>;
}) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);

  return (
    <section className="relative mb-4 flex animate-fade-up flex-col gap-5 overflow-hidden rounded-[22px] bg-ex-ink p-5 text-[#F3F7FB] dark:border dark:border-ex-border shadow-[0_24px_48px_-28px_rgba(11,26,43,0.65)] sm:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-56 size-[420px] rounded-full"
        style={{
          background: "radial-gradient(closest-side, rgba(0,184,200,0.28), rgba(0,184,200,0))",
        }}
      />

      <div className="relative">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em]">{titulo}</h2>
        <p className="mt-1 text-[13px] text-[#A3B4C7]">{periodLabel}</p>
      </div>

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[52px] font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-[64px]">
            {formatNumber(total, locale)}
          </span>
          <span className="text-[20px] font-medium text-[#E2EAF3]">
            {t("interaccionesN", { n: total })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Variacion valor={cambio} grande />
          {cambio !== null ? (
            <span className="text-[13.5px] text-[#A3B4C7]">{t("vsAnteriores")}</span>
          ) : null}
        </div>
      </div>

      <p className="relative max-w-[800px] text-pretty text-[15.5px] leading-relaxed text-[#D5E0EC] sm:text-[16px]">
        {frase}
      </p>

      <div className="relative grid grid-cols-2 gap-2.5 lg:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {kpis.map((kpi) => (
          <div
            key={kpi.etiqueta}
            className="flex flex-col gap-1.5 rounded-2xl border border-white/[0.09] bg-white/[0.05] p-3.5"
          >
            <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[26px]">
              {kpi.valor}
            </span>
            <span className="text-[13px] leading-snug text-[#B4C3D3]">{kpi.etiqueta}</span>
            {kpi.pie}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Texto en negrita blanca dentro de la frase de la tarjeta oscura. */
export function Resaltado({ children }: { children: React.ReactNode }) {
  return <strong className="font-semibold text-white">{children}</strong>;
}

/** Pie gris de un número de la tarjeta oscura ("de 26 en total"). */
export function PieGris({ children }: { children: React.ReactNode }) {
  return <span className="text-[12.5px] font-medium text-[#A3B4C7]">{children}</span>;
}

/** El idioma extranjero más usado, con su nombre en el idioma del panel. */
export function idiomaExtranjeroMasUsado(idiomas: LanguageRow[], locale: string): string | null {
  const fila = idiomaExtranjeroTop(idiomas);
  return fila ? nombreDeIdioma(fila.locale, locale) : null;
}

/* ── Contenido más utilizado ────────────────────────────────────────────── */

export async function ContenidoMasUtilizado({
  acciones,
  interacciones,
  google,
  subtitulo,
}: {
  acciones: ActionSummary;
  interacciones: number;
  google: number;
  /** Para el admin y el distribuidor, que miran más de una página. */
  subtitulo?: string;
}) {
  const [t, ta, locale] = await Promise.all([
    getTranslations("Stats"),
    getTranslations("Acciones"),
    getLocale(),
  ]);

  const filas = (
    [
      ...Object.entries(acciones.actual).map(([accion, total]) => ({
        accion: accion as Accion | "google",
        total: total ?? 0,
      })),
      { accion: "google" as const, total: google },
    ] satisfies Array<{ accion: Accion | "google"; total: number }>
  )
    .filter((fila) => fila.total > 0)
    .sort((a, b) => b.total - a.total);

  const maximo = filas[0]?.total ?? 0;
  const soloGoogle = filas.every((fila) => fila.accion === "google");

  return (
    <Tarjeta titulo={t("contenidoTitulo")} subtitulo={subtitulo ?? t("contenidoSub")}>
      {filas.length === 0 || (soloGoogle && !acciones.disponible) ? (
        <Vacio>{t("sinAccionesTodavia")}</Vacio>
      ) : (
        <ul className="-my-1 flex flex-1 flex-col justify-between">
          {filas.map((fila, i) => (
            <li
              key={fila.accion}
              className="grid grid-cols-[36px_minmax(0,1fr)_auto_44px] items-center gap-3 border-b border-ex-border-subtle py-2.5 last:border-0"
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-[10px]",
                  fila.accion === "google" ? "bg-ex-elevated" : "bg-ex-blue-wash text-ex-blue"
                )}
              >
                <IconoDeAccion accion={fila.accion} className="size-[18px]" />
              </span>
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="truncate text-[14px] font-medium text-ex-text">
                  {fila.accion === "google" ? t("accionGoogle") : ta(fila.accion)}
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-ex-border-subtle">
                  <span
                    className="block h-full origin-left animate-bar-grow-x rounded-full bg-ex-blue-bright"
                    style={{
                      width: `${maximo ? (fila.total / maximo) * 100 : 0}%`,
                      animationDelay: `${i * 60}ms`,
                    }}
                  />
                </span>
              </div>
              <span className="text-right text-[14px] font-semibold tabular-nums text-ex-text">
                {formatNumber(fila.total, locale)}
              </span>
              <span className="text-right text-[13px] tabular-nums text-ex-text-muted">
                {formatPct(porcentaje(fila.total, interacciones), locale, 0)} %
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

/* ── Idiomas más utilizados ─────────────────────────────────────────────── */

/**
 * Cinco colores que se distinguen también por luminosidad, no solo por tono.
 * El azul noche sale de una variable para aclararse en modo oscuro.
 */
const COLORES_IDIOMA = [1, 2, 3, 4, 5].map((n) => `rgb(var(--ex-lang-${n}))`);

export async function IdiomasMasUtilizados({
  idiomas,
  subtitulo,
}: {
  idiomas: LanguageRow[];
  subtitulo?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);

  const total = idiomas.reduce((suma, fila) => suma + fila.total, 0);

  // Más de cinco idiomas: los últimos se juntan en "Otros".
  const visibles = idiomas.slice(0, 4);
  const resto = idiomas.slice(4).reduce((suma, fila) => suma + fila.total, 0);
  const filas = [
    ...visibles.map((fila) => ({ clave: fila.locale, nombre: nombreDeIdioma(fila.locale, locale), total: fila.total })),
    ...(resto > 0 ? [{ clave: "otros", nombre: t("otros"), total: resto }] : []),
  ];

  let acumulado = 0;
  const tramos = filas.map((fila, i) => {
    const desde = acumulado;
    acumulado += porcentaje(fila.total, total);
    return `${COLORES_IDIOMA[i]} ${desde}% ${acumulado}%`;
  });

  const enEspanol = idiomas.find((fila) => fila.locale === IDIOMA_POR_DEFECTO)?.total ?? 0;
  const otroIdioma = porcentaje(total - enEspanol, total);

  return (
    <Tarjeta titulo={t("idiomasTitulo")} subtitulo={subtitulo ?? t("idiomasSub")}>
      {total === 0 ? (
        <Vacio>{t("sinIdiomasTodavia")}</Vacio>
      ) : (
        <div className="flex flex-1 flex-wrap content-center items-center gap-x-7 gap-y-5">
          <div
            role="img"
            aria-label={filas
              .map((fila) => `${fila.nombre} ${formatPct(porcentaje(fila.total, total), locale, 0)} %`)
              .join(", ")}
            className="grid size-[148px] shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(${tramos.join(", ")})` }}
          >
            <div className="flex size-[104px] flex-col items-center justify-center rounded-full bg-ex-surface text-center">
              <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-ex-text">
                {formatPct(otroIdioma, locale, 0)} %
              </span>
              <span className="mt-1 max-w-[80px] text-[11.5px] leading-tight text-ex-text-muted">
                {t("enOtroIdioma")}
              </span>
            </div>
          </div>

          <ul className="flex min-w-[180px] flex-1 flex-col gap-2.5 text-[14px]">
            {filas.map((fila, i) => (
              <li key={fila.clave} className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: COLORES_IDIOMA[i] }}
                />
                <span className="flex-1 capitalize text-ex-text">{fila.nombre}</span>
                <span className="tabular-nums text-ex-text-muted">
                  {formatNumber(fila.total, locale)}
                </span>
                <span className="w-12 text-right font-semibold tabular-nums text-ex-text">
                  {formatPct(porcentaje(fila.total, total), locale, 0)} %
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Tarjeta>
  );
}

/* ── Franja horaria ─────────────────────────────────────────────────────── */

export async function FranjaHoraria({
  franja,
  className,
}: {
  franja: HourSlot[];
  className?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);

  const total = franja.reduce((suma, tramo) => suma + tramo.total, 0);
  const pico = tramoPico(franja);
  const maximo = pico?.total ?? 0;

  return (
    <Tarjeta titulo={t("franjaTitulo")} subtitulo={t("franjaSub")} className={className}>
      {total === 0 ? (
        <Vacio>{t("sinEscaneosPeriodo")}</Vacio>
      ) : (
        <>
          <div className="flex flex-1 flex-col justify-center gap-2">
            <div
              role="img"
              aria-label={
                pico
                  ? t("franjaPico", {
                      desde: hora(pico.desde),
                      hasta: hora(pico.desde + 2),
                      pct: formatPct(porcentaje(pico.total, total), locale, 0),
                    })
                  : undefined
              }
              className="flex h-[140px] items-end gap-1.5 border-b border-ex-border"
            >
              {franja.map((tramo, i) => (
                <div
                  key={tramo.desde}
                  title={`${hora(tramo.desde)}–${hora(tramo.desde + 2)}: ${formatNumber(tramo.total, locale)}`}
                  className={cn(
                    "flex-1 origin-bottom animate-bar-grow rounded-t-[5px] rounded-b-[1px]",
                    tramo === pico ? "bg-[#0EA5C4] dark:bg-[#03CBFD]" : "bg-[#BDECF4] dark:bg-[#0377CE]"
                  )}
                  style={{
                    height: `${Math.max(maximo ? (tramo.total / maximo) * 100 : 0, 2)}%`,
                    animationDelay: `${i * 35}ms`,
                  }}
                />
              ))}
            </div>
            <div aria-hidden className="flex gap-1.5 text-[11px] tabular-nums text-ex-text-muted">
              {franja.map((tramo) => (
                <span key={tramo.desde} className="flex-1 text-center">
                  {String(tramo.desde).padStart(2, "0")}
                </span>
              ))}
            </div>
          </div>

          {pico ? (
            <p className="flex items-center gap-3 rounded-2xl border border-[#D3F0F5] dark:border-ex-border bg-[#F1FAFC] dark:bg-ex-blue-wash/40 px-3.5 py-3 text-[14px] text-ex-text">
              <Clock className="size-5 shrink-0 text-ex-blue" aria-hidden />
              {t("franjaPico", {
                desde: hora(pico.desde),
                hasta: hora(pico.desde + 2),
                pct: formatPct(porcentaje(pico.total, total), locale, 0),
              })}
            </p>
          ) : null}
        </>
      )}
    </Tarjeta>
  );
}

/* ── Rankings con conversión ────────────────────────────────────────────── */

export type FilaDeRanking = {
  id: string | number;
  titulo: string;
  subtitulo?: string | null;
  /** "persona" lleva la inicial; "pulsera" o "placa", su ícono. */
  tipo: "persona" | "pulsera" | "placa";
  interacciones: number;
  google: number;
};

export async function RankingConConversion({
  titulo,
  filas,
  columna,
  medallas = false,
  vacio,
  accion,
  className,
}: {
  titulo: string;
  filas: FilaDeRanking[];
  /** El encabezado de la primera columna ("Empleado", "Dispositivo"). */
  columna: string;
  medallas?: boolean;
  vacio: string;
  accion?: React.ReactNode;
  className?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("Stats"), getLocale()]);
  const maximo = filas[0]?.interacciones ?? 0;
  const columnas = medallas
    ? "grid-cols-[24px_36px_minmax(0,1fr)_36px_36px_52px]"
    : "grid-cols-[38px_minmax(0,1fr)_36px_36px_52px]";

  return (
    <Tarjeta titulo={titulo} accion={accion} className={className}>
      {filas.length === 0 ? (
        <Vacio>{vacio}</Vacio>
      ) : (
        <div className="-mt-1">
          <div
            aria-hidden
            className={cn(
              "grid gap-2.5 pb-1 text-[11px] font-medium uppercase tracking-[0.04em] text-ex-text-muted sm:gap-3",
              columnas
            )}
          >
            {medallas ? <span /> : null}
            <span />
            <span>{columna}</span>
            <span className="text-right">{t("colInteracciones")}</span>
            <span className="text-right">{t("colGoogle")}</span>
            <span className="text-right">{t("colConversion")}</span>
          </div>

          <ul>
            {filas.map((fila, i) => (
              <li
                key={fila.id}
                className={cn(
                  "grid items-center gap-2.5 border-b border-ex-border-subtle py-2.5 last:border-0 sm:gap-3",
                  columnas
                )}
              >
                {medallas ? (
                  <span
                    aria-label={`#${i + 1}`}
                    className={cn(
                      "grid size-6 place-items-center rounded-full text-[12px] font-bold",
                      i === 0
                        ? "bg-[#FCEFC7] dark:bg-[#3A2C14] text-[#7A5600] dark:text-[#F2C46D]"
                        : i === 1
                          ? "bg-[#E7ECF2] dark:bg-ex-elevated text-ex-text-secondary"
                          : i === 2
                            ? "bg-[#F8E1D2] dark:bg-[#3A2116] text-[#8A3F12] dark:text-[#F5B38A]"
                            : "border border-ex-border text-ex-text-secondary"
                    )}
                  >
                    {i + 1}
                  </span>
                ) : null}

                <span
                  className={cn(
                    "grid shrink-0 place-items-center font-semibold",
                    fila.tipo === "persona" ? "size-9 rounded-full" : "size-[38px] rounded-xl",
                    fila.tipo === "placa"
                      ? "bg-ex-blue-wash text-ex-blue"
                      : "bg-ex-ink text-ex-cyan"
                  )}
                >
                  {fila.tipo === "persona" ? (
                    fila.titulo.charAt(0).toLocaleUpperCase(locale)
                  ) : fila.tipo === "placa" ? (
                    <CreditCard className="size-[18px]" aria-hidden />
                  ) : (
                    <Nfc className="size-[18px]" aria-hidden />
                  )}
                </span>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="truncate text-[14px] text-ex-text">
                    <span className="font-semibold">{fila.titulo}</span>
                    {fila.subtitulo ? (
                      <span className="text-ex-text-muted"> · {fila.subtitulo}</span>
                    ) : null}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ex-border-subtle">
                    <span
                      className="block h-full origin-left animate-bar-grow-x rounded-full bg-ex-blue-bright"
                      style={{
                        width: `${maximo ? (fila.interacciones / maximo) * 100 : 0}%`,
                        animationDelay: `${i * 60}ms`,
                      }}
                    />
                  </span>
                </div>

                <span className="text-right text-[15px] font-semibold tabular-nums text-ex-text">
                  {formatNumber(fila.interacciones, locale)}
                </span>
                <span className="text-right text-[14px] tabular-nums text-ex-text-secondary">
                  {formatNumber(fila.google, locale)}
                </span>
                <span className="text-right text-[13.5px] font-semibold tabular-nums text-ex-blue">
                  {fila.interacciones === 0
                    ? "—"
                    : `${formatPct(porcentaje(fila.google, fila.interacciones), locale)} %`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Tarjeta>
  );
}
