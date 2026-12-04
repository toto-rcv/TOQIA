import { Languages } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import { listLocations } from "@/db/queries/locations";
import { getMenu } from "@/db/queries/menu";
import { requireRestaurantUser } from "@/lib/session";
import { LocationPicker } from "../configuracion/location-picker";
import { MenuEditor, NewCategoryDialog } from "./menu-editor";
import { MenuHeaderCard } from "./menu-header-card";
import { PriceColorCard } from "./price-color-card";
import { db, locations as locationsTable } from "@/db";
import { eq } from "drizzle-orm";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("CartaAdmin");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

import { getTranslations } from "next-intl/server";

export default async function CartaPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ local?: string }>;
}) {
  const [user, t] = await Promise.all([
    requireRestaurantUser(),
    getTranslations("CartaAdmin"),
  ]);
  const { local } = await searchParams;

  const misLocales = await listLocations({ accountId: user.accountId });

  if (misLocales.length === 0) {
    return (
      <>
        <PageHeader title={t("titulo")} />
        <Card>
          <EmptyState>
            {t("sinLocales")}
          </EmptyState>
        </Card>
      </>
    );
  }

  // El id del filtro tiene que ser de esta cuenta; si no, se cae al primero.
  const pedido = local ? Number.parseInt(local, 10) : NaN;
  const elegido = misLocales.find((item) => item.id === pedido) ?? misLocales[0];

  const [categorias, filas] = await Promise.all([
    getMenu(elegido.id),
    db
      .select({
        currency: locationsTable.currency,
        priceColor: locationsTable.priceColor,
        currencyColor: locationsTable.currencyColor,
        menuHeaderImageUrl: locationsTable.menuHeaderImageUrl,
      })
      .from(locationsTable)
      .where(eq(locationsTable.id, elegido.id))
      .limit(1),
  ]);

  const currency = filas[0]?.currency ?? "€";
  const cabecera = filas[0]?.menuHeaderImageUrl ?? null;

  const platos = categorias.reduce(
    (total, categoria) => total + categoria.items.length,
    0
  );

  const catLabel = categorias.length === 1 ? t("categoriaSingular") : t("categoriaPlural");
  const platoLabel = platos === 1 ? t("platoSingular") : t("platoPlural");

  return (
    <>
      <PageHeader
        title={t("titulo")}
        subtitle={
          platos === 0
            ? t("subtituloVacia")
            : t("subtituloResumen", {
                categorias: categorias.length,
                catLabel,
                productos: platos,
                productoLabel: platoLabel,
              })
        }
      >
        {categorias.length > 0 ? <NewCategoryDialog locationId={elegido.id} /> : null}
      </PageHeader>

      {misLocales.length > 1 ? (
        <LocationPicker
          locations={misLocales.map((item) => ({ id: item.id, name: item.name }))}
          current={elegido.id}
          basePath="/panel/carta"
        />
      ) : null}

      {/* Cómo funciona la traducción, a la vista de quien carga la carta: es
          donde se decide qué palabra no tiene que traducirse. */}
      <div className="mb-4 flex items-start gap-3 rounded-card border border-[#D3F0F5] dark:border-ex-border bg-ex-surface px-4 py-3.5 shadow-subtle">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ex-blue-wash text-ex-blue">
          <Languages className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-ex-text">{t("traduccionTitulo")}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ex-text-secondary">
            {t.rich("traduccionAyuda", {
              code: (trozo) => (
                <code className="rounded-[5px] bg-ex-navy px-1.5 py-px font-mono text-[12px] text-ex-text">
                  {trozo}
                </code>
              ),
            })}
          </p>
        </div>
      </div>

      <MenuHeaderCard
        key={`cabecera-${elegido.id}`}
        locationId={elegido.id}
        actual={cabecera}
      />

      <PriceColorCard
        key={`colores-${elegido.id}`}
        locationId={elegido.id}
        currency={currency}
        priceColor={filas[0]?.priceColor ?? null}
        currencyColor={filas[0]?.currencyColor ?? null}
      />

      <MenuEditor
        key={elegido.id}
        locationId={elegido.id}
        currency={currency}
        categories={categorias}
      />
    </>
  );
}
