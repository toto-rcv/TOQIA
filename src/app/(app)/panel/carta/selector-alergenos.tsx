"use client";

import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { AlergenoIcono } from "@/components/landing/alergeno-icono";
import { ALERGENOS, alergenosGuardados } from "@/lib/alergenos";

/**
 * Los alérgenos de un plato: una casilla por cada uno de los 14 de la lista
 * fija, así que cada alérgeno se activa o no una sola vez.
 *
 * Van dentro de una sección plegable para que el formulario del producto no
 * sea eterno en el celular: cerrada en un producto nuevo, abierta si el
 * producto ya tiene alérgenos marcados. En el título se ve cuántos hay.
 *
 * Son casillas nativas (`<input type="checkbox" name="allergens">`) y el
 * formulario las envía como cualquier otro campo, también con la sección
 * cerrada: se manejan con teclado (Tab y Espacio), las lee un lector de
 * pantalla y no hace falta estado para enviarlas. El estado marcado se ve por
 * el borde, el fondo y una tilde, no solo por el color. El servidor vuelve a
 * validar los códigos contra la lista cerrada.
 */
export function SelectorAlergenos({ inicial }: { inicial?: string[] | null }) {
  const t = useTranslations("CartaAdmin");
  const tNombres = useTranslations("Alergenos");
  const marcados = new Set(alergenosGuardados(inicial));
  const [cuantos, setCuantos] = useState(marcados.size);

  function contar(e: FormEvent<HTMLDivElement>) {
    setCuantos(e.currentTarget.querySelectorAll('input[name="allergens"]:checked').length);
  }

  return (
    <details className="group rounded-control border border-ex-border" open={marcados.size > 0}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="text-[13px] font-medium text-ex-text">
          {t("alergenosTitulo")}{" "}
          <span className="text-ex-text-disabled">{t("opcional")}</span>
        </span>
        <span className="ml-auto text-[12px] text-ex-text-muted">
          {t("alergenosMarcados", { n: cuantos })}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-ex-text-muted transition-transform group-open:rotate-180"
        />
      </summary>

      <fieldset className="space-y-2 border-t border-ex-border-subtle px-3.5 pb-3.5 pt-3">
        <legend className="sr-only">{t("alergenosTitulo")}</legend>
        <p className="text-[12px] text-ex-text-muted">{t("alergenosAyuda")}</p>

        <div className="grid grid-cols-2 gap-1.5" onChange={contar}>
          {ALERGENOS.map((codigo) => (
            <label key={codigo} className="relative block cursor-pointer">
              <input
                type="checkbox"
                name="allergens"
                value={codigo}
                defaultChecked={marcados.has(codigo)}
                className="peer sr-only"
              />
              <span
                className="flex min-h-[44px] items-center gap-2.5 rounded-control border border-ex-border bg-ex-surface py-1.5 pl-2 pr-7 text-[13px] text-ex-text-secondary transition-colors
                           hover:border-ex-blue/40
                           peer-checked:border-ex-blue peer-checked:bg-ex-blue-wash peer-checked:font-semibold peer-checked:text-ex-text
                           peer-focus-visible:ring-2 peer-focus-visible:ring-ex-blue/50"
              >
                <AlergenoIcono codigo={codigo} className="size-7 shrink-0" />
                <span className="min-w-0 leading-tight">{tNombres(codigo)}</span>
              </span>
              <Check
                aria-hidden
                className="pointer-events-none absolute right-2.5 top-1/2 hidden size-4 -translate-y-1/2 text-ex-blue peer-checked:block"
              />
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
