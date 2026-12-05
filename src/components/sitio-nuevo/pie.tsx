import { getTranslations } from "next-intl/server";

import { IDIOMAS, NOMBRE_DE_IDIOMA } from "@/i18n/locales";
import { rutasDelSitio } from "./rutas";

export async function Pie({
  locale,
  conContacto = true,
}: {
  locale: string;
  /** Si la página tiene su propia sección #contacto (el 404 no). */
  conContacto?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "SitioComun" });
  const rutas = rutasDelSitio(locale);
  const anio = new Date().getFullYear();

  return (
    <footer className="r-sec tq-pie">
      <div className="tq-pie-in">
        <div className="tq-pie-top">
          <div style={{ maxWidth: 340 }}>
            <a aria-label={t("nav.logo")} href={rutas.inicio} className="tq-logo">
              TOQIA<span>.</span>
            </a>
            <p className="tq-pie-lema">{t("pie.lema")}</p>
          </div>
          <nav aria-label={t("pie.navegacion")} className="tq-pie-nav">
            <a href={rutas.inicio}>{t("nav.inicio")}</a>
            <a href={rutas.club}>{t("nav.club")}</a>
            <a href={`${rutas.inicio}#planes`}>{t("nav.planes")}</a>
            <a href={conContacto ? "#contacto" : `${rutas.inicio}#contacto`}>{t("nav.contacto")}</a>
          </nav>
        </div>
        <div className="tq-pie-idiomas" aria-label={t("nav.idioma")}>
          {IDIOMAS.map((i) => (
            <a key={i} href={rutasDelSitio(i).inicio} hrefLang={i} lang={i} className={i === rutas.idioma ? "is-current" : undefined}>
              {NOMBRE_DE_IDIOMA[i]}
            </a>
          ))}
        </div>
        <div className="tq-pie-base">
          <p>{t("pie.derechos", { anio: String(anio) })}</p>
          <p>
            {t("pie.desarrollado")} <a href="https://surcodes.com">Surcodes</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
