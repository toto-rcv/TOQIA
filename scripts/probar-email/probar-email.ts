/**
 * Envía un email de prueba del Club (el del código de acceso, tal cual lo
 * recibe un cliente) con la configuración SMTP del .env.
 *
 *   npm run email:prueba -- destino@ejemplo.com
 *
 * Primero comprueba la conexión y el usuario/contraseña con el servidor SMTP,
 * así si algo falla te dice qué. No toca la base de datos.
 */

import "dotenv/config";
import nodemailer from "nodemailer";

const HOST_HOSTINGER = "smtp.hostinger.com";

async function probarConexion(host: string, port: number, user: string, pass: string) {
  const t = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
  });
  try {
    await t.verify();
    return { ok: true as const };
  } catch (error) {
    const e = error as { code?: string; message?: string };
    return { ok: false as const, code: e.code ?? "", mensaje: e.message ?? String(error) };
  } finally {
    t.close();
  }
}

async function main() {
  const destino = process.argv[2]?.trim();
  if (!destino || !destino.includes("@")) {
    console.error("Uso: npm run email:prueba -- destino@ejemplo.com");
    process.exit(1);
  }

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT?.trim() || 465);
  if (!host || !user || !pass) {
    console.error("Faltan SMTP_HOST, SMTP_USER o SMTP_PASS en el archivo .env.");
    process.exit(1);
  }

  console.log(`1) Conectando a ${host}:${port} como ${user}…`);
  let r = await probarConexion(host, port, user, pass);

  // Error típico: poner el servidor del webmail en lugar del de SMTP.
  if (!r.ok && r.code !== "EAUTH" && host !== HOST_HOSTINGER && host.includes("hostinger")) {
    console.log(`   No se pudo (${r.mensaje}). Pruebo con ${HOST_HOSTINGER}…`);
    const otra = await probarConexion(HOST_HOSTINGER, port, user, pass);
    if (otra.ok) {
      console.log(`   ✔ Con ${HOST_HOSTINGER} funciona. Cambiá SMTP_HOST a "${HOST_HOSTINGER}" (en .env y en Coolify).`);
      process.env.SMTP_HOST = HOST_HOSTINGER;
    }
    r = otra;
  }

  if (!r.ok) {
    if (r.code === "EAUTH") {
      console.error("   ✘ El servidor rechazó el usuario o la contraseña. Revisá SMTP_USER (email completo) y SMTP_PASS.");
    } else {
      console.error(`   ✘ No se pudo conectar: ${r.mensaje}`);
      console.error("     Si es un timeout, probá SMTP_PORT=\"587\" o revisá que tu red no bloquee el puerto.");
    }
    process.exit(1);
  }
  console.log("   ✔ Conexión y contraseña correctas.");

  console.log(`2) Enviando el email del código a ${destino}…`);
  const { enviarCodigoDeAcceso } = await import("../../src/lib/club/email");
  const enviado = await enviarCodigoDeAcceso({
    para: destino,
    codigo: "482913",
    local: "TOQIA (prueba)",
    enlace: process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://toqia.es",
    locale: "es",
  });
  if (!enviado) {
    console.error("   ✘ El servidor no aceptó el email (el motivo está arriba).");
    process.exit(1);
  }
  console.log(`   ✔ Enviado desde ${process.env.CLUB_EMAIL_FROM || user}. Revisá la bandeja de ${destino} (y la de spam).`);
  process.exit(0);
}

main();
