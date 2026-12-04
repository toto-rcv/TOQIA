"use client";

import * as React from "react";

/**
 * Las categorías de la carta como pestañas fijas arriba.
 *
 * Es lo único de la carta que necesita JavaScript: marcar la pestaña de la
 * categoría que se está leyendo y llevar suavemente a la sección al tocar una.
 * Cada pestaña es un enlace a `#cat-<id>`, así que sin JavaScript sigue
 * funcionando como un ancla normal.
 *
 * La barra queda pegada arriba al hacer scroll y se desliza en horizontal
 * cuando hay más categorías de las que entran en la pantalla.
 */

/** Cuánto antes del borde de la barra se considera que "ya se está leyendo" una sección. */
const MARGEN = 24;

export function CartaPestanas({
  categorias,
  etiqueta,
}: {
  categorias: Array<{ id: number; nombre: string }>;
  /** Nombre accesible de la barra ("Categorías"), ya traducido. */
  etiqueta: string;
}) {
  const [activa, setActiva] = React.useState<number | null>(categorias[0]?.id ?? null);
  const barra = React.useRef<HTMLElement>(null);
  const lista = React.useRef<HTMLUListElement>(null);
  // Mientras dura el desplazamiento provocado por un toque, el scroll no
  // reasigna la pestaña activa (si no, parpadearía pasando por las del medio).
  const fijadaHasta = React.useRef(0);
  const activaRef = React.useRef(activa);

  // Deja a la vista la pestaña activa dentro de la barra, sin mover la página.
  const mostrarPestana = React.useCallback((id: number) => {
    const contenedor = lista.current;
    const pestana = contenedor?.querySelector<HTMLElement>(`[data-cat="${id}"]`);
    if (!contenedor || !pestana) return;
    const izquierda = pestana.offsetLeft - (contenedor.clientWidth - pestana.offsetWidth) / 2;
    contenedor.scrollTo({ left: Math.max(0, izquierda), behavior: "smooth" });
  }, []);

  React.useEffect(() => {
    let pendiente = false;

    const calcular = () => {
      pendiente = false;
      if (Date.now() < fijadaHasta.current) return;

      const tope = (barra.current?.getBoundingClientRect().bottom ?? 0) + MARGEN;
      let elegida = categorias[0]?.id ?? null;
      for (const categoria of categorias) {
        const seccion = document.getElementById(`cat-${categoria.id}`);
        if (seccion && seccion.getBoundingClientRect().top <= tope) elegida = categoria.id;
      }
      // Al llegar al final de la página la última sección puede ser tan corta
      // que nunca alcance el tope: se da por leída.
      const alFinal =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (alFinal) elegida = categorias[categorias.length - 1]?.id ?? elegida;

      if (elegida !== null && elegida !== activaRef.current) {
        activaRef.current = elegida;
        setActiva(elegida);
        mostrarPestana(elegida);
      }
    };

    const alScroll = () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(calcular);
    };

    calcular();
    window.addEventListener("scroll", alScroll, { passive: true });
    window.addEventListener("resize", alScroll);
    return () => {
      window.removeEventListener("scroll", alScroll);
      window.removeEventListener("resize", alScroll);
    };
  }, [categorias, mostrarPestana]);

  function ir(evento: React.MouseEvent<HTMLAnchorElement>, id: number) {
    const seccion = document.getElementById(`cat-${id}`);
    if (!seccion) return; // sin sección, que actúe el ancla
    evento.preventDefault();

    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fijadaHasta.current = Date.now() + (sinMovimiento ? 0 : 700);
    activaRef.current = id;
    setActiva(id);
    mostrarPestana(id);
    seccion.scrollIntoView({ behavior: sinMovimiento ? "auto" : "smooth", block: "start" });
  }

  return (
    <nav
      ref={barra}
      aria-label={etiqueta}
      className="sticky top-0 z-30 border-b border-tq-cream-border bg-tq-night/95 backdrop-blur"
    >
      <ul
        ref={lista}
        className="mx-auto flex max-w-[760px] gap-2 overflow-x-auto px-5 py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categorias.map((categoria) => {
          const esActiva = categoria.id === activa;
          return (
            <li key={categoria.id} className="shrink-0">
              <a
                href={`#cat-${categoria.id}`}
                data-cat={categoria.id}
                aria-current={esActiva ? "true" : undefined}
                onClick={(evento) => ir(evento, categoria.id)}
                className={
                  "flex min-h-[40px] items-center rounded-pill border px-4 text-[14px] font-semibold transition-colors " +
                  (esActiva
                    ? "border-tq-blue bg-tq-blue text-white"
                    : "border-tq-cream-border bg-white text-tq-night-ink hover:bg-tq-blue-wash")
                }
              >
                {categoria.nombre}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
