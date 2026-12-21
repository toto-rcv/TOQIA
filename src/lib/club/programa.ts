import { textoDeMonto } from "@/lib/moneda";
import type { ClubRewardKind, ClubRewardSnapshot, ClubRewardType } from "@/db/schema";
import { VENTANA_ANTES_POR_DEFECTO, VENTANA_DESPUES_POR_DEFECTO } from "./regalos";

/**
 * El programa del Club de un local, ya convertido a números, y cómo se cuenta
 * en palabras. Sin dependencias del servidor: lo usan también los
 * componentes de cliente del panel para la vista previa.
 */

export type Programa = {
  locationId: number;
  enabled: boolean;
  stampsRequired: number;
  minPurchaseCents: number | null;
  rewardType: ClubRewardType;
  rewardValue: number | null;
  rewardLabel: string | null;
  stampIcon: string;
  rewardExpiryDays: number | null;
  minRedeemCents: number | null;
  maxDiscountCents: number | null;
  terms: string | null;
  cooldownMinutes: number;
  dailyLimit: number | null;
  bienvenida: Regalo & { alUnirse: boolean; caducidadDias: number | null };
  cumple: Regalo & { diasAntes: number; diasDespues: number };
};

/** Un regalo opcional del Club: de bienvenida o de cumpleaños. */
export type Regalo = {
  enabled: boolean;
  type: ClubRewardType;
  value: number | null;
  label: string | null;
};

/** Lo que se propuso y aceptó el cliente: 10 sellos, 5 €, 20 %, 60 días, 10 min. */
export function programaPorDefecto(locationId: number): Programa {
  return {
    locationId,
    enabled: false,
    stampsRequired: 10,
    minPurchaseCents: 500,
    rewardType: "percent",
    rewardValue: 20,
    rewardLabel: null,
    stampIcon: "regalos",
    rewardExpiryDays: 60,
    minRedeemCents: null,
    maxDiscountCents: null,
    terms: null,
    cooldownMinutes: 10,
    dailyLimit: null,
    bienvenida: { enabled: false, alUnirse: false, type: "percent", value: 10, label: null, caducidadDias: 30 },
    cumple: {
      enabled: false,
      type: "percent",
      value: 20,
      label: null,
      diasAntes: VENTANA_ANTES_POR_DEFECTO,
      diasDespues: VENTANA_DESPUES_POR_DEFECTO,
    },
  };
}

export function snapshotDe(programa: Programa): ClubRewardSnapshot {
  return {
    kind: "stamps",
    type: programa.rewardType,
    value: programa.rewardValue,
    label: programa.rewardLabel,
    minRedeemCents: programa.minRedeemCents,
    maxDiscountCents: programa.maxDiscountCents,
    terms: programa.terms,
    stampsRequired: programa.stampsRequired,
  };
}

/**
 * Las condiciones de un regalo al momento de darlo. Usa las mismas
 * condiciones de canje que el premio de sellos (mínimo, tope y texto), cuando
 * tienen sentido para el tipo de regalo.
 */
export function snapshotDeRegalo(programa: Programa, kind: Exclude<ClubRewardKind, "stamps">): ClubRewardSnapshot {
  const regalo = kind === "welcome" ? programa.bienvenida : programa.cumple;
  const esDescuento = regalo.type === "percent" || regalo.type === "amount";
  return {
    kind,
    type: regalo.type,
    value: esDescuento ? regalo.value : null,
    label: esDescuento ? null : regalo.label,
    minRedeemCents: esDescuento ? programa.minRedeemCents : null,
    maxDiscountCents: regalo.type === "percent" ? programa.maxDiscountCents : null,
    terms: programa.terms,
    stampsRequired: programa.stampsRequired,
  };
}

/** Traductor mínimo: el de next-intl encaja sin adaptadores. */
export type Traductor = (clave: string, valores?: Record<string, string | number>) => string;

/**
 * `5 €`, `7,50 €`, `$10.000`. El símbolo es el que el local eligió para su
 * carta; la forma (signo adelante o detrás, miles) la decide lib/moneda.ts y
 * es la misma en todos los idiomas.
 */
export function formatearImporte(centimos: number, _locale: string, simbolo = "€"): string {
  return textoDeMonto(centimos / 100, simbolo);
}

function formatearNumero(valor: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(valor);
}

/** "20 % de descuento", "5 € de descuento", "un café". */
export function textoDelPremio(
  premio: Pick<ClubRewardSnapshot, "type" | "value" | "label">,
  t: Traductor,
  locale: string,
  simbolo = "€"
): string {
  switch (premio.type) {
    case "percent":
      return t("premioPorcentaje", { valor: formatearNumero(premio.value ?? 0, locale) });
    case "amount":
      return t("premioImporte", {
        valor: formatearImporte(Math.round((premio.value ?? 0) * 100), locale, simbolo),
      });
    default:
      return premio.label?.trim() || t("premioSorpresa");
  }
}

/** "10 compras = 20 % de descuento". El titular de la tarjeta del Club. */
export function titularDelPrograma(
  programa: Programa,
  t: Traductor,
  locale: string,
  simbolo = "€"
): string {
  return t("titular", {
    n: programa.stampsRequired,
    premio: textoDelPremio(
      { type: programa.rewardType, value: programa.rewardValue, label: programa.rewardLabel },
      t,
      locale,
      simbolo
    ),
  });
}

/** "Un sello por cada compra desde 5 €". */
export function reglaDelSello(
  programa: Pick<Programa, "minPurchaseCents">,
  t: Traductor,
  locale: string,
  simbolo = "€"
): string {
  return programa.minPurchaseCents
    ? t("selloDesde", { importe: formatearImporte(programa.minPurchaseCents, locale, simbolo) })
    : t("selloPorCompra");
}

/**
 * La frase completa que lee el cliente: "Por cada compra de al menos 5 €
 * recibes un sello. Consigue 10 sellos y desbloquea un 20 % de descuento en
 * tu próxima compra."
 */
export function fraseDelPrograma(
  programa: Programa,
  t: Traductor,
  locale: string,
  simbolo = "€"
): string {
  const premio = textoDelPremio(
    { type: programa.rewardType, value: programa.rewardValue, label: programa.rewardLabel },
    t,
    locale,
    simbolo
  );
  const primera = programa.minPurchaseCents
    ? t("fraseConMinimo", { importe: formatearImporte(programa.minPurchaseCents, locale, simbolo) })
    : t("fraseSinMinimo");
  return `${primera} ${t("fraseObjetivo", { n: programa.stampsRequired, premio })}`;
}

/** Las condiciones de una recompensa, una por línea. */
export function condicionesDelPremio(
  premio: ClubRewardSnapshot,
  t: Traductor,
  locale: string,
  simbolo = "€"
): string[] {
  const lineas: string[] = [];
  if (premio.minRedeemCents) {
    lineas.push(t("condMinimo", { importe: formatearImporte(premio.minRedeemCents, locale, simbolo) }));
  }
  if (premio.type === "percent" && premio.maxDiscountCents) {
    lineas.push(t("condMaximo", { importe: formatearImporte(premio.maxDiscountCents, locale, simbolo) }));
  }
  if (premio.terms?.trim()) lineas.push(premio.terms.trim());
  return lineas;
}
