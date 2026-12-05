import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import "../sitio-club.css";

import { CuerpoClub } from "@/components/sitio-nuevo/cuerpo-club";
import { metadatosDePagina } from "@/components/sitio-nuevo/metadatos";
import { routing } from "@/i18n/routing";

/**
 * La página de TOQIA Club (fidelización), en siete idiomas: `/es/club`,
 * `/en/club`, … Los textos viven en `messages/*.json`, bajo "SitioClub".
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  setRequestLocale(locale);
  return metadatosDePagina(locale, "club");
}

export default async function ClubToqia({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <CuerpoClub locale={locale} />;
}
