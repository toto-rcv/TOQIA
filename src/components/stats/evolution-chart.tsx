"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { SeriesPoint } from "@/db/queries/stats";

/**
 * Evolución de escaneos y reseñas.
 *
 * Dos series de conteos discretos por período: barras agrupadas. Agrupadas y
 * no apiladas a propósito — las reseñas son un subconjunto de los escaneos, y
 * apilarlas sumaría dos veces la misma gente y exageraría el total.
 *
 * Los dos colores se revalidaron contra la superficie blanca del panel nuevo
 * (#FFFFFF) con el validador de paleta: banda de luminosidad, piso de croma,
 * separación para daltonismo ΔE 33.4 (protan) y 28.5 (tritan), y contraste
 * ≥3:1 — las seis comprobaciones en verde. Con dos series la leyenda es
 * obligatoria, así que va siempre.
 */

// Cian de Toqia para las interacciones y azul noche para las que fueron a
// Google: se distinguen por luminosidad (no solo por tono) y los dos pasan
// 3:1 contra el blanco de la tarjeta.
const COLOR_SCANS = "rgb(var(--ex-chart-scans))";
// El azul noche se aclara en modo oscuro (sobre una tarjeta oscura no se
// vería), así que, como la grilla y los ejes, sale de las variables del panel.
const COLOR_REVIEWS = "rgb(var(--ex-chart-reviews))";
const GRID = "rgb(var(--ex-border))";
const AXIS_TEXT = "rgb(var(--ex-text-muted))";

import { useTranslations } from "next-intl";

export function EvolutionChart({ data }: { data: SeriesPoint[] }) {
  const t = useTranslations("Stats");

  const maximo = React.useMemo(
    () => data.reduce((acc, punto) => Math.max(acc, punto.scans), 0),
    [data]
  );

  // Con muchos puntos, mostrar todas las etiquetas las apila una sobre otra.
  const intervalo = React.useMemo(() => {
    if (data.length <= 10) return 0;
    return Math.max(1, Math.ceil(data.length / 10) - 1);
  }, [data.length]);

  if (data.length === 0 || maximo === 0) {
    return (
      <div className="flex min-h-[260px] flex-1 items-center justify-center text-sm text-ex-text-muted">
        {t("sinEscaneosPeriodo")}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <Leyenda />

      {/* Más alto en escritorio que en celular: en una pantalla chica, 240px
          de gráfico dejan la mitad de la página para una sola tarjeta. */}
      {/* El gráfico va en una capa absoluta: así llena el alto que le dé la
          tarjeta sin que el SVG empuje el tamaño del contenedor. */}
      <div className="relative min-h-[200px] w-full flex-1 sm:min-h-[260px]">
        <div className="absolute inset-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeOpacity={0.7} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: GRID }}
              tick={{ fill: AXIS_TEXT, fontSize: 11 }}
              interval={intervalo}
              minTickGap={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={40}
              allowDecimals={false}
              tick={{ fill: AXIS_TEXT, fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(27,191,216,0.08)" }}
              content={<ChartTooltip />}
            />
            {/* 2px de separación entre barras vecinas para que no se toquen. */}
            <Bar
              dataKey="scans"
              name={t("escaneosPeriodo")}
              fill={COLOR_SCANS}
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              barSize={10}
            />
            <Bar
              dataKey="reviewClicks"
              name={t("fueronAResena")}
              fill={COLOR_REVIEWS}
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              barSize={10}
            />
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function Leyenda() {
  const t = useTranslations("Stats");
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <ItemLeyenda color={COLOR_SCANS} label={t("escaneosPeriodo")} />
      <ItemLeyenda color={COLOR_REVIEWS} label={t("fueronAResena")} />
    </div>
  );
}

function ItemLeyenda({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-ex-text-secondary">
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 rounded-[3px]"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: SeriesPoint }>;
};

function ChartTooltip({ active, payload }: TooltipProps) {
  const t = useTranslations("Stats");
  if (!active || !payload || payload.length === 0) return null;

  const punto = payload[0].payload;
  const tasa =
    punto.scans === 0 ? 0 : Math.round((punto.reviewClicks / punto.scans) * 100);

  return (
    <div className="rounded-control border border-ex-border bg-ex-surface px-3 py-2 shadow-pop">
      <p className="text-[11px] font-medium text-ex-text-muted">{punto.label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-ex-text">
        {punto.scans === 1
          ? t("escaneoSingular", { n: punto.scans })
          : t("escaneosPlural", { n: punto.scans })}
      </p>
      {/* El texto va en tinta; el color de la serie lo lleva el cuadradito. */}
      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ex-text-secondary">
        <span
          aria-hidden
          className="inline-block h-2 w-2 rounded-[2px]"
          style={{ backgroundColor: COLOR_REVIEWS }}
        />
        {t("aResena", { n: punto.reviewClicks, tasa })}
      </p>
    </div>
  );
}
