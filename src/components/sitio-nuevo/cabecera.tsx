import { getTranslations } from "next-intl/server";

import { IDIOMAS, NOMBRE_DE_IDIOMA } from "@/i18n/locales";
import { rutasDelSitio, type PaginaDelSitio } from "./rutas";

/**
 * La barra superior de Inicio y de Club. Fondo #13202A, fija arriba.
 *
 * En Inicio las secciones se enlazan con anclas (`#planes`) para que el salto
 * sea un scroll suave; desde Club llevan a la página de Inicio con el ancla.
 */
export async function Cabecera({
  locale,
  activa,
}: {
  locale: string;
  /** `null` en páginas que no son Inicio ni Club, como el 404. */
  activa: PaginaDelSitio | null;
}) {
  const t = await getTranslations({ locale, namespace: "SitioComun.nav" });
  const rutas = rutasDelSitio(locale);
  const enInicio = activa === "inicio";
  const ancla = (id: string) => (enInicio ? `#${id}` : `${rutas.inicio}#${id}`);
  // Inicio y Club tienen su propia sección de contacto; el 404 no.
  const contacto = activa ? "#contacto" : `${rutas.inicio}#contacto`;

  const enlaces = [
    { href: rutas.inicio, label: t("inicio"), activo: enInicio },
    { href: ancla("soluciones"), label: t("ecosistema"), activo: false },
    { href: rutas.club, label: t("club"), activo: activa === "club" },
    { href: ancla("acompanamiento"), label: t("metodo"), activo: false },
    { href: ancla("planes"), label: t("planes"), activo: false },
    { href: contacto, label: t("contacto"), activo: false },
  ];
  const otraPagina = (idioma: string) =>
    rutasDelSitio(idioma)[activa === "club" ? "club" : "inicio"];

  return (
    <header className="tq-header">
      <nav aria-label={t("principal")} className="tq-nav">
        <a aria-label={t("logo")} href={rutas.inicio} className="tq-logo">
          TOQIA<span>.</span>
        </a>

        <div className="r-hide tq-links">
          {enlaces.map((e) => (
            <a
              key={e.label}
              href={e.href}
              className={e.activo ? "is-current" : undefined}
              aria-current={e.activo ? "page" : undefined}
            >
              {e.label}
            </a>
          ))}
        </div>

        <details className="tq-idioma r-hide" data-cerrable="">
          <summary aria-label={t("idioma")}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" /></svg>
            {rutas.idioma.toUpperCase()}
          </summary>
          <div>
            {IDIOMAS.map((i) => (
              <a key={i} href={otraPagina(i)} hrefLang={i} lang={i} className={i === rutas.idioma ? "is-current" : undefined}>
                {NOMBRE_DE_IDIOMA[i]}
              </a>
            ))}
          </div>
        </details>

        <a className="btn r-hide tq-cta" href={contacto}>
          {t("cta")}
        </a>

        <details className="r-menu tq-menu">
          <summary aria-label={t("abrirMenu")}>
            <svg aria-hidden="true" fill="none" height="20" stroke="#F7F5EF" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24" width="20"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
          </summary>
          <div>
            {enlaces.map((e) => (
              <a key={e.label} href={e.href} className={e.activo ? "is-current" : undefined}>
                {e.label}
              </a>
            ))}
            <p className="tq-menu-idiomas">
              {IDIOMAS.map((i) => (
                <a key={i} href={otraPagina(i)} hrefLang={i} lang={i} className={i === rutas.idioma ? "is-current" : undefined}>
                  {i.toUpperCase()}
                </a>
              ))}
            </p>
            <a href={contacto} className="tq-menu-cta">
              {t("cta")}
            </a>
          </div>
        </details>
      </nav>
    </header>
  );
}
