"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";

import { leerMonto } from "@/lib/moneda";
import { clubDevices, db, waiters } from "@/db";
import { clubRewardTypes, type ClubRewardType } from "@/db/schema";
import { getLocationForAccount } from "@/db/queries/locations";
import { getWaiterForAccount } from "@/db/queries/waiters";
import { COOKIE_CAJA, COOKIE_TURNO, crearVinculacion, opcionesDeCookieDeCaja } from "@/lib/club/caja";
import { hashDePin, sha256, tokenAleatorio } from "@/lib/club/cripto";
import type { Programa, Regalo } from "@/lib/club/programa";
import {
  anularMovimiento,
  encenderPrograma,
  guardarPrograma,
  programaDelLocal,
} from "@/lib/club/servicio";
import { normalizeMenuIcon } from "@/lib/menu-icons";
import { requireRestaurantUser } from "@/lib/session";
import { sitioUrl } from "@/lib/utils";
import qrcode from "qrcode-generator";

/**
 * Acciones de /panel/club. Las mismas dos reglas que el resto del panel:
 * `requireRestaurantUser()` primero, y todo id que llega por formulario se
 * vuelve a buscar dentro de la cuenta de la sesión.
 */

type Resultado = { ok: true } | { ok: false; error: string };

async function localPropio(locationId: number) {
  const user = await requireRestaurantUser();
  const local = Number.isInteger(locationId) ? await getLocationForAccount(locationId, user.accountId) : null;
  return { user, local };
}

function refrescar() {
  revalidatePath("/panel/club");
}

export async function alternarClub(locationId: number, enabled: boolean): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const { local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };

  if (enabled) {
    const programa = await programaDelLocal(locationId);
    const falta = problemaDelPrograma(programa);
    if (falta) return { ok: false, error: t(falta) };
  }
  await encenderPrograma(locationId, enabled);
  refrescar();
  return { ok: true };
}

/** Lo que impediría encender el Club: un premio sin definir. */
function problemaDelPrograma(programa: Programa): string | null {
  if ((programa.rewardType === "item" || programa.rewardType === "experience") && !programa.rewardLabel?.trim()) {
    return "errorFaltaPremio";
  }
  if ((programa.rewardType === "percent" || programa.rewardType === "amount") && !programa.rewardValue) {
    return "errorFaltaValor";
  }
  return null;
}

/**
 * "5", "5,50", "5.5", "5 €", "$10.000" → 500, 550, 550, 500, 1000000.
 * Vacío → null. NaN si no es un importe (o pasa de 999.999,99).
 * La lectura es la misma que la de los precios de la carta: ver leerMonto.
 */
function aCentimos(valor: FormDataEntryValue | null): number | null {
  const monto = leerMonto(String(valor ?? ""));
  if (monto === null) return null;
  if (!Number.isFinite(monto) || monto < 0 || monto > 999_999.99) return Number.NaN;
  return Math.round(monto * 100);
}

function entero(valor: FormDataEntryValue | null): number | null {
  const texto = String(valor ?? "").trim();
  if (texto === "") return null;
  return /^\d{1,5}$/.test(texto) ? Number(texto) : Number.NaN;
}

/**
 * Lee un regalo (bienvenida o cumpleaños) del formulario. Si está apagado y a
 * medio completar no es un error: se guarda lo que se pueda leer y el resto
 * queda como estaba.
 */
function leerRegalo(
  formData: FormData,
  prefijo: "welcome" | "birthday",
  actual: Regalo
): { ok: true; regalo: Regalo } | { ok: false; clave: string } {
  const enabled = formData.get(`${prefijo}Enabled`) === "1";
  const tipoCrudo = String(formData.get(`${prefijo}Type`) ?? "");
  const tipo = (clubRewardTypes as readonly string[]).includes(tipoCrudo) ? (tipoCrudo as ClubRewardType) : actual.type;

  let value: number | null = null;
  let label: string | null = null;
  let error: string | null = null;
  if (tipo === "percent") {
    const numero = Number(String(formData.get(`${prefijo}Value`) ?? "").replace(",", "."));
    if (Number.isFinite(numero) && numero > 0 && numero <= 100) value = numero;
    else error = "errorPorcentaje";
  } else if (tipo === "amount") {
    const centimos = aCentimos(formData.get(`${prefijo}Value`));
    if (centimos !== null && !Number.isNaN(centimos) && centimos > 0) value = centimos / 100;
    else error = "errorImporte";
  } else {
    label = String(formData.get(`${prefijo}Label`) ?? "").trim().slice(0, 160) || null;
    if (!label) error = "errorFaltaRegalo";
  }

  if (error) {
    if (enabled) return { ok: false, clave: error };
    return { ok: true, regalo: { ...actual, enabled: false } };
  }
  return { ok: true, regalo: { enabled, type: tipo, value, label } };
}

function enRango(valor: FormDataEntryValue | null, min: number, max: number, porDefecto: number): number | null {
  const numero = entero(valor);
  if (numero === null) return porDefecto;
  if (Number.isNaN(numero) || numero < min || numero > max) return null;
  return numero;
}

export async function guardarConfiguracion(formData: FormData): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const locationId = Number(formData.get("locationId"));
  const { local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };

  const actual = await programaDelLocal(locationId);

  const sellos = entero(formData.get("stampsRequired"));
  if (sellos === null || Number.isNaN(sellos) || sellos < 3 || sellos > 30) {
    return { ok: false, error: t("errorSellos") };
  }

  const minimo = aCentimos(formData.get("minPurchase"));
  if (Number.isNaN(minimo)) return { ok: false, error: t("errorImporte") };

  const tipoCrudo = String(formData.get("rewardType") ?? "");
  if (!(clubRewardTypes as readonly string[]).includes(tipoCrudo)) return { ok: false, error: t("errorTipo") };
  const tipo = tipoCrudo as ClubRewardType;

  let valor: number | null = null;
  let etiqueta: string | null = null;
  if (tipo === "percent") {
    valor = Number(String(formData.get("rewardValue") ?? "").replace(",", "."));
    if (!Number.isFinite(valor) || valor <= 0 || valor > 100) return { ok: false, error: t("errorPorcentaje") };
  } else if (tipo === "amount") {
    const centimos = aCentimos(formData.get("rewardValue"));
    if (centimos === null || Number.isNaN(centimos) || centimos <= 0) return { ok: false, error: t("errorImporte") };
    valor = centimos / 100;
  } else {
    etiqueta = String(formData.get("rewardLabel") ?? "").trim().slice(0, 160);
    if (etiqueta === "") return { ok: false, error: t("errorFaltaPremio") };
  }

  const caducidad = entero(formData.get("rewardExpiryDays"));
  if (Number.isNaN(caducidad) || (caducidad !== null && (caducidad < 1 || caducidad > 3650))) {
    return { ok: false, error: t("errorCaducidad") };
  }
  const minimoCanje = aCentimos(formData.get("minRedeem"));
  const tope = aCentimos(formData.get("maxDiscount"));
  if (Number.isNaN(minimoCanje) || Number.isNaN(tope)) return { ok: false, error: t("errorImporte") };

  const espera = entero(formData.get("cooldownMinutes"));
  if (espera === null || Number.isNaN(espera) || espera > 1440) return { ok: false, error: t("errorEspera") };
  const limite = entero(formData.get("dailyLimit"));
  if (Number.isNaN(limite) || (limite !== null && (limite < 1 || limite > 50))) {
    return { ok: false, error: t("errorLimite") };
  }

  const terminos = String(formData.get("terms") ?? "").trim().slice(0, 300);

  const bienvenida = leerRegalo(formData, "welcome", actual.bienvenida);
  if (!bienvenida.ok) return { ok: false, error: `${t("regaloBienvenida")}: ${t(bienvenida.clave)}` };
  const caducidadBienvenida = entero(formData.get("welcomeExpiryDays"));
  if (Number.isNaN(caducidadBienvenida) || (caducidadBienvenida !== null && (caducidadBienvenida < 1 || caducidadBienvenida > 3650))) {
    return { ok: false, error: `${t("regaloBienvenida")}: ${t("errorCaducidad")}` };
  }

  const cumple = leerRegalo(formData, "birthday", actual.cumple);
  if (!cumple.ok) return { ok: false, error: `${t("regaloCumple")}: ${t(cumple.clave)}` };
  const diasAntes = enRango(formData.get("birthdayBefore"), 0, 15, actual.cumple.diasAntes);
  const diasDespues = enRango(formData.get("birthdayAfter"), 0, 31, actual.cumple.diasDespues);
  if (diasAntes === null || diasDespues === null) return { ok: false, error: `${t("regaloCumple")}: ${t("errorVentana")}` };

  await guardarPrograma({
    locationId,
    enabled: actual.enabled,
    stampsRequired: sellos,
    minPurchaseCents: minimo,
    rewardType: tipo,
    rewardValue: valor,
    rewardLabel: etiqueta,
    stampIcon: normalizeMenuIcon(String(formData.get("stampIcon") ?? "")) ?? "regalos",
    rewardExpiryDays: caducidad,
    minRedeemCents: tipo === "item" || tipo === "experience" ? null : minimoCanje,
    maxDiscountCents: tipo === "percent" ? tope : null,
    terms: terminos === "" ? null : terminos,
    cooldownMinutes: espera,
    dailyLimit: limite,
    bienvenida: {
      ...bienvenida.regalo,
      alUnirse: formData.get("welcomeOnJoin") === "1",
      caducidadDias: caducidadBienvenida,
    },
    cumple: { ...cumple.regalo, diasAntes, diasDespues },
  });
  refrescar();
  return { ok: true };
}

export async function anularDesdeElPanel(
  locationId: number,
  eventId: number,
  motivo: string
): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const { user, local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };
  const limpio = motivo.trim();
  if (limpio.length < 3) return { ok: false, error: t("errorMotivo") };

  const r = await anularMovimiento({
    eventId,
    locationIds: [locationId],
    quien: user.email,
    motivo: limpio,
  });
  if (!r.ok) {
    return { ok: false, error: t(r.motivo === "yaCanjeada" ? "errorYaCanjeada" : "errorAnular") };
  }
  refrescar();
  return { ok: true };
}

/**
 * Vincula ESTE navegador como caja del local. Lo usa el dueño desde el móvil
 * o la tablet del mostrador; al terminar, la página lo lleva a /validar.
 */
export async function vincularEsteDispositivo(locationId: number, nombre: string): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const { local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };

  const limpio = nombre.trim().slice(0, 80) || t("dispositivoSinNombre");
  const token = tokenAleatorio();
  await db.insert(clubDevices).values({ locationId, name: limpio, tokenHash: sha256(token) });

  const almacen = await cookies();
  almacen.set(COOKIE_CAJA, token, { ...opcionesDeCookieDeCaja, maxAge: 400 * 24 * 60 * 60 });
  almacen.delete(COOKIE_TURNO);
  refrescar();
  return { ok: true };
}

export type CodigoDeVinculacion = {
  ok: true;
  codigo: string;
  /** Instante de vencimiento, en ms. */
  expira: number;
  enlace: string;
  /** El QR del enlace como path SVG de `tamano` × `tamano` módulos. */
  qr: { path: string; tamano: number };
};

/**
 * Genera el código de un solo uso para vincular una caja SIN iniciar sesión en
 * ella. Se teclea en /validar del dispositivo de caja, o se escanea el QR, que
 * abre /validar con el código ya puesto.
 */
export async function generarCodigoDeVinculacion(
  locationId: number,
  nombre: string
): Promise<CodigoDeVinculacion | { ok: false; error: string }> {
  const t = await getTranslations("ClubPanel");
  const { local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };

  const limpio = nombre.trim().slice(0, 80) || t("dispositivoSinNombre");
  const { codigo, expira } = await crearVinculacion(locationId, limpio);
  const enlace = `${sitioUrl()}/validar?vincular=${codigo}`;

  const qr = qrcode(0, "M");
  qr.addData(enlace);
  qr.make();
  const tamano = qr.getModuleCount();
  let path = "";
  for (let fila = 0; fila < tamano; fila++) {
    for (let col = 0; col < tamano; col++) {
      if (qr.isDark(fila, col)) path += `M${col} ${fila}h1v1h-1z`;
    }
  }
  return { ok: true, codigo, expira: expira.getTime(), enlace, qr: { path, tamano } };
}

/** Para que el panel vea aparecer la caja recién vinculada. */
export async function actualizarCaja(): Promise<void> {
  refrescar();
}

export async function revocarDispositivo(locationId: number, deviceId: number): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const { local } = await localPropio(locationId);
  if (!local) return { ok: false, error: t("errorLocal") };
  await db
    .update(clubDevices)
    .set({ revokedAt: new Date() })
    .where(and(eq(clubDevices.id, deviceId), eq(clubDevices.locationId, locationId), isNull(clubDevices.revokedAt)));
  refrescar();
  return { ok: true };
}

/** Define o borra (pin vacío) el PIN de 4 dígitos de un empleado. */
export async function definirPin(waiterId: number, pin: string): Promise<Resultado> {
  const t = await getTranslations("ClubPanel");
  const user = await requireRestaurantUser();
  const empleado = await getWaiterForAccount(waiterId, user.accountId);
  if (!empleado) return { ok: false, error: t("errorEmpleado") };

  const limpio = pin.trim();
  if (limpio === "") {
    await db.update(waiters).set({ pinHash: null }).where(eq(waiters.id, empleado.id));
    refrescar();
    return { ok: true };
  }
  if (!/^\d{4}$/.test(limpio)) return { ok: false, error: t("errorPin") };

  const hash = hashDePin(empleado.locationId, limpio);
  const [repetido] = await db
    .select({ id: waiters.id })
    .from(waiters)
    .where(and(eq(waiters.locationId, empleado.locationId), eq(waiters.pinHash, hash), ne(waiters.id, empleado.id)))
    .limit(1);
  if (repetido) return { ok: false, error: t("errorPinRepetido") };

  await db.update(waiters).set({ pinHash: hash }).where(eq(waiters.id, empleado.id));
  refrescar();
  return { ok: true };
}
