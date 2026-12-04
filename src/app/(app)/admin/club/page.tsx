import { desc } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { clubAdminAccess, db } from "@/db";
import { requireAdmin } from "@/lib/session";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { formatDateTime } from "@/lib/utils";
import { BuscadorDeSocio } from "./buscador";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("ClubAdmin");
  return { title: t("titulo") };
}

/**
 * Incidencias del Club de recompensas: buscar a un socio por su email para
 * recuperar una cuenta, cambiarle el email o borrar sus datos. Abajo, el
 * registro de todos los accesos a datos de socios.
 */
export default async function AdminClubPage() {
  await requireAdmin();
  const [t, locale, timeZone] = await Promise.all([
    getTranslations("ClubAdmin"),
    getLocale(),
    getViewerTimeZone(),
  ]);

  const registro = await db
    .select()
    .from(clubAdminAccess)
    .orderBy(desc(clubAdminAccess.createdAt))
    .limit(40);

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtitulo")} />

      <div className="mb-5 flex items-start gap-3 rounded-card border border-ex-border bg-ex-blue-wash px-4 py-3 text-[14px] leading-relaxed text-ex-text">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ex-blue" aria-hidden />
        <p>{t("avisoPrivacidad")}</p>
      </div>

      <BuscadorDeSocio />

      <Card className="mt-6">
        <h2 className="border-b border-ex-border-subtle px-5 py-4 text-[16px] font-semibold text-ex-text">
          {t("registroTitulo")}
        </h2>
        {registro.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-ex-text-muted">{t("registroVacio")}</p>
        ) : (
          <ul className="divide-y divide-ex-border-subtle">
            {registro.map((fila) => (
              <li key={fila.id} className="px-5 py-3 text-[13.5px]">
                <p className="text-ex-text">
                  <span className="font-semibold">{fila.adminEmail}</span> · {t(`accion.${fila.action}`)}
                  {fila.memberId ? ` · ${t("socioN", { n: fila.memberId })}` : ""}
                </p>
                <p className="text-ex-text-muted">
                  {formatDateTime(fila.createdAt, locale, timeZone)} · {fila.reason}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
