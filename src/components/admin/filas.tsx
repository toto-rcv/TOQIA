import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Piezas de las listas del admin y del distribuidor.
 *
 * Una fila por elemento, que en escritorio se lee en una línea y en el celular
 * se acomoda sola en dos o tres (flex con wrap): así no hay que mantener una
 * tabla para escritorio y otra lista para el celular.
 */

export function ListaDeFilas({
  children,
  pie,
}: {
  children: React.ReactNode;
  /** La paginación o el contador, abajo de todo. */
  pie?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-ex-border bg-ex-surface shadow-card">
      <ul>{children}</ul>
      {pie}
    </section>
  );
}

export function Fila({
  children,
  apagada = false,
  indice = 0,
}: {
  children: React.ReactNode;
  apagada?: boolean;
  indice?: number;
}) {
  return (
    <li
      className={cn(
        "flex animate-fade-up flex-wrap items-center gap-x-[18px] gap-y-3 border-b border-ex-border-subtle px-4 py-3.5 last:border-0 sm:px-[18px]",
        apagada && "opacity-60"
      )}
      style={{ animationDelay: `${Math.min(indice, 10) * 30}ms` }}
    >
      {children}
    </li>
  );
}

/** Avatar (inicial o ícono) + título + subtítulo. */
export function Identidad({
  titulo,
  subtitulo,
  avatar,
  forma = "cuadrada",
  tono = "oscuro",
  extra,
  className,
}: {
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  /** Una letra o un ícono. */
  avatar: React.ReactNode;
  forma?: "cuadrada" | "redonda";
  tono?: "oscuro" | "claro";
  /** Algo al lado del título: una etiqueta de estado, "tú"… */
  extra?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-[1_1_230px] items-center gap-3", className)}>
      <span
        className={cn(
          "grid size-[42px] shrink-0 place-items-center text-[16px] font-semibold",
          forma === "redonda" ? "rounded-full" : "rounded-xl",
          tono === "oscuro" ? "bg-ex-ink text-ex-cyan" : "bg-ex-blue-wash text-ex-blue"
        )}
      >
        {avatar}
      </span>
      <div className="min-w-0">
        <p className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[15px] font-semibold text-ex-text">{titulo}</span>
          {extra}
        </p>
        {subtitulo ? (
          <p className="mt-0.5 truncate text-[12.5px] text-ex-text-muted">{subtitulo}</p>
        ) : null}
      </div>
    </div>
  );
}

const TONOS = {
  verde: "bg-[#DCFCE7] dark:bg-[#0F3324] text-[#166534] dark:text-[#6EE7A8]",
  azul: "bg-[#E0F2FE] dark:bg-[#0C2C42] text-[#075985] dark:text-[#7DD3FC]",
  ambar: "bg-[#FEF3C7] dark:bg-[#3A2C14] text-[#8A5A00] dark:text-[#F2C46D]",
  rojo: "bg-[#FEE2E2] dark:bg-[#3D1A1C] text-[#991B1B] dark:text-[#FCA5A5]",
  gris: "bg-ex-border-subtle text-ex-text-secondary",
  cian: "bg-ex-blue-wash text-ex-blue-deep",
  indigo: "bg-[#E0E7FF] dark:bg-[#1E2252] text-[#3730A3] dark:text-[#A5B4FC]",
  noche: "bg-ex-ink text-ex-cyan",
} as const;

export type TonoDePastilla = keyof typeof TONOS;

export function Pastilla({
  tono,
  children,
  punto = false,
  title,
}: {
  tono: TonoDePastilla;
  children: React.ReactNode;
  punto?: boolean;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-6 w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-[12px] font-semibold",
        TONOS[tono]
      )}
    >
      {punto ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

/** Columna con una pastilla arriba y un texto chico abajo. */
export function Estado({
  arriba,
  abajo,
  className,
}: {
  arriba: React.ReactNode;
  abajo?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-[0_0_160px] flex-col gap-1", className)}>
      {arriba}
      {abajo ? <span className="truncate text-[12.5px] text-ex-text-muted">{abajo}</span> : null}
    </div>
  );
}

/** El bloque gris con dos a cuatro números. */
export function Metricas({
  items,
  className,
}: {
  items: Array<{ etiqueta: string; valor: React.ReactNode; acento?: boolean }>;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid flex-[1_1_260px] gap-1.5 rounded-xl bg-ex-elevated px-1 py-2 text-center",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div key={item.etiqueta} className="flex min-w-0 flex-col-reverse">
          <dt className="truncate text-[11px] text-ex-text-muted">{item.etiqueta}</dt>
          <dd
            className={cn(
              "text-[15px] font-semibold tabular-nums",
              item.acento ? "text-ex-blue" : "text-ex-text"
            )}
          >
            {item.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Acciones({ children }: { children: React.ReactNode }) {
  return <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>;
}

/** Filtros rápidos como píldoras. Son enlaces: el filtro vive en la URL. */
export function ChipsDeFiltro({
  items,
  etiqueta,
}: {
  items: Array<{
    clave: string;
    label: string;
    n?: number;
    href: string;
    activo: boolean;
    /** Resaltado en ámbar: es un filtro de "algo para revisar". */
    aviso?: boolean;
  }>;
  etiqueta: string;
}) {
  return (
    <nav aria-label={etiqueta} className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Link
          key={item.clave}
          href={item.href}
          aria-current={item.activo ? "true" : undefined}
          className={cn(
            "inline-flex min-h-10 items-center gap-1.5 rounded-pill border px-3.5 text-[13px] font-semibold transition-colors",
            item.activo
              ? "border-ex-action bg-ex-action text-ex-on-action"
              : item.aviso
                ? "border-[#F0D49B] dark:border-[#5C4720] bg-[#FFF8EB] dark:bg-[#2A2113] text-[#5C3D00] dark:text-[#F2D8A0] hover:border-[#E3BE6E] dark:hover:border-[#7A5E2A]"
                : "border-ex-border bg-ex-surface text-ex-text hover:border-ex-blue/40"
          )}
        >
          {item.label}
          {item.n !== undefined ? (
            <span className="font-medium opacity-70">{item.n}</span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

/** La barra de filtros: buscador, desplegables y chips, que bajan solos. */
export function BarraDeFiltros({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2.5">{children}</div>;
}

/** Arma un href cambiando un parámetro y conservando los demás. */
export function conParametro(
  base: string,
  actuales: Record<string, string | string[] | undefined>,
  clave: string,
  valor: string | null
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(actuales)) {
    if (k === clave || k === "page" || v === undefined) continue;
    params.set(k, Array.isArray(v) ? (v[0] ?? "") : v);
  }
  if (valor) params.set(clave, valor);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** Aviso ámbar de "hay algo para revisar". */
export function AvisoAmbar({ children, accion }: { children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-2xl border border-[#F6DDAE] dark:border-[#5C4720] bg-[#FFF8EB] dark:bg-[#2A2113] px-4 py-3">
      <span aria-hidden className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-[#FDEBC8] dark:bg-[#3A2C14] font-bold text-[#8A5A00] dark:text-[#F2C46D]">
        !
      </span>
      <div className="min-w-0 flex-[1_1_240px] text-[14px] text-[#5C3D00] dark:text-[#F2D8A0]">{children}</div>
      {accion}
    </div>
  );
}

/** Formatea una conversión: "15,4 %" o "—" si no hubo interacciones. */
export function pct(parte: number, total: number, locale: string): string {
  if (total === 0) return "—";
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format((parte / total) * 100)} %`;
}
