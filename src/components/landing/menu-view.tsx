import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";

import { ALERGENOS, alergenosGuardados, type Alergeno } from "@/lib/alergenos";
import type { MenuCategoryRow, MenuItemRow } from "@/db/queries/menu";
import { AbrirPlato, CartaInteractiva, type PlatoDetalle } from "./carta-detalle";
import { CartaPestanas } from "./carta-pestanas";
import { MenuIcon } from "./menu-icons";
import type { LandingData } from "./landing-view";
import { formatNumber, Precio, type ColoresDePrecio } from "./precio";
import { RastreoDeEventos } from "./rastreo-de-eventos";
import { SelectorIdioma } from "./selector-idioma";

export type { ColoresDePrecio } from "./precio";

/**
 * La carta del local, tal como la ve el cliente.
 *
 * De arriba abajo:
 *
 *  1. **Cabecera compacta**: la imagen del local de fondo (opcional), que se
 *     desvanece hacia el fondo de la página, con el logo y, en las esquinas,
 *     la flecha de volver y el selector de idioma. No repite el nombre ni la
 *     frase: el logo ya dice quién es.
 *  2. **Pestañas de categorías**, pegadas arriba al hacer scroll y deslizables
 *     en horizontal. Tocar una lleva a su sección.
 *  3. **Una sección por categoría**: título y, debajo, una tarjeta con los
 *     platos — foto a la izquierda, nombre en negrita, descripción y el precio
 *     a la derecha. Tocar un plato abre su detalle (ver `carta-detalle.tsx`).
 *
 * La lista es un componente de servidor. Lo único que viaja como JavaScript al
 * celular son las pestañas, el detalle de plato y el registro de eventos.
 *
 * Los colores del precio los elige el local (ver `lib/color.ts`): llegan ya
 * validados como `#RRGGBB` y se aplican con `style`, nunca armando CSS con
 * texto. Sin color elegido el precio conserva el de siempre.
 */
export async function MenuView({
  landing,
  categories,
  currency,
  colores,
  platoInicial = null,
  backHref,
  /** A dónde vuelve el selector de idioma. Sin esto no se dibuja. */
  volverA,
  /** Registrar los cambios de idioma de la carta real (no en la vista previa). */
  rastrear = false,
}: {
  landing: LandingData;
  categories: MenuCategoryRow[];
  currency: string;
  /** Colores ya validados (`#RRGGBB`) o `undefined` para el de siempre. */
  colores?: ColoresDePrecio;
  /** Id del plato cuyo detalle viene abierto por la URL (`?plato=`). */
  platoInicial?: number | null;
  /** A dónde vuelve el botón de atrás: siempre la página de esa pulsera. */
  backHref: string;
  volverA?: string;
  rastrear?: boolean;
}) {
  const [idioma, t, tAlergenos] = await Promise.all([
    getLocale(),
    getTranslations("Carta"),
    getTranslations("Alergenos"),
  ]);

  const nombre = landing.displayName?.trim() || landing.name;

  // Una categoría sin platos visibles no aporta nada y deja un título huérfano.
  const conPlatos = categories.filter((categoria) => categoria.items.length > 0);

  // Lo que necesita el detalle de cada plato, ya formateado en el idioma del
  // visitante: el navegador no vuelve a calcular nada.
  const platos: PlatoDetalle[] = conPlatos.flatMap((categoria) =>
    categoria.items.map((plato) => ({
      id: plato.id,
      categoryId: categoria.id,
      categoriaNombre: categoria.name,
      categoriaIcon: categoria.icon,
      name: plato.name,
      description: plato.description,
      precio: plato.price ? formatNumber(plato.price, idioma, currency) : null,
      imageUrl: plato.imageUrl,
      available: plato.available,
      // Solo códigos de la lista cerrada, en su orden.
      allergens: alergenosGuardados(plato.allergens),
    }))
  );

  // El id de la URL solo vale si es de un plato que esta carta muestra.
  const inicial =
    platoInicial !== null && platos.some((plato) => plato.id === platoInicial)
      ? platoInicial
      : null;

  return (
    <main className="tq-menu-page" lang={idioma}>
      {rastrear ? <RastreoDeEventos token={null} /> : null}

      <CartaInteractiva
        platos={platos}
        platoInicial={inicial}
        currency={currency}
        colores={colores}
        fotoCabecera={landing.menuHeaderImageUrl}
        logoUrl={landing.logoUrl}
        nombre={nombre}
        // Sin `volverA`, el selector vuelve a la URL en la que está: así,
        // cambiar de idioma con un detalle abierto no lo cierra.
        selectorIdioma={volverA ? <SelectorIdioma tono="carta" /> : undefined}
        textos={{
          volverALaCarta: t("volverALaCarta"),
          tambienTeGusta: t("tambienTeGusta"),
          verTodaLaCarta: t("verTodaLaCarta"),
          noDisponible: t("noDisponible"),
          alergenos: t("alergenos"),
          nombres: Object.fromEntries(
            ALERGENOS.map((codigo) => [codigo, tAlergenos(codigo)])
          ) as Record<Alergeno, string>,
        }}
      >
        <Cabecera
          landing={landing}
          nombre={nombre}
          backHref={backHref}
          volver={t("volver")}
          volverA={volverA}
        />

        {/* Con una sola categoría las pestañas no sirven de nada. */}
        {conPlatos.length > 1 ? (
          <CartaPestanas
            etiqueta={t("categorias")}
            categorias={conPlatos.map((categoria) => ({
              id: categoria.id,
              nombre: categoria.name,
            }))}
          />
        ) : null}

        <div className="mx-auto w-full max-w-[760px] px-4 pb-12 pt-5 lg:pb-16">
          {conPlatos.length === 0 ? (
            <p className="py-16 text-center text-[14px] font-medium text-tq-night-muted">
              {t("vacia")}
            </p>
          ) : (
            <div className="space-y-7">
              {conPlatos.map((categoria) => (
                <Categoria
                  key={categoria.id}
                  categoria={categoria}
                  currency={currency}
                  colores={colores}
                  idioma={idioma}
                  textoNoDisponible={t("noDisponible")}
                />
              ))}
            </div>
          )}

          <p className="mt-12 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-tq-night-muted">
            Powered by <span className="text-tq-champagne">Toqia</span>
          </p>
        </div>
      </CartaInteractiva>
    </main>
  );
}

/* ── Cabecera ─────────────────────────────────────────────────────────────── */

/**
 * La imagen del local de fondo, que se desvanece hacia el color de la página:
 * una máscara de degradado (`mask-image`) la vuelve transparente de a poco
 * hacia abajo, sin corte duro ni velo. Funciona con cualquier foto, y las
 * pestañas de abajo quedan sobre el fondo limpio. Sin imagen no hay nada que
 * desvanecer: queda una cabecera corta sobre el mismo fondo.
 *
 * Como el fondo es claro, los controles (flecha y selector de idioma) son
 * píldoras blancas que se leen sobre la foto y también sin ella.
 *
 * El logo va en una tarjeta blanca semitransparente: los logos se dibujan
 * pensando en fondo claro y así se leen con cualquier foto detrás. No se
 * repite el nombre del local en texto (el `<h1>` queda solo para lectores de
 * pantalla). Un local sin logo no queda con la cabecera vacía: en su lugar va
 * el nombre, en la misma tarjeta.
 *
 * El recorte (`overflow-hidden`) va solo en la capa de la imagen: el
 * desplegable de idiomas nace acá dentro y se abre más abajo del borde. Por lo
 * mismo la cabecera va por encima de las pestañas fijas (z-40 contra z-30).
 */
function Cabecera({
  landing,
  nombre,
  backHref,
  volver,
  volverA,
}: {
  landing: LandingData;
  nombre: string;
  backHref: string;
  /** El texto del botón de atrás, ya traducido. */
  volver: string;
  volverA?: string;
}) {
  const foto = landing.menuHeaderImageUrl;

  return (
    <header className="relative z-40">
      {foto ? (
        <div
          aria-hidden
          className="absolute inset-0 overflow-hidden [-webkit-mask-image:linear-gradient(to_bottom,#000_40%,transparent_100%)] [mask-image:linear-gradient(to_bottom,#000_40%,transparent_100%)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      ) : null}

      <div
        className={
          "relative mx-auto flex w-full max-w-[760px] flex-col px-4 pb-5 pt-4 " +
          (foto ? "min-h-[260px] md:min-h-[300px]" : "min-h-[150px]")
        }
      >
        <div className="flex items-start justify-between gap-3">
          <Link
            href={backHref}
            aria-label={volver}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-tq-night-ink shadow-[0_2px_10px_rgba(20,24,33,0.22)] transition-colors hover:bg-white"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>

          {volverA ? <SelectorIdioma volverA={volverA} tono="carta" /> : null}
        </div>

        <div className="mt-auto flex justify-center pt-5">
          {landing.logoUrl ? (
            <>
              <h1 className="sr-only">{nombre}</h1>
              <span className="rounded-[22px] bg-white/90 p-3 shadow-[0_14px_30px_-14px_rgba(20,24,33,0.45)]">
                {/* Logo remoto y distinto por local: un <img> plano evita tener
                    que declarar cada dominio en la configuración de next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={landing.logoUrl} alt="" className="max-h-[72px] max-w-[220px] object-contain" />
              </span>
            </>
          ) : (
            <h1 className="max-w-full text-balance rounded-[22px] bg-white/90 px-5 py-3 text-center text-[20px] font-semibold uppercase leading-tight tracking-[0.08em] text-tq-night-ink shadow-[0_14px_30px_-14px_rgba(20,24,33,0.45)] md:text-[24px]">
              {nombre}
            </h1>
          )}
        </div>
      </div>
    </header>
  );
}

/* ── Categoría ────────────────────────────────────────────────────────────── */

function Categoria({
  categoria,
  currency,
  colores,
  idioma,
  textoNoDisponible,
}: {
  categoria: MenuCategoryRow;
  currency: string;
  colores?: ColoresDePrecio;
  idioma: string;
  textoNoDisponible: string;
}) {
  return (
    // El margen de arriba deja libre la barra de pestañas fija al saltar acá.
    <section id={`cat-${categoria.id}`} className="scroll-mt-[68px]">
      <div className="flex items-center gap-3 px-1">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tq-blue-wash text-tq-blue">
          <MenuIcon name={categoria.icon} className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="tq-cat-title">{categoria.name}</h2>
          {categoria.description ? (
            <p className="mt-0.5 text-[13px] leading-snug text-tq-night-soft">
              {categoria.description}
            </p>
          ) : null}
        </div>
      </div>

      <ul className="mt-3 divide-y divide-tq-night-line overflow-hidden rounded-[20px] border border-tq-cream-border bg-white shadow-[0_1px_2px_rgba(20,24,33,0.04),0_14px_30px_-24px_rgba(20,24,33,0.25)]">
        {categoria.items.map((plato) => (
          <li key={plato.id}>
            <Plato
              plato={plato}
              currency={currency}
              colores={colores}
              idioma={idioma}
              textoNoDisponible={textoNoDisponible}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Plato ────────────────────────────────────────────────────────────────── */

/**
 * Foto a la izquierda (si el plato la tiene), nombre y descripción en el
 * centro, precio a la derecha. Sin foto no se dibuja un hueco: el texto ocupa
 * el ancho y la tarjeta se lee igual. Toda la fila es el enlace que abre el
 * detalle. Los alérgenos no salen acá: solo en el detalle.
 */
function Plato({
  plato,
  currency,
  colores,
  idioma,
  textoNoDisponible,
}: {
  plato: MenuItemRow;
  currency: string;
  colores?: ColoresDePrecio;
  idioma: string;
  textoNoDisponible: string;
}) {
  return (
    <AbrirPlato
      id={plato.id}
      className={
        "flex items-start gap-3.5 px-4 py-3.5 outline-none transition-colors hover:bg-tq-cream/50 focus-visible:bg-tq-blue-wash active:bg-tq-cream " +
        (plato.available ? "" : "opacity-55")
      }
    >
      {plato.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={plato.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-[76px] shrink-0 rounded-[14px] bg-tq-cream object-cover"
        />
      ) : null}

      <div className="min-w-0 flex-1">
        <h3 className={"tq-dish-name font-bold " + (plato.available ? "" : "line-through")}>
          {plato.name}
        </h3>

        {plato.description ? <p className="tq-dish-desc">{plato.description}</p> : null}

        {!plato.available ? (
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-tq-night-muted">
            {textoNoDisponible}
          </p>
        ) : null}
      </div>

      {/* Sin precio no se dibuja nada: mejor un renglón sin número que un
          hueco vacío que parece un error de carga. */}
      {plato.price ? (
        <Precio texto={formatNumber(plato.price, idioma, currency)} currency={currency} colores={colores} />
      ) : null}
    </AbrirPlato>
  );
}
