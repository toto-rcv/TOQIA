import { SelectorIdioma } from "@/components/landing/selector-idioma";
import { PanelNav, type NavItem } from "@/components/layout/panel-nav";
import { TemaDelPanel, ThemeToggle } from "@/components/layout/theme-toggle";
import { TimezoneLocator } from "@/components/layout/timezone-locator";

/**
 * Estructura común de los tres paneles internos.
 *
 * Tres formas según el ancho, no una sola comprimida:
 *
 *  - **Escritorio (≥1024px)**: barra lateral fija de 244px con las secciones
 *    en vertical. Es la forma que tolera crecer — cuando la etapa B agregue
 *    stock, distribuidores y comisiones, entran como ítems nuevos sin pelear
 *    por el ancho de una barra horizontal.
 *  - **Tablet (≥640px)**: la lateral se colapsa a íconos; el nombre de cada
 *    sección aparece al pasar el mouse.
 *  - **Celular**: barra inferior fija con las cinco secciones principales y
 *    el resto en un cajón. El pulgar llega a la parte de abajo de la
 *    pantalla; a la de arriba, no.
 */
export function PanelShell({
  title,
  badge,
  email,
  items,
  children,
  volverA,
}: {
  title: string;
  badge?: string;
  email: string;
  items: NavItem[];
  children: React.ReactNode;
  volverA?: string;
}) {
  return (
    <div className="ex-scope min-h-dvh bg-ex-black text-ex-text">
      {/* No dibuja nada: detecta el huso horario real de quien entró al
          panel (ver el comentario del componente) para que las fechas de
          escaneos se muestren en su hora. Va acá y no en el layout raíz
          porque ese layout también envuelve la landing y la carta públicas,
          donde no hay ningún motivo para pedirle ubicación a un cliente. */}
      <TimezoneLocator />

      {/* Modo oscuro: pone la clase `dark` en <html> mientras el panel está
          montado y la saca al salir. Va antes del PanelNav para que sus
          botones ya encuentren el tema aplicado. */}
      <TemaDelPanel />

      <PanelNav
        title={title}
        badge={badge}
        email={email}
        items={items}
        selectorIdioma={<SelectorIdioma volverA={volverA} tono="carta" align="right" />}
      />

      {/* Selector de idioma y botón sol/luna, siempre arriba a la derecha.
          En celular ya está en la barra superior del PanelNav, así que acá
          solo se muestran de tablet para arriba (el botón sol/luna también va ahí). */}
      <div className="fixed right-4 top-4 z-40 hidden items-center gap-2 sm:flex">
        <SelectorIdioma volverA={volverA} tono="carta" />
        <ThemeToggle />
      </div>

      {/* pl en escritorio deja lugar a la lateral fija; pb en celular, a la
          barra inferior, para que el último botón de la página no quede
          tapado. pt-16 deja espacio para el selector de idioma flotante. */}
      <div className="lg:pl-[244px] sm:pl-[68px]">
        <main className="mx-auto max-w-[1240px] px-4 pb-28 pt-4 sm:px-6 sm:pb-10 sm:pt-16">
          {children}
        </main>
      </div>
    </div>
  );
}

export type { NavItem };
