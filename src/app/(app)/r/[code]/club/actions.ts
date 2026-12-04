"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

import { idiomaActual } from "@/i18n/actual";
import { crearCodigo, socioPorEmail, verificarCodigo } from "@/lib/club/acceso";
import { enviarCodigoDeAcceso } from "@/lib/club/email";
import { permitir } from "@/lib/club/limite";
import { clubDelCodigo } from "@/lib/club/local";
import { crearTarjeta, tarjetaDelSocio } from "@/lib/club/servicio";
import {
  abrirSesion,
  cerrarSesion,
  esEmailValido,
  normalizarEmail,
  socioActual,
} from "@/lib/club/sesion";
import { hashIp } from "@/lib/hash";
import { getClientIp } from "@/lib/request-ip";
import { sitioUrl } from "@/lib/utils";

/**
 * Acciones de la página del Club que ve el cliente.
 * Ninguna confía en la página que la llamó: cada una vuelve a resolver el
 * código de la pulsera y a comprobar que el Club del local está encendido.
 */

type Resultado = { ok: true } | { ok: false; error: string };

export async function pedirCodigo(rawCode: string, emailCrudo: string): Promise<Resultado> {
  const t = await getTranslations("Club");
  const club = await clubDelCodigo(rawCode);
  if (!club) return { ok: false, error: t("errorClubApagado") };

  const email = normalizarEmail(emailCrudo);
  if (!esEmailValido(email)) return { ok: false, error: t("errorEmail") };

  const ip = hashIp(getClientIp(await headers())) ?? "sin-ip";
  if (!permitir(`club-codigo:${ip}`, 10, 15 * 60_000)) {
    return { ok: false, error: t("errorDemasiados") };
  }

  const pedido = await crearCodigo(email, "acceso");
  if (!pedido.ok) return { ok: false, error: t("errorDemasiados") };

  const nombre = club.datos.landing.displayName?.trim() || club.datos.landing.name;
  const enlace =
    `${sitioUrl()}/r/${encodeURIComponent(club.code)}/club` +
    `?e=${encodeURIComponent(email)}&codigo=${pedido.codigo}`;

  const enviado = await enviarCodigoDeAcceso({
    para: email,
    codigo: pedido.codigo,
    local: nombre,
    enlace,
    locale: await idiomaActual(),
  });
  return enviado ? { ok: true } : { ok: false, error: t("errorEnvio") };
}

export async function entrarConCodigo(
  rawCode: string,
  emailCrudo: string,
  codigo: string,
  acepta: boolean
): Promise<Resultado> {
  const t = await getTranslations("Club");
  const club = await clubDelCodigo(rawCode);
  if (!club) return { ok: false, error: t("errorClubApagado") };
  if (!acepta) return { ok: false, error: t("errorAceptar") };

  const email = normalizarEmail(emailCrudo);
  if (!esEmailValido(email)) return { ok: false, error: t("errorEmail") };

  const verificacion = await verificarCodigo(email, codigo, "acceso");
  if (!verificacion.ok) {
    const clave = {
      incorrecto: "errorCodigo",
      caducado: "errorCaducado",
      bloqueado: "errorBloqueado",
    }[verificacion.motivo];
    return { ok: false, error: t(clave) };
  }

  const memberId = await socioPorEmail(email, await idiomaActual());
  await abrirSesion(memberId);
  await crearTarjeta(memberId, club.datos.locationId);
  return { ok: true };
}

/** Para quien ya tiene cuenta TOQIA Club y se une al club de otro local. */
export async function unirme(rawCode: string, acepta: boolean): Promise<Resultado> {
  const t = await getTranslations("Club");
  const club = await clubDelCodigo(rawCode);
  if (!club) return { ok: false, error: t("errorClubApagado") };
  if (!acepta) return { ok: false, error: t("errorAceptar") };

  const socio = await socioActual();
  if (!socio) return { ok: false, error: t("errorSesion") };

  const existente = await tarjetaDelSocio(socio.id, club.datos.locationId);
  if (!existente) await crearTarjeta(socio.id, club.datos.locationId);
  return { ok: true };
}

export async function salir(): Promise<Resultado> {
  await cerrarSesion();
  return { ok: true };
}
