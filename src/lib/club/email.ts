import { getTranslations } from "next-intl/server";
import nodemailer, { type Transporter } from "nodemailer";

import { esIdioma, IDIOMA_POR_DEFECTO } from "@/i18n/locales";
import { env } from "@/lib/env";
import { esFormatoDeEmailSeguro } from "@/lib/formato-email";

/**
 * Los correos del Club. Solo tres, y ninguno es publicidad: el código para
 * entrar, el aviso de recompensa conseguida y (fase 2) el recordatorio de
 * caducidad. Todos salen de TOQIA; el negocio nunca envía ni ve emails.
 *
 * Dos formas de enviar; se usa la primera que esté configurada:
 *
 * 1. SMTP de tu propia casilla (p. ej. Hostinger), con nodemailer.
 *      SMTP_HOST    servidor, p. ej. "smtp.hostinger.com"
 *      SMTP_PORT    465 (SSL, por defecto) o 587 (STARTTLS)
 *      SMTP_USER    la dirección completa de la casilla
 *      SMTP_PASS    la contraseña de esa casilla
 *
 * 2. API de Brevo.
 *      BREVO_API_KEY  la clave de API (empieza por "xkeysib-")
 *
 *   CLUB_EMAIL_FROM  el remitente, "Nombre <direccion@dominio>". Con SMTP, si
 *                    no se define, se usa "Club TOQIA <SMTP_USER>". La
 *                    dirección tiene que ser la de la casilla (o un alias
 *                    suyo): los servidores rechazan remitentes ajenos.
 *
 * Sin ninguna de las dos, en desarrollo el correo se escribe en la consola del
 * servidor (para probar sin cuenta) y en producción falla con un error claro.
 */

type Correo = { para: string; asunto: string; html: string; texto: string };
type Remitente = { name?: string; email: string };

const NOMBRE_POR_DEFECTO = "Club TOQIA";
const REMITENTE_POR_DEFECTO = "Club TOQIA <club@toqia.app>";

/** "Club TOQIA <club@x.com>" → { name, email }. Acepta también solo la dirección. */
export function separarRemitente(valor: string): Remitente {
  const conNombre = valor.match(/^\s*"?([^"<]*?)"?\s*<\s*([^>\s]+)\s*>\s*$/);
  if (conNombre) {
    const name = conNombre[1].trim();
    return name ? { name, email: conNombre[2] } : { email: conNombre[2] };
  }
  return { email: valor.trim() };
}

type ConfigSmtp = { host: string; port: number; user: string; pass: string };

function configSmtp(): ConfigSmtp | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT?.trim() || 465);
  return { host, user, pass, port: Number.isFinite(port) && port > 0 ? port : 465 };
}

// Una sola conexión reutilizable por proceso (pool), en lugar de abrir una por email.
let transporte: Transporter | null = null;
let claveDelTransporte = "";

function transporteSmtp(config: ConfigSmtp): Transporter {
  const clave = `${config.host}:${config.port}:${config.user}:${config.pass}`;
  if (!transporte || clave !== claveDelTransporte) {
    transporte = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465, // 465: SSL directo. 587: STARTTLS.
      requireTLS: config.port !== 465,
      auth: { user: config.user, pass: config.pass },
      pool: true,
      maxConnections: 2,
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    claveDelTransporte = clave;
  }
  return transporte;
}

const HOST_SMTP_HOSTINGER = "smtp.hostinger.com";

async function intentarSmtp(config: ConfigSmtp, correo: Correo): Promise<{ ok: true } | { ok: false; code: string; mensaje: string }> {
  const desde = process.env.CLUB_EMAIL_FROM?.trim();
  const remitente = desde ? separarRemitente(desde) : { name: NOMBRE_POR_DEFECTO, email: config.user };
  try {
    await transporteSmtp(config).sendMail({
      from: remitente.name ? { name: remitente.name, address: remitente.email } : remitente.email,
      to: correo.para,
      subject: correo.asunto,
      html: correo.html,
      text: correo.texto,
    });
    return { ok: true };
  } catch (error) {
    const e = error as { code?: string; message?: string };
    return { ok: false, code: e.code ?? "", mensaje: e.message ?? String(error) };
  }
}

async function enviarPorSmtp(config: ConfigSmtp, correo: Correo): Promise<boolean> {
  let r = await intentarSmtp(config, correo);
  if (r.ok) return true;
  let usado = config.host;

  // Error típico en Hostinger: poner el servidor del webmail (mail.hostinger.com)
  // en lugar del de envío. Si no es un problema de usuario/contraseña, se
  // reintenta una vez con el servidor SMTP correcto.
  const host = config.host.toLowerCase();
  if (r.code !== "EAUTH" && host.includes("hostinger") && host !== HOST_SMTP_HOSTINGER) {
    const otra = await intentarSmtp({ ...config, host: HOST_SMTP_HOSTINGER }, correo);
    if (otra.ok) {
      console.warn(
        `[club] ${config.host} no aceptó el email (${r.mensaje}); se envió por ${HOST_SMTP_HOSTINGER}. ` +
          `Cambiá SMTP_HOST a "${HOST_SMTP_HOSTINGER}".`
      );
      return true;
    }
    console.error(`[club] ${config.host} no aceptó el email: ${r.mensaje}. Se reintentó con ${HOST_SMTP_HOSTINGER}.`);
    r = otra;
    usado = HOST_SMTP_HOSTINGER;
  }

  console.error(
    `[club] El servidor SMTP (${usado}:${config.port}) rechazó el email [${r.code || "sin código"}]: ${r.mensaje}` +
      (r.code === "EAUTH" ? " → revisá SMTP_USER y SMTP_PASS." : "")
  );
  return false;
}

async function enviarPorBrevo(apiKey: string, correo: Correo): Promise<boolean> {
  const remitente = separarRemitente(process.env.CLUB_EMAIL_FROM?.trim() || REMITENTE_POR_DEFECTO);
  try {
    const respuesta = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: remitente,
        to: [{ email: correo.para }],
        subject: correo.asunto,
        htmlContent: correo.html,
        textContent: correo.texto,
        // Etiqueta para filtrar estos envíos en Brevo → Transactional → Logs.
        tags: ["club"],
      }),
    });
    if (!respuesta.ok) {
      console.error("[club] Brevo respondió", respuesta.status, await respuesta.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("[club] No se pudo enviar el email", error instanceof Error ? error.message : error);
    return false;
  }
}

export async function enviarCorreo(correo: Correo): Promise<boolean> {
  // Última barrera: nunca se le pasa a nodemailer (ni a Brevo) una dirección
  // con partes que pueda leer como nombre o comentario. Ver formato-email.ts.
  if (!esFormatoDeEmailSeguro(correo.para)) {
    console.error("[club] Se descartó un email a una dirección con formato no válido.");
    return false;
  }
  const smtp = configSmtp();
  if (smtp) return enviarPorSmtp(smtp, correo);

  const brevo = process.env.BREVO_API_KEY?.trim();
  if (brevo) return enviarPorBrevo(brevo, correo);

  if (!env.isProduction) {
    console.info(
      `\n[club] ── email (sin SMTP_* ni BREVO_API_KEY, no se envía) ──\n` +
        `Para: ${correo.para}\nAsunto: ${correo.asunto}\n\n${correo.texto}\n`
    );
    return true;
  }
  console.error("[club] Falta configurar el envío de emails del Club (SMTP_* o BREVO_API_KEY).");
  return false;
}

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Estructura común: tarjeta blanca centrada, como la página del local. */
function plantilla({
  kicker,
  titulo,
  cuerpo,
  destacado,
  boton,
  pie,
}: {
  kicker: string;
  titulo: string;
  cuerpo: string;
  destacado?: string;
  boton?: { texto: string; href: string };
  pie: string;
}): string {
  return `<!doctype html><html><body style="margin:0;background:#F7F5F1;font-family:Helvetica,Arial,sans-serif;color:#15171C">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F5F1;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #ECE7DF;border-radius:20px">
<tr><td style="padding:36px 32px 28px;text-align:center">
<p style="margin:0;font-size:11px;font-weight:bold;letter-spacing:2px;color:#8A7328">${escapar(kicker)}</p>
<h1 style="margin:12px 0 0;font-size:24px;line-height:1.25">${escapar(titulo)}</h1>
<p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#3F4550">${escapar(cuerpo)}</p>
${destacado ? `<p style="margin:24px auto 0;display:inline-block;padding:14px 24px;border-radius:14px;background:#F7F5F1;font-size:34px;font-weight:bold;letter-spacing:6px">${escapar(destacado)}</p>` : ""}
${boton ? `<p style="margin:24px 0 0"><a href="${escapar(boton.href)}" style="display:inline-block;padding:14px 28px;border-radius:12px;background:#0B5ED7;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none">${escapar(boton.texto)}</a></p>` : ""}
<p style="margin:28px 0 0;padding-top:18px;border-top:1px solid #ECE7DF;font-size:12.5px;line-height:1.5;color:#5B616B">${escapar(pie)}</p>
<p style="margin:18px 0 0;font-size:11px;letter-spacing:2px;color:#5B616B">POWERED BY <b style="color:#15171C">TOQIA</b></p>
</td></tr></table></td></tr></table></body></html>`;
}

function idiomaDe(locale: string | null | undefined) {
  return esIdioma(locale) ? locale : IDIOMA_POR_DEFECTO;
}

export async function enviarCodigoDeAcceso({
  para,
  codigo,
  local,
  enlace,
  locale,
}: {
  para: string;
  codigo: string;
  local: string;
  enlace: string;
  locale: string | null;
}): Promise<boolean> {
  const t = await getTranslations({ locale: idiomaDe(locale), namespace: "ClubEmail" });
  const separado = `${codigo.slice(0, 3)} ${codigo.slice(3)}`;
  const asunto = t("codigoAsunto", { codigo: separado, local });
  return enviarCorreo({
    para,
    asunto,
    html: plantilla({
      kicker: t("kicker", { local: local.toUpperCase() }),
      titulo: t("codigoTitulo"),
      cuerpo: t("codigoCuerpo"),
      destacado: separado,
      boton: { texto: t("codigoBoton"), href: enlace },
      pie: t("codigoPie"),
    }),
    texto: `${t("codigoTitulo")}\n\n${separado}\n\n${t("codigoCuerpo")}\n${enlace}\n\n${t("codigoPie")}`,
  });
}

export async function enviarCodigoDeCambio({
  para,
  codigo,
  locale,
}: {
  para: string;
  codigo: string;
  locale: string | null;
}): Promise<boolean> {
  const t = await getTranslations({ locale: idiomaDe(locale), namespace: "ClubEmail" });
  const separado = `${codigo.slice(0, 3)} ${codigo.slice(3)}`;
  return enviarCorreo({
    para,
    asunto: t("cambioAsunto", { codigo: separado }),
    html: plantilla({
      kicker: "CLUB TOQIA",
      titulo: t("cambioTitulo"),
      cuerpo: t("cambioCuerpo"),
      destacado: separado,
      pie: t("codigoPie"),
    }),
    texto: `${t("cambioTitulo")}\n\n${separado}\n\n${t("cambioCuerpo")}\n\n${t("codigoPie")}`,
  });
}

export async function enviarAvisoDeRecompensa({
  para,
  local,
  premio,
  caduca,
  enlace,
  locale,
}: {
  para: string;
  local: string;
  premio: string;
  caduca: string | null;
  enlace: string | null;
  locale: string | null;
}): Promise<boolean> {
  const t = await getTranslations({ locale: idiomaDe(locale), namespace: "ClubEmail" });
  const cuerpo = caduca
    ? t("premioCuerpoCaduca", { premio, local, fecha: caduca })
    : t("premioCuerpo", { premio, local });
  return enviarCorreo({
    para,
    asunto: t("premioAsunto", { local }),
    html: plantilla({
      kicker: t("kicker", { local: local.toUpperCase() }),
      titulo: t("premioTitulo"),
      cuerpo,
      boton: enlace ? { texto: t("premioBoton"), href: enlace } : undefined,
      pie: t("premioPie"),
    }),
    texto: `${t("premioTitulo")}\n\n${cuerpo}${enlace ? `\n${enlace}` : ""}\n\n${t("premioPie")}`,
  });
}
