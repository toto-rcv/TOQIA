import { and, asc, desc, eq, gte, inArray, isNotNull, lte, sql, type SQL } from "drizzle-orm";

import { accounts, bracelets, db, locations, scanEvents, scans, waiters } from "@/db";
import {
  buildPaged,
  offsetOf,
  type PageParams,
  type Paged,
} from "@/lib/pagination";

export type ScanFilters = {
  /** Siempre lo impone el servidor a partir de la sesión, nunca la URL. */
  accountId?: number;
  locationId?: number;
  braceletId?: number;
  waiterId?: number;
  /** Solo los escaneos que terminaron en la reseña. */
  onlyConverted?: boolean;
  /** Solo las interacciones en las que el cliente hizo esto (`scan_events.kind`). */
  action?: string;
  /** Solo las que se vieron en este idioma. */
  locale?: string;
  /** Inclusive, en UTC. */
  from?: Date;
  /** Inclusive, en UTC. */
  to?: Date;
};

export type ScanRow = {
  id: number;
  scannedAt: Date;
  reviewClickedAt: Date | null;
  braceletCode: string;
  braceletLabel: string | null;
  locationName: string;
  accountName: string;
  waiterName: string | null;
  userAgent: string | null;
  ipHash: string | null;
  /** Idioma en que vio la página. Nulo en las anteriores a que se registrara. */
  locale: string | null;
  /** Qué tocó después de abrirla, en el orden en que lo hizo. */
  acciones: string[];
};

function buildWhere(filters: ScanFilters): SQL | undefined {
  const condiciones: SQL[] = [];

  if (filters.accountId) condiciones.push(eq(scans.accountId, filters.accountId));
  if (filters.locationId) condiciones.push(eq(scans.locationId, filters.locationId));
  if (filters.braceletId) condiciones.push(eq(scans.braceletId, filters.braceletId));
  if (filters.waiterId) condiciones.push(eq(scans.waiterId, filters.waiterId));
  if (filters.onlyConverted) condiciones.push(isNotNull(scans.reviewClickedAt));
  if (filters.from) condiciones.push(gte(scans.scannedAt, filters.from));
  if (filters.to) condiciones.push(lte(scans.scannedAt, filters.to));
  if (filters.locale) condiciones.push(eq(scans.locale, filters.locale));
  if (filters.action) {
    condiciones.push(
      sql`EXISTS (SELECT 1 FROM ${scanEvents} WHERE ${scanEvents.scanId} = ${scans.id} AND ${scanEvents.kind} = ${filters.action})`
    );
  }

  if (condiciones.length === 0) return undefined;
  return and(...condiciones);
}

const SELECCION = {
  id: scans.id,
  scannedAt: scans.scannedAt,
  reviewClickedAt: scans.reviewClickedAt,
  braceletCode: bracelets.code,
  braceletLabel: bracelets.label,
  locationName: locations.name,
  accountName: accounts.name,
  waiterName: waiters.name,
  userAgent: scans.userAgent,
  ipHash: scans.ipHash,
  locale: scans.locale,
};

/**
 * Le agrega a cada interacción lo que tocó después de abrir la página.
 * Una consulta para toda la página de resultados, no una por fila. Si la base
 * todavía no tiene la tabla de eventos, las filas salen sin acciones.
 */
async function conAcciones<T extends { id: number }>(
  filas: T[]
): Promise<Array<T & { acciones: string[] }>> {
  const porInteraccion = new Map<number, string[]>();

  if (filas.length > 0) {
    try {
      const eventos = await db
        .select({ scanId: scanEvents.scanId, kind: scanEvents.kind })
        .from(scanEvents)
        .where(
          inArray(
            scanEvents.scanId,
            filas.map((fila) => fila.id)
          )
        )
        .orderBy(asc(scanEvents.createdAt), asc(scanEvents.id));

      for (const evento of eventos) {
        const lista = porInteraccion.get(evento.scanId) ?? [];
        // Dos cambios de idioma en la misma visita se muestran una vez.
        if (!lista.includes(evento.kind)) lista.push(evento.kind);
        porInteraccion.set(evento.scanId, lista);
      }
    } catch (error) {
      console.error("[scans] no se pudieron leer los eventos", error);
    }
  }

  return filas.map((fila) => ({ ...fila, acciones: porInteraccion.get(fila.id) ?? [] }));
}

/**
 * Una página de escaneos.
 *
 * Es la tabla que más crece de todas: un local con veinte pulseras genera
 * miles de filas por mes. El LIMIT es obligatorio, no una optimización.
 */
export async function listScans(
  filters: ScanFilters,
  pagination: PageParams
): Promise<Paged<ScanRow>> {
  const where = buildWhere(filters);

  const [filas, totales] = await Promise.all([
    db
      .select(SELECCION)
      .from(scans)
      .innerJoin(bracelets, eq(scans.braceletId, bracelets.id))
      .innerJoin(locations, eq(scans.locationId, locations.id))
      .innerJoin(accounts, eq(scans.accountId, accounts.id))
      .leftJoin(waiters, eq(scans.waiterId, waiters.id))
      .where(where)
      .orderBy(desc(scans.scannedAt), desc(scans.id))
      .limit(pagination.limit)
      .offset(offsetOf(pagination)),
    db
      .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
      .from(scans)
      .where(where),
  ]);

  const data = await conAcciones(
    filas.map((fila) => ({
      ...fila,
      waiterName: fila.waiterName ?? null,
    }))
  );

  return buildPaged(data, totales[0]?.total ?? 0, pagination);
}

/**
 * Misma consulta sin paginar, para el export CSV.
 * Tiene un tope duro para que nadie se lleve puesto el servidor pidiendo un
 * CSV de millones de filas.
 */
export async function listScansForExport(
  filters: ScanFilters,
  limit = 50_000
): Promise<ScanRow[]> {
  const filas = await db
    .select(SELECCION)
    .from(scans)
    .innerJoin(bracelets, eq(scans.braceletId, bracelets.id))
    .innerJoin(locations, eq(scans.locationId, locations.id))
    .innerJoin(accounts, eq(scans.accountId, accounts.id))
    .leftJoin(waiters, eq(scans.waiterId, waiters.id))
    .where(buildWhere(filters))
    .orderBy(desc(scans.scannedAt), desc(scans.id))
    .limit(limit);

  // Las acciones se piden de a tandas: un IN con cincuenta mil ids no entra
  // en un solo paquete de MySQL.
  const base = filas.map((fila) => ({ ...fila, waiterName: fila.waiterName ?? null }));
  const salida: ScanRow[] = [];
  for (let i = 0; i < base.length; i += 2000) {
    salida.push(...(await conAcciones(base.slice(i, i + 2000))));
  }
  return salida;
}
