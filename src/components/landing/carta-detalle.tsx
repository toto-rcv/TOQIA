"use client";

import { ArrowLeft, BookOpen } from "lucide-react";
import * as React from "react";

import type { Alergeno } from "@/lib/alergenos";
import { cn } from "@/lib/utils";
import { AlergenoIcono } from "./alergeno-icono";
import { MenuIcon } from "./menu-icons";
import { Precio, type ColoresDePrecio } from "./precio";

/**
 * La vista de detalle de un plato: foto grande arriba, una hoja blanca con
 * nombre, precio, descripción y alérgenos, «También te puede gustar» y el
 * botón para volver a la carta.
 *
 * ── Cómo se abre y se cierra ──────────────────────────────────────────────
 * Es estado de historial, no una ruta nueva: abrir un plato hace
 * `history.pushState` con `?plato=<id>` en la misma URL de la carta. Así:
 *  - el botón o gesto «atrás» del celular cierra el detalle y deja la lista
 *    exactamente donde estaba (la lista no se desmonta nunca);
 *  - un enlace directo `…/carta?plato=12` abre el detalle de entrada (la
 *    página lo decide en el servidor y lo manda en `platoInicial`);
 *  - sin JavaScript, cada plato de la lista es un enlace normal a ese mismo
 *    `?plato=<id>` y el servidor dibuja el detalle abierto.
 * Los platos de «También te puede gustar» reemplazan la entrada en vez de
 * apilar otra, de modo que «atrás» siempre vuelve a la lista y no a un
 * plato intermedio.
 *
 * ── Accesibilidad ─────────────────────────────────────────────────────────
 * Es un `role="dialog"`: el fondo queda `inert` mientras está abierto (no se
 * llega con Tab ni con el lector de pantalla), el foco pasa al diálogo al abrir
 * y vuelve al plato tocado al cerrar, Escape cierra, y el scroll de la página
 * de abajo se bloquea.
 */

export type PlatoDetalle = {
  id: number;
  categoryId: number;
  categoriaNombre: string;
  categoriaIcon: string | null;
  name: string;
  description: string | null;
  /** El número ya formateado en el idioma del visitante, o null si no tiene precio. */
  precio: string | null;
  imageUrl: string | null;
  available: boolean;
  allergens: Alergeno[];
};

export type TextosDeDetalle = {
  /** Nombre accesible de la flecha del detalle. */
  volverALaCarta: string;
  tambienTeGusta: string;
  verTodaLaCarta: string;
  noDisponible: string;
  /** Nombre accesible de la lista de alérgenos ("Alérgenos"). */
  alergenos: string;
  nombres: Record<Alergeno, string>;
};

type Abrir = (id: number, origen: HTMLElement | null) => void;

const ContextoDeDetalle = React.createContext<Abrir | null>(null);

/** El plato de la lista, convertido en el enlace que abre su detalle. */
export function AbrirPlato({
  id,
  className,
  children,
}: {
  id: number;
  className?: string;
  children: React.ReactNode;
}) {
  const abrir = React.useContext(ContextoDeDetalle);

  return (
    <a
      href={`?plato=${id}`}
      className={className}
      onClick={(evento) => {
        // Un clic con Ctrl/Cmd/Mayús o con el botón del medio es del
        // navegador (abrir en pestaña nueva): ese sí navega al enlace.
        if (!abrir || evento.defaultPrevented || evento.button !== 0) return;
        if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        abrir(id, evento.currentTarget);
      }}
    >
      {children}
    </a>
  );
}

export function CartaInteractiva({
  platos,
  platoInicial,
  currency,
  colores,
  textos,
  fotoCabecera,
  logoUrl,
  nombre,
  selectorIdioma,
  children,
}: {
  platos: PlatoDetalle[];
  /** Id del plato cuyo detalle viene abierto en la URL (`?plato=`), ya validado. */
  platoInicial: number | null;
  currency: string;
  colores?: ColoresDePrecio;
  textos: TextosDeDetalle;
  /** Imagen de cabecera de la carta: respaldo de la foto de un plato sin foto. */
  fotoCabecera: string | null;
  logoUrl: string | null;
  nombre: string;
  /** El selector de idioma, dibujado en el servidor; sin él no hay selector. */
  selectorIdioma?: React.ReactNode;
  /** La carta (cabecera, pestañas y lista). */
  children: React.ReactNode;
}) {
  const porId = React.useMemo(() => new Map(platos.map((plato) => [plato.id, plato])), [platos]);

  // `n` cuenta las aperturas: abrir dos veces el mismo plato vuelve a sortear
  // «También te puede gustar».
  const [abierto, setAbierto] = React.useState<{ id: number; n: number } | null>(
    platoInicial !== null && porId.has(platoInicial) ? { id: platoInicial, n: 0 } : null
  );
  const [relacionados, setRelacionados] = React.useState<PlatoDetalle[]>([]);

  const aperturas = React.useRef(0);
  const origen = React.useRef<HTMLElement | null>(null);
  const dialogo = React.useRef<HTMLDivElement>(null);

  const idDeLaUrl = React.useCallback((): number | null => {
    const valor = new URL(window.location.href).searchParams.get("plato");
    if (!valor || !/^\d{1,9}$/.test(valor)) return null;
    const id = Number(valor);
    return porId.has(id) ? id : null;
  }, [porId]);

  const abrir = React.useCallback<Abrir>((id, desde) => {
    origen.current = desde;
    const url = new URL(window.location.href);
    url.searchParams.set("plato", String(id));
    window.history.pushState({ tqDetalle: true }, "", url);
    setAbierto({ id, n: ++aperturas.current });
  }, []);

  /** De un plato relacionado a otro: reemplaza la entrada, no apila otra. */
  const cambiarA = React.useCallback((id: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set("plato", String(id));
    // Se conserva la marca solo si la entrada la había puesto el propio
    // detalle (no si se llegó por un enlace directo): `cerrar` la usa para
    // saber si «atrás» devuelve a la lista.
    const propia = window.history.state?.tqDetalle === true;
    window.history.replaceState(propia ? { tqDetalle: true } : null, "", url);
    setAbierto({ id, n: ++aperturas.current });
  }, []);

  const cerrar = React.useCallback(() => {
    if (window.history.state?.tqDetalle === true) {
      // Lo abrió este mismo visitante desde la lista: la entrada anterior es
      // la lista, y `popstate` se encarga de cerrar.
      window.history.back();
      return;
    }
    // Enlace directo: no hay lista a la que volver «atrás». Se quita el
    // parámetro de la URL y se muestra la carta.
    const url = new URL(window.location.href);
    url.searchParams.delete("plato");
    window.history.replaceState(null, "", url);
    setAbierto(null);
  }, []);

  // «Atrás» y «adelante» del navegador o del gesto del celular.
  React.useEffect(() => {
    const alNavegar = () => {
      const id = idDeLaUrl();
      setAbierto(id === null ? null : { id, n: ++aperturas.current });
    };
    window.addEventListener("popstate", alNavegar);
    return () => window.removeEventListener("popstate", alNavegar);
  }, [idDeLaUrl]);

  // Escape cierra.
  React.useEffect(() => {
    if (!abierto) return;
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, cerrar]);

  // Mientras está abierto, la página de abajo no se desplaza.
  const hayDetalle = abierto !== null;
  React.useEffect(() => {
    if (!hayDetalle) return;
    const raiz = document.documentElement;
    const anterior = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => {
      raiz.style.overflow = anterior;
    };
  }, [hayDetalle]);

  // Al abrir (o cambiar de plato): foco al diálogo y arriba del todo. Al
  // cerrar, el foco vuelve al plato que se tocó.
  const abiertoId = abierto?.id;
  const abiertoN = abierto?.n;
  React.useEffect(() => {
    if (abiertoId === undefined) return;
    const caja = dialogo.current;
    caja?.scrollTo(0, 0);
    caja?.focus({ preventScroll: true });
  }, [abiertoId, abiertoN]);

  React.useEffect(() => {
    if (hayDetalle) return;
    const desde = origen.current;
    origen.current = null;
    if (desde?.isConnected) desde.focus({ preventScroll: true });
  }, [hayDetalle]);

  // «También te puede gustar»: hasta 3 platos de la MISMA categoría, al azar,
  // sin el plato abierto, sin repetidos y solo los que hoy se pueden pedir.
  // Se sortea acá, después de montar, y no al dibujar: con `Math.random` en el
  // render, el servidor y el navegador sortearían distinto y React avisaría
  // de un error de hidratación.
  React.useEffect(() => {
    if (abiertoId === undefined) {
      setRelacionados([]);
      return;
    }
    const actual = porId.get(abiertoId);
    if (!actual) return;
    const candidatos = platos.filter(
      (plato) =>
        plato.categoryId === actual.categoryId && plato.id !== actual.id && plato.available
    );
    for (let i = candidatos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]];
    }
    setRelacionados(candidatos.slice(0, 3));
  }, [abiertoId, abiertoN, platos, porId]);

  const plato = abierto ? porId.get(abierto.id) : undefined;

  return (
    <ContextoDeDetalle.Provider value={abrir}>
      {/* `inert`: con el detalle abierto, lo de abajo no recibe foco ni lo
          lee un lector de pantalla. */}
      <div inert={plato ? true : undefined}>{children}</div>

      {plato ? (
        <div
          ref={dialogo}
          role="dialog"
          aria-modal="true"
          aria-labelledby="plato-detalle-titulo"
          tabIndex={-1}
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-tq-night outline-none"
        >
          <div className="relative mx-auto min-h-full w-full max-w-[640px] bg-white sm:shadow-[0_0_60px_-20px_rgba(20,24,33,0.35)]">
            <Foto
              plato={plato}
              fotoCabecera={fotoCabecera}
              logoUrl={logoUrl}
              nombre={nombre}
              volver={textos.volverALaCarta}
              alVolver={cerrar}
              selectorIdioma={selectorIdioma}
            />

            <div className="relative -mt-6 rounded-t-[28px] bg-white px-5 pb-10 pt-6">
              <div className={"flex items-start justify-between gap-4 " + (plato.available ? "" : "opacity-70")}>
                <h2
                  id="plato-detalle-titulo"
                  className={cn(
                    "min-w-0 text-[22px] font-bold leading-tight text-tq-night-ink",
                    !plato.available && "line-through"
                  )}
                >
                  {plato.name}
                </h2>
                {plato.precio ? (
                  <Precio
                    texto={plato.precio}
                    currency={currency}
                    colores={colores}
                    className="shrink-0 pt-0.5 text-[20px] font-bold tabular-nums text-tq-champagne"
                  />
                ) : null}
              </div>

              {!plato.available ? (
                <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-tq-night-muted">
                  {textos.noDisponible}
                </p>
              ) : null}

              {plato.description ? (
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-tq-night-soft">
                  {plato.description}
                </p>
              ) : null}

              {/* Solo los alérgenos que tiene el plato, como etiquetas. */}
              {plato.allergens.length > 0 ? (
                <ul aria-label={textos.alergenos} className="mt-5 flex flex-wrap gap-2">
                  {plato.allergens.map((codigo) => (
                    <li
                      key={codigo}
                      className="inline-flex items-center gap-2 rounded-pill border border-tq-cream-border bg-tq-cream py-1 pl-1 pr-3.5 text-[13px] font-medium text-tq-night-ink"
                    >
                      <AlergenoIcono codigo={codigo} className="size-6 shrink-0" />
                      {textos.nombres[codigo]}
                    </li>
                  ))}
                </ul>
              ) : null}

              {relacionados.length > 0 ? (
                <section className="mt-6 border-t border-tq-night-line pt-5">
                  <h3 className="text-[17px] font-bold text-tq-night-ink">{textos.tambienTeGusta}</h3>
                  <ul className="mt-3 grid grid-cols-3 gap-3">
                    {relacionados.map((otro) => (
                      <li key={otro.id} className="min-w-0">
                        <button
                          type="button"
                          onClick={() => cambiarA(otro.id)}
                          className="block w-full rounded-2xl text-center transition-opacity active:opacity-70"
                        >
                          {otro.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={otro.imageUrl}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="aspect-square w-full rounded-2xl bg-tq-cream object-cover"
                            />
                          ) : (
                            <span className="grid aspect-square w-full place-items-center rounded-2xl bg-tq-blue-wash text-tq-blue">
                              <MenuIcon name={otro.categoriaIcon} className="size-7" />
                            </span>
                          )}
                          <span className="mt-1.5 line-clamp-2 block text-[13px] font-semibold leading-tight text-tq-night-ink">
                            {otro.name}
                          </span>
                          {otro.precio ? (
                            <Precio
                              texto={otro.precio}
                              currency={currency}
                              colores={colores}
                              className="mt-0.5 block text-[13.5px] font-semibold tabular-nums text-tq-champagne"
                            />
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <button
                type="button"
                onClick={cerrar}
                className="mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-tq-blue px-5 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-tq-blue-dark active:bg-tq-blue-dark"
              >
                <BookOpen className="size-5" aria-hidden />
                {textos.verTodaLaCarta}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ContextoDeDetalle.Provider>
  );
}

/**
 * La parte de arriba del detalle: la foto del plato a todo el ancho con la
 * flecha y el selector de idioma encima.
 *
 * Sin foto del plato no queda un hueco gris: se usa la imagen de cabecera de
 * la carta (si el local cargó una) o un fondo oscuro liso, con el logo del
 * local —o su nombre, si no tiene logo— en el centro.
 */
function Foto({
  plato,
  fotoCabecera,
  logoUrl,
  nombre,
  volver,
  alVolver,
  selectorIdioma,
}: {
  plato: PlatoDetalle;
  fotoCabecera: string | null;
  logoUrl: string | null;
  nombre: string;
  volver: string;
  alVolver: () => void;
  selectorIdioma?: React.ReactNode;
}) {
  const propia = plato.imageUrl;
  const imagen = propia ?? fotoCabecera;

  return (
    <div
      className={cn(
        "relative w-full",
        propia ? "aspect-[4/3] max-h-[56vh]" : "h-[220px]"
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#15171C] to-[#2A3140]"
      >
        {imagen ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagen} alt="" className="absolute inset-0 h-full w-full object-cover" />
            {!propia ? <div className="absolute inset-0 bg-black/35" /> : null}
          </>
        ) : null}
      </div>

      {/* Sin foto del plato, lo que identifica al local. */}
      {!propia ? (
        <div className="absolute inset-0 flex items-center justify-center px-16 pb-6">
          {logoUrl ? (
            <span className="rounded-[22px] bg-white/90 p-3 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={nombre} className="max-h-16 max-w-[200px] object-contain" />
            </span>
          ) : (
            <span className="text-balance text-center text-[22px] font-semibold uppercase leading-tight tracking-[0.08em] text-white">
              {nombre}
            </span>
          )}
        </div>
      ) : null}

      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4">
        <button
          type="button"
          onClick={alVolver}
          aria-label={volver}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-tq-night-ink shadow-[0_2px_10px_rgba(20,24,33,0.25)] transition-colors hover:bg-white"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        {selectorIdioma}
      </div>
    </div>
  );
}
