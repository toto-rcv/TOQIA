import { getTranslations } from "next-intl/server";

import "./sitio-404.css";

import { Cabecera } from "./cabecera";
import { Movimiento } from "./movimiento";
import { Pie } from "./pie";
import { rutasDelSitio } from "./rutas";

/**
 * La página de "no encontrada" de todo TOQIA, en el idioma de la visita.
 *
 * La usan tres puertas: `[locale]/not-found.tsx` (una ruta inexistente dentro
 * del sitio, como `/es/algo`), `global-not-found.tsx` (cualquier otra URL que
 * no existe) y `(app)/not-found.tsx` (un `notFound()` en el área interna).
 */
export async function Pagina404({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Sitio404" });
  const rutas = rutasDelSitio(locale);

  const atajos = [
    { href: rutas.inicio, titulo: t("atajos.inicio.titulo"), texto: t("atajos.inicio.texto") },
    { href: rutas.club, titulo: t("atajos.club.titulo"), texto: t("atajos.club.texto") },
    { href: `${rutas.inicio}#planes`, titulo: t("atajos.planes.titulo"), texto: t("atajos.planes.texto") },
    { href: `${rutas.inicio}#contacto`, titulo: t("atajos.demo.titulo"), texto: t("atajos.demo.texto") },
  ];

  return (
    <div className="tq404-pagina">
      <Cabecera locale={locale} activa={null} />

      <main className="tq404">
        <div aria-hidden="true" className="tq404-luz tq404-luz-a" />
        <div aria-hidden="true" className="tq404-luz tq404-luz-b" />

        <div className="tq404-in">
          {/* El 0 es un anillo NFC que emite y no recibe respuesta. */}
          <div className="tq404-num" role="img" aria-label={t("codigo")}>
            <span className="tq404-d tq404-d1">4</span>
            <span className="tq404-anillo">
              <span className="tq404-onda" />
              <span className="tq404-onda" />
              <span className="tq404-onda" />
              <span className="tq404-nucleo">
                <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                  <path d="M6.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M9.8 6a8.5 8.5 0 0 1 0 12" />
                  <path d="M13.1 3.5a12 12 0 0 1 0 17" />
                  <path className="tq404-corte" d="M16.5 7.5l4 9" />
                </svg>
              </span>
            </span>
            <span className="tq404-d tq404-d2">4</span>
          </div>

          <p className="tq404-kicker">{t("kicker")}</p>
          <h1 className="tq404-titulo">{t("titulo")}</h1>
          <p className="tq404-texto">{t("texto")}</p>

          <div className="tq404-ctas">
            <a className="tq404-btn tq404-btn-1" href={rutas.inicio}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
              {t("volver")}
            </a>
            <a className="tq404-btn tq404-btn-2" href={rutas.club}>
              {t("club")}
            </a>
          </div>

          <nav aria-label={t("atajos.titulo")} className="tq404-atajos">
            <p>{t("atajos.titulo")}</p>
            <ul>
              {atajos.map((a, i) => (
                <li key={a.href} style={{ animationDelay: `${0.75 + i * 0.08}s` }}>
                  <a href={a.href}>
                    <span>
                      <strong>{a.titulo}</strong>
                      <small>{a.texto}</small>
                    </span>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <p className="tq404-nota">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 16h.01" /></svg>
            {t("nota")}
          </p>
        </div>
      </main>

      <Pie locale={locale} conContacto={false} />
      <Movimiento />
    </div>
  );
}
