"use client";

import { Check, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  COLOR_PRECIO_POR_DEFECTO,
  CONTRASTE_MINIMO_AVISO,
  FONDO_TARJETA_CARTA,
  contraste,
  leerColorHex,
} from "@/lib/color";
import { partesDeMonto } from "@/lib/moneda";
import { cn } from "@/lib/utils";
import { updatePriceColors } from "./actions";

/**
 * El color de los precios de la carta pública: uno para los números y otro,
 * opcional, para el símbolo de moneda (por defecto sigue al de los números).
 *
 * Va en su propio formulario, como la imagen de cabecera: es un ajuste del
 * local, no de un plato, y no tiene por qué obligar a guardar nada más.
 *
 * El texto que se envía es siempre el del campo hexadecimal; el selector de
 * color solo lo rellena. El servidor vuelve a validarlo (`#RRGGBB` estricto),
 * esto es solo comodidad y vista previa.
 */
export function PriceColorCard({
  locationId,
  currency,
  priceColor,
  currencyColor,
}: {
  locationId: number;
  currency: string;
  priceColor: string | null;
  currencyColor: string | null;
}) {
  const t = useTranslations("CartaAdmin");
  const ejemplo = partesDeMonto(12.5, currency);

  const [numeros, setNumeros] = React.useState(priceColor ?? "");
  const [simboloIgual, setSimboloIgual] = React.useState(!currencyColor);
  const [simbolo, setSimbolo] = React.useState(currencyColor ?? "");

  const [error, setError] = React.useState<string | null>(null);
  const [guardado, setGuardado] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!guardado) return;
    const timeout = setTimeout(() => setGuardado(false), 2500);
    return () => clearTimeout(timeout);
  }, [guardado]);

  // Lo que se ve en la vista previa: un campo a medio escribir (o inválido)
  // cae al color anterior en vez de dejar la vista previa rota.
  const efectivoNumeros = colorValido(numeros) ?? COLOR_PRECIO_POR_DEFECTO;
  const efectivoSimbolo = simboloIgual
    ? efectivoNumeros
    : (colorValido(simbolo) ?? efectivoNumeros);

  const pocoContraste =
    contraste(efectivoNumeros, FONDO_TARJETA_CARTA) < CONTRASTE_MINIMO_AVISO ||
    contraste(efectivoSimbolo, FONDO_TARJETA_CARTA) < CONTRASTE_MINIMO_AVISO;

  function restablecer() {
    setNumeros("");
    setSimbolo("");
    setSimboloIgual(true);
    setError(null);
    setGuardado(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    setGuardado(false);

    startTransition(async () => {
      const resultado = await updatePriceColors(formData);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setGuardado(true);
    });
  }

  return (
    <Card className="mb-4">
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <input type="hidden" name="locationId" value={locationId} />
        <input type="hidden" name="currencyColorSame" value={simboloIgual ? "1" : "0"} />

        <div>
          <h2 className="text-[15px] font-semibold text-ex-text">{t("colorTitulo")}</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ex-text-secondary">
            {t("colorDesc")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoColor
            id="color-numeros"
            name="priceColor"
            label={t("colorNumeros")}
            ayuda={t("colorHexAyuda")}
            elegir={t("colorElegir")}
            valor={numeros}
            alCambiar={setNumeros}
            porDefecto={COLOR_PRECIO_POR_DEFECTO}
          />

          <div className="space-y-2">
            {simboloIgual ? null : (
              <CampoColor
                id="color-simbolo"
                name="currencyColor"
                label={t("colorSimbolo")}
                ayuda={t("colorHexAyuda")}
                elegir={t("colorElegir")}
                valor={simbolo}
                alCambiar={setSimbolo}
                porDefecto={efectivoNumeros}
              />
            )}
            {/* El casillero va debajo del campo cuando hay uno, y solo cuando el
                símbolo sigue a los números ocupa el lugar del campo. */}
            <label
              className={cn(
                "flex cursor-pointer items-center gap-2 text-[13px] text-ex-text-secondary",
                simboloIgual && "sm:mt-[26px]"
              )}
            >
              <input
                type="checkbox"
                checked={simboloIgual}
                onChange={(event) => setSimboloIgual(event.target.checked)}
                className="size-4 accent-ex-blue"
              />
              {t("colorSimboloIgual")}
            </label>
          </div>
        </div>

        {/* Vista previa sobre el fondo real de la tarjeta de la carta pública
            (blanco), no sobre el del panel, que puede estar en modo oscuro. */}
        <div>
          <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-ex-text-muted">
            {t("colorVistaPrevia")}
          </p>
          <div
            className="flex items-baseline justify-end rounded-control border border-[#ECE7DF] px-4 py-3 text-[15.5px] font-semibold tabular-nums"
            style={{ backgroundColor: FONDO_TARJETA_CARTA }}
          >
            {/* Con la misma regla que la carta: "$12,50" o "12,50 €". */}
            {ejemplo.simboloAntes ? (
              <span style={{ color: efectivoSimbolo }}>{ejemplo.simbolo}</span>
            ) : null}
            <span style={{ color: efectivoNumeros }}>{ejemplo.numero}</span>
            {ejemplo.simboloAntes ? null : (
              <span style={{ color: efectivoSimbolo }}>&nbsp;{ejemplo.simbolo}</span>
            )}
          </div>
        </div>

        {pocoContraste ? (
          <p
            role="status"
            className="flex items-start gap-2 rounded-control border border-ex-warning/30 bg-ex-warning/10 px-3 py-2 text-xs text-ex-text"
          >
            <TriangleAlert className="mt-px size-3.5 shrink-0 text-ex-warning" aria-hidden />
            {t("colorContraste")}
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-control border border-ex-danger/25 bg-ex-danger/10 px-3 py-2 text-xs text-ex-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? t("guardando") : t("colorGuardar")}
          </Button>
          <Button type="button" variant="ghost" onClick={restablecer} disabled={pending}>
            {t("colorRestablecer")}
          </Button>

          {guardado ? (
            <span className="flex items-center gap-1.5 text-xs text-ex-success">
              <Check className="size-3.5" />
              {t("guardado")}
            </span>
          ) : null}
        </div>
      </form>
    </Card>
  );
}

/** El color en mayúsculas si es `#RRGGBB` estricto; si no, `null`. */
function colorValido(texto: string): string | null {
  const leido = leerColorHex(texto);
  return leido.ok ? leido.color : null;
}

function CampoColor({
  id,
  name,
  label,
  ayuda,
  elegir,
  valor,
  alCambiar,
  porDefecto,
}: {
  id: string;
  name: string;
  label: string;
  ayuda: string;
  elegir: string;
  valor: string;
  alCambiar: (valor: string) => void;
  /** Lo que muestra el selector mientras el campo está vacío. */
  porDefecto: string;
}) {
  const valido = colorValido(valor);
  const incorrecto = valor.trim() !== "" && valido === null;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        {/* El selector nativo solo rellena el texto: no tiene `name`, lo que se
            envía es el campo hexadecimal de al lado. */}
        <input
          type="color"
          aria-label={`${label} — ${elegir}`}
          value={(valido ?? porDefecto).toLowerCase()}
          onChange={(event) => alCambiar(event.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-control border border-ex-border bg-transparent p-1"
        />
        <Input
          id={id}
          name={name}
          value={valor}
          onChange={(event) => {
            const escrito = event.target.value.trim();
            // Se agrega el "#" si lo pegaron sin él; lo demás se deja como
            // está y el servidor decide.
            alCambiar(escrito !== "" && !escrito.startsWith("#") ? `#${escrito}` : escrito);
          }}
          placeholder={porDefecto.toUpperCase()}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={incorrecto || undefined}
          aria-describedby={`${id}-ayuda`}
          className={cn("w-32 font-mono uppercase", incorrecto && "border-ex-danger")}
        />
      </div>
      <p id={`${id}-ayuda`} className={cn("text-[12px]", incorrecto ? "text-ex-danger" : "text-ex-text-muted")}>
        {ayuda}
      </p>
    </div>
  );
}
