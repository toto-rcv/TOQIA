import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import "./sitio-inicio.css";

import { CuerpoInicio } from "@/components/sitio-nuevo/cuerpo-inicio";
import { metadatosDePagina } from "@/components/sitio-nuevo/metadatos";
import { routing } from "@/i18n/routing";

/**
 * Inicio del sitio comercial de TOQIA, en siete idiomas (`/es`, `/en`, …).
 * La maqueta vive en `components/sitio-nuevo/cuerpo-inicio.tsx` y los textos
 * en `messages/*.json`, bajo "SitioInicio" y "SitioComun".
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  setRequestLocale(locale);
  return metadatosDePagina(locale, "inicio");
}

export default async function InicioToqia({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <CuerpoInicio locale={locale} />;
}
