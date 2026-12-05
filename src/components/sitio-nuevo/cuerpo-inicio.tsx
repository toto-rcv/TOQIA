/* eslint-disable */
// GENERADO a partir del diseño elegido (inicio.html). Los textos viven en
// messages/*.json, en "SitioInicio". Para cambiar un texto, editá los JSON; para
// cambiar la maqueta, regenerá este archivo o editalo a mano.
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";

import { Cabecera } from "./cabecera";
import { Pie } from "./pie";
import { FormularioDemo } from "./formulario-demo";
import { Movimiento } from "./movimiento";

import { rutasDelSitio } from "./rutas";

export async function CuerpoInicio({ locale }: { locale: string }) {
  const t = await getTranslations("SitioInicio");
  const rutas = rutasDelSitio(locale);
  return (
    <div
      style={{
        width: "100%",
        fontFamily: "var(--font-geist-sans), 'SF Pro Display', 'Helvetica Neue', sans-serif",
        color: "#F7F5EF",
        background: "#13202A",
        overflowX: "clip",
      }}
    >
      <div
        style={{
          background: "#E4F3EC",
          color: "#13202A",
          textAlign: "center",
          fontSize: "13px",
          padding: "8px 16px",
        }}
      >
        {t("promo.t01")} <strong>{t("promo.t02")}</strong> {"·"}{" "}
        <a href="#planes" style={{ fontWeight: "650", color: "#086f75" }}>
          {t("promo.t03")}
        </a>
      </div>
      <Cabecera locale={locale} activa="inicio" />
      <section aria-label={t("inicio.t01")} className="hybrid-hero" id="inicio">
        <div className="hybrid-grid">
          <div className="hybrid-copy">
            <p className="hybrid-kicker">{t("inicio.t02")}</p>
            <h1 className="m-split">
              <span className="m-line">
                <span className="m-line-in" style={{ "--m-delay": "0.12s" } as CSSProperties}>
                  {t("inicio.t03")}
                </span>
              </span>
              <span className="m-line">
                <span className="m-line-in" style={{ "--m-delay": "0.24s" } as CSSProperties}>
                  {t("inicio.t04")}
                </span>
              </span>
              <span className="m-line">
                <span className="m-line-in" style={{ "--m-delay": "0.36s" } as CSSProperties}>
                  <span className="hybrid-gradient">{t("inicio.t05")}</span>
                </span>
              </span>
            </h1>
            <p className="intro">{t("inicio.t06")}</p>
            <p className="v4-promise">{t("inicio.t07")}</p>
            <div className="hybrid-actions">
              <a className="hybrid-primary btn" href="#contacto">
                {t("inicio.t08")}
              </a>
              <a className="hybrid-secondary btn" href="#soluciones">
                {t("inicio.t09")}
              </a>
            </div>
            <div className="v6-jumps">
              <a href="#acompanamiento">{t("inicio.t10")}</a>
              <a href={rutas.club}>{t("inicio.t11")}</a>
            </div>
            <div className="hybrid-price">
              <strong>{"29,90 €"}</strong>
              <span>{t("inicio.t12")}</span>
            </div>
            <p className="hybrid-trust">
              {t("inicio.t13")}
              <br />
              {t("inicio.t14")}
            </p>
          </div>
          <div className="hybrid-mosaic">
            <article className="hybrid-tile hybrid-main">
              <div>
                <div className="tagline">{t("inicio.t15")}</div>
                <h3>
                  {t("inicio.t16")}
                  <br />
                  {t("inicio.t17")}
                </h3>
                <p>{t("inicio.t18")}</p>
                <img
                  alt={t("inicio.t19")}
                  className="hybrid-bracelet"
                  src="/sitio/pulsera-toqia.webp"
                />
              </div>
              <div aria-label={t("inicio.t20")} className="eco-flow">
                <div className="eco-node">
                  <b>{t("inicio.t21")}</b>
                  <small>{t("inicio.t22")}</small>
                </div>
                <div aria-hidden="true" className="eco-arrow">
                  {"↓"}
                </div>
                <div className="eco-node eco-core">
                  <b>{t("inicio.t23")}</b>
                  <small>{t("inicio.t24")}</small>
                </div>
                <div aria-hidden="true" className="eco-arrow">
                  {"↓"}
                </div>
                <div className="eco-actions">
                  <span>{t("inicio.t25")}</span>
                  <span>{t("inicio.t26")}</span>
                  <span>{t("inicio.t27")}</span>
                  <span>{t("inicio.t28")}</span>
                </div>
                <p className="hybrid-caption">{t("inicio.t29")}</p>
              </div>
            </article>
            <article className="hybrid-tile hybrid-review">
              <div className="tagline">{t("inicio.t30")}</div>
              <h3>{t("inicio.t31")}</h3>
              <p>{t("inicio.t32")}</p>
              <div aria-hidden="true" className="hybrid-stars">
                <span style={{ "--m-delay": "0.00s" } as CSSProperties}>{"★"}</span>
                <span style={{ "--m-delay": "0.09s" } as CSSProperties}>{"★"}</span>
                <span style={{ "--m-delay": "0.18s" } as CSSProperties}>{"★"}</span>
                <span style={{ "--m-delay": "0.27s" } as CSSProperties}>{"★"}</span>
                <span style={{ "--m-delay": "0.36s" } as CSSProperties}>{"★"}</span>
              </div>
              <div className="hybrid-mini">
                <b>{t("inicio.t33")}</b> {t("inicio.t34")}
              </div>
            </article>
            <article className="hybrid-tile hybrid-team">
              <div className="tagline">{t("inicio.t35")}</div>
              <h3>{t("inicio.t36")}</h3>
              <p>{t("inicio.t37")}</p>
              <div aria-hidden="true" className="hybrid-stamps">
                <span className="done">{"✓"}</span>
                <span className="done">{"✓"}</span>
                <span className="done">{"✓"}</span>
                <span>{"4"}</span>
                <span>{"5"}</span>
              </div>
              <a className="v5-link" href={rutas.club}>
                {t("inicio.t38")}
              </a>
            </article>
            <article className="hybrid-tile hybrid-week">
              <div>
                <div className="tagline">{t("inicio.t39")}</div>
                <h3>{t("inicio.t40")}</h3>
                <p>{t("inicio.t41")}</p>
              </div>
              <div className="week-items">
                <span>{t("inicio.t42")}</span>
                <span>{t("inicio.t43")}</span>
                <span>{t("inicio.t44")}</span>
                <span>{t("inicio.t45")}</span>
              </div>
            </article>
          </div>
        </div>
      </section>
      <section aria-labelledby="service-title" className="service-real" id="servicio-real">
        <div className="service-wrap">
          <div className="service-lead">
            <div>
              <p className="service-kicker">{t("servicioReal.t01")}</p>
              <h2 id="service-title">{t("servicioReal.t02")}</h2>
            </div>
            <p>{t("servicioReal.t03")}</p>
          </div>
          <div className="v6-points">
            <div>
              <strong>{t("servicioReal.t04")}</strong>
              <p>{t("servicioReal.t05")}</p>
            </div>
            <div>
              <strong>{t("servicioReal.t06")}</strong>
              <p>{t("servicioReal.t07")}</p>
            </div>
            <div>
              <strong>{t("servicioReal.t08")}</strong>
              <p>{t("servicioReal.t09")}</p>
            </div>
            <div>
              <strong>{t("servicioReal.t10")}</strong>
              <p>{t("servicioReal.t11")}</p>
            </div>
          </div>
          <div className="service-foot">
            <strong>{t("servicioReal.t12")}</strong>
            <a href="#soluciones">{t("servicioReal.t13")}</a>
          </div>
        </div>
      </section>
      <section
        className="r-sec sc-claro"
        id="soluciones"
        style={{ background: "#FFFFFF", color: "#13202A", padding: "112px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div className="rv">
            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                letterSpacing: ".2em",
                color: "#1C6B57",
                textTransform: "uppercase",
              }}
            >
              {t("soluciones.t01")}
            </p>
            <h2
              className="r-h2"
              style={{
                fontSize: "52px",
                lineHeight: "1.04",
                fontWeight: "700",
                marginTop: "14px",
                maxWidth: "760px",
                color: "#13202A",
              }}
            >
              {t("soluciones.t02")}
            </h2>
            <p
              style={{
                fontSize: "18px",
                lineHeight: "1.6",
                color: "#52616A",
                marginTop: "16px",
                maxWidth: "620px",
              }}
            >
              {t("soluciones.t03")}
            </p>
          </div>
          <div
            aria-hidden="true"
            style={{
              height: "2px",
              background: "#E3E0D8",
              marginTop: "52px",
              position: "relative",
            }}
          >
            <div className="pg-line gbtn" style={{ position: "absolute", inset: "0" }}></div>
          </div>
          <ul
            className="r-g1"
            style={{
              listStyle: "none",
              margin: "28px 0 0",
              padding: "0",
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: "16px",
            }}
          >
            <li
              className="clift rv"
              style={{
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "18px",
                padding: "30px",
              }}
            >
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: ".14em",
                  color: "#1C6B57",
                }}
              >
                {t("soluciones.t04")}
              </p>
              <h3 style={{ fontSize: "24px", marginTop: "16px" }}>{t("soluciones.t05")}</h3>
              <p
                style={{ color: "#52616A", lineHeight: "1.6", marginTop: "10px", fontSize: "15px" }}
              >
                {t("soluciones.t06")}
              </p>
            </li>
            <li
              className="clift rv"
              style={{
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "18px",
                padding: "30px",
              }}
            >
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: ".14em",
                  color: "#1C6B57",
                }}
              >
                {t("soluciones.t07")}
              </p>
              <h3 style={{ fontSize: "24px", marginTop: "16px" }}>{t("soluciones.t08")}</h3>
              <p
                style={{ color: "#52616A", lineHeight: "1.6", marginTop: "10px", fontSize: "15px" }}
              >
                {t("soluciones.t09")}
              </p>
            </li>
            <li
              className="clift rv"
              style={{
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "18px",
                padding: "30px",
              }}
            >
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: ".14em",
                  color: "#1C6B57",
                }}
              >
                {t("soluciones.t10")}
              </p>
              <h3 style={{ fontSize: "24px", marginTop: "16px" }}>{t("soluciones.t11")}</h3>
              <p
                style={{ color: "#52616A", lineHeight: "1.6", marginTop: "10px", fontSize: "15px" }}
              >
                {t("soluciones.t12")}
              </p>
              <a
                href={rutas.club}
                style={{
                  display: "inline-block",
                  marginTop: "16px",
                  fontWeight: "600",
                  fontSize: "14px",
                  color: "#1C6B57",
                }}
              >
                {t("soluciones.t13")}
              </a>
            </li>
            <li
              className="clift rv"
              style={{
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "18px",
                padding: "30px",
              }}
            >
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: ".14em",
                  color: "#1C6B57",
                }}
              >
                {t("soluciones.t14")}
              </p>
              <h3 style={{ fontSize: "24px", marginTop: "16px" }}>{t("soluciones.t15")}</h3>
              <p
                style={{ color: "#52616A", lineHeight: "1.6", marginTop: "10px", fontSize: "15px" }}
              >
                {t("soluciones.t16")}
              </p>
            </li>
          </ul>
          <div className="v4-mini" id="como-funciona">
            <div>
              <strong>{t("soluciones.t17")}</strong>
              <p>{t("soluciones.t18")}</p>
            </div>
            <div id="sectores">
              <strong>{t("soluciones.t19")}</strong>
              <p>{t("soluciones.t20")}</p>
            </div>
          </div>
        </div>
      </section>
      <section
        className="r-sec"
        id="acompanamiento"
        style={{ background: "#13202A", color: "#F7F5EF", padding: "64px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div className="rv">
            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                letterSpacing: ".2em",
                color: "#3FB28F",
                textTransform: "uppercase",
              }}
            >
              {t("acompanamiento.t01")}
            </p>
            <h2
              className="r-h2"
              style={{
                fontSize: "52px",
                lineHeight: "1.04",
                fontWeight: "700",
                marginTop: "14px",
                maxWidth: "760px",
                color: "#F7F5EF",
              }}
            >
              {t("inicio.t07")}
            </h2>
            <p
              style={{
                fontSize: "18px",
                lineHeight: "1.6",
                color: "#AEBFC6",
                marginTop: "16px",
                maxWidth: "620px",
              }}
            >
              {t("acompanamiento.t02")}
            </p>
          </div>
          <div
            aria-hidden="true"
            style={{
              height: "2px",
              background: "#2A3B47",
              marginTop: "32px",
              position: "relative",
            }}
          >
            <div className="pg-line gbtn" style={{ position: "absolute", inset: "0" }}></div>
          </div>
          <div className="v5-method">
            <div className="rv">
              <p className="gt" style={{ fontSize: "38px", fontWeight: "700" }}>
                {"01"}
              </p>
              <h3 style={{ fontSize: "21px", marginTop: "6px" }}>{t("acompanamiento.t03")}</h3>
              <p
                style={{ color: "#AEBFC6", fontSize: "15px", lineHeight: "1.55", marginTop: "8px" }}
              >
                {t("acompanamiento.t04")}
              </p>
            </div>
            <div className="rv">
              <p className="gt" style={{ fontSize: "38px", fontWeight: "700" }}>
                {"02"}
              </p>
              <h3 style={{ fontSize: "21px", marginTop: "6px" }}>{t("acompanamiento.t05")}</h3>
              <p
                style={{ color: "#AEBFC6", fontSize: "15px", lineHeight: "1.55", marginTop: "8px" }}
              >
                {t("acompanamiento.t06")}
              </p>
            </div>
            <div className="rv">
              <p className="gt" style={{ fontSize: "38px", fontWeight: "700" }}>
                {"03"}
              </p>
              <h3 style={{ fontSize: "21px", marginTop: "6px" }}>{t("acompanamiento.t07")}</h3>
              <p
                style={{ color: "#AEBFC6", fontSize: "15px", lineHeight: "1.55", marginTop: "8px" }}
              >
                {t("acompanamiento.t08")}
              </p>
            </div>
            <div className="rv">
              <p className="gt" style={{ fontSize: "38px", fontWeight: "700" }}>
                {"04"}
              </p>
              <h3 style={{ fontSize: "21px", marginTop: "6px" }}>{t("acompanamiento.t09")}</h3>
              <p
                style={{ color: "#AEBFC6", fontSize: "15px", lineHeight: "1.55", marginTop: "8px" }}
              >
                {t("acompanamiento.t10")}
              </p>
            </div>
            <div className="rv">
              <p className="gt" style={{ fontSize: "38px", fontWeight: "700" }}>
                {"05"}
              </p>
              <h3 style={{ fontSize: "21px", marginTop: "6px" }}>{t("acompanamiento.t11")}</h3>
              <p
                style={{ color: "#AEBFC6", fontSize: "15px", lineHeight: "1.55", marginTop: "8px" }}
              >
                {t("acompanamiento.t12")}
              </p>
            </div>
          </div>
          <p className="rv" style={{ fontWeight: "600", marginTop: "25px", fontSize: "16px" }}>
            {t("acompanamiento.t13")}
          </p>
        </div>
      </section>
      <section
        className="r-sec sc-claro"
        id="planes"
        style={{ background: "#FFFFFF", color: "#13202A", padding: "112px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div className="r-row" style={{ display: "flex", gap: "64px", alignItems: "center" }}>
            <div className="rv" style={{ flex: "1 1 0" }}>
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: ".2em",
                  color: "#1C6B57",
                  textTransform: "uppercase",
                }}
              >
                {t("planes.t01")}
              </p>
              <h2
                className="r-h2"
                style={{
                  fontSize: "52px",
                  lineHeight: "1.04",
                  fontWeight: "700",
                  marginTop: "14px",
                  maxWidth: "760px",
                  color: "#13202A",
                }}
              >
                {t("planes.t02")}
              </h2>
              <p
                style={{
                  fontSize: "18px",
                  lineHeight: "1.6",
                  color: "#52616A",
                  marginTop: "16px",
                  maxWidth: "620px",
                }}
              >
                {t("planes.t03")}
              </p>
            </div>
            <div
              className="rv r-fixed r-pad"
              style={{
                flex: "0 0 460px",
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "26px",
                padding: "38px",
                position: "relative",
                color: "#13202A",
              }}
            >
              <span
                className="gbtn"
                style={{
                  position: "absolute",
                  top: "-14px",
                  left: "38px",
                  fontSize: "12px",
                  fontWeight: "700",
                  borderRadius: "999px",
                  padding: "6px 12px",
                }}
              >
                {t("planes.t04")}
              </span>
              <p style={{ fontWeight: "600", fontSize: "15px", letterSpacing: ".22em" }}>
                {t("inicio.t23")}
              </p>
              <p style={{ marginTop: "10px" }}>
                <span style={{ fontWeight: "700", fontSize: "62px", letterSpacing: "-.045em" }}>
                  {"29,90 €"}
                </span>
                <span style={{ color: "#52616A", fontSize: "15px" }}> {t("planes.t05")}</span>
              </p>
              <p style={{ fontSize: "14px", color: "#52616A" }}>{t("planes.t06")}</p>
              <ul
                style={{
                  listStyle: "none",
                  padding: "0",
                  margin: "24px 0 0",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  fontSize: "15.5px",
                }}
              >
                <li style={{ display: "flex", gap: "10px" }}>
                  <span style={{ color: "#1C6B57", fontWeight: "700" }}>{"✓"}</span>
                  <span>{t("planes.t07")}</span>
                </li>
                <li style={{ display: "flex", gap: "10px" }}>
                  <span style={{ color: "#1C6B57", fontWeight: "700" }}>{"✓"}</span>
                  <span>{t("planes.t08")}</span>
                </li>
                <li style={{ display: "flex", gap: "10px" }}>
                  <span style={{ color: "#1C6B57", fontWeight: "700" }}>{"✓"}</span>
                  <span>
                    <a href={rutas.club} style={{ color: "inherit", fontWeight: "700" }}>
                      {t("soluciones.t11")}
                    </a>
                    {t("planes.t09")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "10px" }}>
                  <span style={{ color: "#1C6B57", fontWeight: "700" }}>{"✓"}</span>
                  <span>{t("planes.t10")}</span>
                </li>
                <li style={{ display: "flex", gap: "10px" }}>
                  <span style={{ color: "#1C6B57", fontWeight: "700" }}>{"✓"}</span>
                  <span>{t("planes.t11")}</span>
                </li>
              </ul>
              <a
                className="btn gbtn"
                href="#contacto"
                style={{
                  display: "block",
                  textAlign: "center",
                  marginTop: "28px",
                  textDecoration: "none",
                  fontWeight: "600",
                  padding: "16px",
                  borderRadius: "999px",
                }}
              >
                {t("inicio.t08")}
              </a>
              <p
                style={{ fontSize: "12px", color: "#52616A", marginTop: "14px", lineHeight: "1.5" }}
              >
                {t("planes.t12")}
              </p>
            </div>
          </div>
        </div>
      </section>
      <section
        className="r-sec sc-claro"
        id="preguntas"
        style={{ background: "#F7F5F0", color: "#13202A", padding: "112px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div style={{ maxWidth: "820px", margin: "0 auto" }}>
            <h2
              className="rv r-h2"
              style={{ fontSize: "50px", fontWeight: "700", textAlign: "center" }}
            >
              {t("preguntas.t01")}
            </h2>
            <div
              style={{ marginTop: "40px", display: "flex", flexDirection: "column", gap: "10px" }}
            >
              <details
                className="rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "16px",
                  padding: "20px 24px",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "16px",
                    fontWeight: "600",
                    fontSize: "17px",
                  }}
                >
                  {t("preguntas.t02")}
                  <span
                    aria-hidden="true"
                    className="plus"
                    style={{ fontSize: "22px", color: "#1C6B57" }}
                  >
                    {"+"}
                  </span>
                </summary>
                <p style={{ color: "#52616A", lineHeight: "1.65", marginTop: "12px" }}>
                  {t("preguntas.t03")}
                </p>
              </details>
              <details
                className="rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "16px",
                  padding: "20px 24px",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "16px",
                    fontWeight: "600",
                    fontSize: "17px",
                  }}
                >
                  {t("preguntas.t04")}
                  <span
                    aria-hidden="true"
                    className="plus"
                    style={{ fontSize: "22px", color: "#1C6B57" }}
                  >
                    {"+"}
                  </span>
                </summary>
                <p style={{ color: "#52616A", lineHeight: "1.65", marginTop: "12px" }}>
                  {t("preguntas.t05")}
                </p>
              </details>
              <details
                className="rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "16px",
                  padding: "20px 24px",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "16px",
                    fontWeight: "600",
                    fontSize: "17px",
                  }}
                >
                  {t("preguntas.t06")}
                  <span
                    aria-hidden="true"
                    className="plus"
                    style={{ fontSize: "22px", color: "#1C6B57" }}
                  >
                    {"+"}
                  </span>
                </summary>
                <p style={{ color: "#52616A", lineHeight: "1.65", marginTop: "12px" }}>
                  {t("preguntas.t07")}
                </p>
              </details>
              <details
                className="rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "16px",
                  padding: "20px 24px",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "16px",
                    fontWeight: "600",
                    fontSize: "17px",
                  }}
                >
                  {t("preguntas.t08")}
                  <span
                    aria-hidden="true"
                    className="plus"
                    style={{ fontSize: "22px", color: "#1C6B57" }}
                  >
                    {"+"}
                  </span>
                </summary>
                <p style={{ color: "#52616A", lineHeight: "1.65", marginTop: "12px" }}>
                  {t("preguntas.t09")}
                </p>
              </details>
              <details
                className="rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "16px",
                  padding: "20px 24px",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "16px",
                    fontWeight: "600",
                    fontSize: "17px",
                  }}
                >
                  {t("preguntas.t10")}
                  <span
                    aria-hidden="true"
                    className="plus"
                    style={{ fontSize: "22px", color: "#1C6B57" }}
                  >
                    {"+"}
                  </span>
                </summary>
                <p style={{ color: "#52616A", lineHeight: "1.65", marginTop: "12px" }}>
                  {t("preguntas.t11")}
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>
      <section
        className="r-sec"
        id="contacto"
        style={{
          background: "#13202A",
          padding: "112px 40px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "-15%",
            bottom: "-40%",
            width: "60%",
            height: "120%",
            background: "radial-gradient(closest-side, rgba(46,156,126,.18), transparent)",
          }}
        ></div>
        <div
          className="r-row"
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "flex",
            gap: "64px",
            alignItems: "center",
            position: "relative",
          }}
        >
          <div className="rv" style={{ flex: "1 1 0" }}>
            <h2
              className="r-h2"
              style={{ fontSize: "56px", lineHeight: "1.04", fontWeight: "700" }}
            >
              {t("contacto.t01")}
            </h2>
            <p style={{ fontSize: "20px", color: "#AEBFC6", marginTop: "18px" }}>
              {t("contacto.t02")}
            </p>
            <p
              style={{
                fontSize: "16px",
                lineHeight: "1.65",
                color: "#AEBFC6",
                marginTop: "22px",
                maxWidth: "470px",
              }}
            >
              {t("contacto.t03")}
            </p>
          </div>
          <FormularioDemo
            className="rv r-fixed r-pad"
            style={{
              flex: "0 0 460px",
              background: "#1A2A35",
              border: "1px solid #2A3B47",
              borderRadius: "24px",
              padding: "32px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          />
        </div>
      </section>
      <Pie locale={locale} />
      <Movimiento />
    </div>
  );
}
