"use client";

import * as React from "react";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

import { guardarTema, temaPreferido, type Tema } from "@/lib/tema";

function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "oscuro");
}

/**
 * No dibuja nada: aplica el tema del panel mientras el panel está montado.
 * Va una sola vez, en PanelShell.
 *
 * Al recargar, el script del layout ya puso la clase antes de pintar; esto la
 * vuelve a aplicar porque, al entrar al panel por navegación del lado del
 * cliente (desde el login, por ejemplo), ese script no corre. Al desmontarse
 * la saca: si desde el panel se pasa a la vista previa o a la landing, esas
 * páginas tienen que verse claras.
 */
export function TemaDelPanel() {
  React.useLayoutEffect(() => {
    aplicarTema(temaPreferido());
    return () => document.documentElement.classList.remove("dark");
  }, []);
  return null;
}

/**
 * Botón sol/luna, solo ícono, arriba a la derecha (junto al selector de
 * idioma, en PanelShell y en la barra superior del celular). Muestra el sol
 * cuando está oscuro (para pasar a claro) y la luna cuando está claro. Lee el
 * tema de la clase de <html>, que TemaDelPanel ya dejó puesta.
 */
export function ThemeToggle() {
  const t = useTranslations("Nav");
  // null hasta montar: en el servidor no se sabe el tema y el ícono tiene que
  // coincidir con lo que hidrata el cliente.
  const [tema, setTema] = React.useState<Tema | null>(null);

  React.useLayoutEffect(() => {
    setTema(document.documentElement.classList.contains("dark") ? "oscuro" : "claro");
  }, []);

  function alternar() {
    const nuevo: Tema = tema === "oscuro" ? "claro" : "oscuro";
    setTema(nuevo);
    guardarTema(nuevo);
    aplicarTema(nuevo);
  }

  const oscuro = tema === "oscuro";
  const etiqueta = oscuro ? t("modoClaro") : t("modoOscuro");
  const Icono = oscuro ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={tema === null}
      title={etiqueta}
      aria-label={etiqueta}
      className="grid size-10 shrink-0 place-items-center rounded-pill border border-ex-border bg-ex-surface
                 text-ex-text-secondary shadow-subtle transition-colors duration-150
                 hover:border-ex-blue/45 hover:text-ex-text
                 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ex-blue/25
                 disabled:opacity-60"
    >
      <Icono className="size-[18px]" aria-hidden />
    </button>
  );
}
