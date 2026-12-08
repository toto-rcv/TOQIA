import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import {
  esLectorDeVistaPrevia,
  metadatosDeEmpresa,
} from "@/components/sitio-nuevo/metadatos";
import { getSessionUser, homeForRole } from "@/lib/session";

/** Título, descripción e imagen (el banner) al compartir toqia.es/empresa. */
export async function generateMetadata() {
  return metadatosDeEmpresa(await getLocale());
}
export const dynamic = "force-dynamic";

/**
 * La entrada al sistema.
 *
 * Vivía en `/`, pero `/` ahora es el sitio público de Toqia: la web que ve un
 * dueño de restaurante antes de ser cliente. Los paneles siguen en sus rutas
 * de siempre (/admin, /panel, /distribuidor) — esta página es solo el punto
 * de entrada que decide a cuál de las tres mandar a cada uno, así el
 * formulario de login no necesita saber nada de roles.
 */
export default async function Empresa() {
  // WhatsApp, Facebook, Telegram… no tienen sesión: con el redirect de abajo
  // irían a /login y la vista previa saldría sin imagen. A ellos se les
  // responde la página tal cual, con sus etiquetas de vista previa.
  if (esLectorDeVistaPrevia((await headers()).get("user-agent"))) {
    return (
      <main style={{ padding: 32, fontFamily: "sans-serif" }}>
        <h1>TOQIA</h1>
        <a href="/login">Entrar</a>
      </main>
    );
  }

  const user = await getSessionUser();
  if (!user) redirect("/login");
  redirect(homeForRole(user.role));
}
