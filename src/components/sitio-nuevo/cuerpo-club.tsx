/* eslint-disable */
// GENERADO a partir del diseño elegido (club.html). Los textos viven en
// messages/*.json, en "SitioClub". Para cambiar un texto, editá los JSON; para
// cambiar la maqueta, regenerá este archivo o editalo a mano.
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";

import { Cabecera } from "./cabecera";
import { Pie } from "./pie";
import { FormularioDemo } from "./formulario-demo";
import { Movimiento } from "./movimiento";
import { SimuladorClub } from "./simulador-club";
import { rutasDelSitio } from "./rutas";

export async function CuerpoClub({ locale }: { locale: string }) {
  const t = await getTranslations("SitioClub");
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
        {t("promo.t01")} <b>{t("promo.t02")}</b>
        {t("promo.t03")}{" "}
        <a href={rutas.club} style={{ color: "#1C6B57", fontWeight: "700" }}>
          {t("promo.t04")}
        </a>
      </div>
      <Cabecera locale={locale} activa="club" />
      <section
        className="r-sec"
        id="inicio"
        style={{
          background: "radial-gradient(900px 600px at 72% 45%, #1A2F3B, #13202A 65%)",
          padding: "40px 40px",
          overflow: "hidden",
        }}
      >
        <div
          className="r-row"
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            gap: "30px",
          }}
        >
          <div className="r-fixed" style={{ flex: "0 0 580px" }}>
            <p
              style={{
                fontSize: "13px",
                fontWeight: "600",
                letterSpacing: ".2em",
                color: "#3FB28F",
              }}
            >
              {t("inicio.t01")}
            </p>
            <h1
              className="r-h1 m-split"
              style={{
                animationDelay: ".1s",
                fontSize: "66px",
                lineHeight: "1",
                fontWeight: "700",
                marginTop: "20px",
                maxWidth: "640px",
              }}
            >
              <span className="m-line">
                <span className="m-line-in" style={{ "--m-delay": "0.12s" } as CSSProperties}>
                  {t("inicio.t02")} <span className="gt">{t("inicio.t03")}</span>
                </span>
              </span>
            </h1>
            <p
              style={{
                animationDelay: ".25s",
                fontSize: "18px",
                lineHeight: "1.65",
                color: "#AEBFC6",
                marginTop: "24px",
                maxWidth: "540px",
              }}
            >
              {t("inicio.t04")}
            </p>
            <div style={{ animationDelay: ".4s" }}>
              <div
                className="r-row"
                style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "34px" }}
              >
                <a
                  className="btn gbtn"
                  href="#simulador"
                  style={{
                    textDecoration: "none",
                    fontWeight: "600",
                    fontSize: "16px",
                    padding: "16px 28px",
                    borderRadius: "999px",
                  }}
                >
                  {t("inicio.t05")}
                </a>
                <a
                  className="btn"
                  href={`${rutas.inicio}#contacto`}
                  style={{
                    border: "1px solid #3A505D",
                    color: "#F7F5EF",
                    textDecoration: "none",
                    fontWeight: "500",
                    fontSize: "16px",
                    padding: "15px 26px",
                    borderRadius: "999px",
                  }}
                >
                  {t("inicio.t06")}
                </a>
              </div>
            </div>
            <p
              style={{
                animationDelay: ".5s",
                fontSize: "13px",
                color: "#AEBFC6",
                marginTop: "22px",
              }}
            >
              {t("inicio.t07")}
            </p>
          </div>
          <div className="r-show" style={{ margin: "8px auto 0" }}>
            <div
              style={{
                width: "260px",
                borderRadius: "44px",
                background: "#22323D",
                padding: "11px",
                boxShadow:
                  "0 50px 80px -30px rgba(0,0,0,.85), inset 0 0 0 1px rgba(255,255,255,.1)",
              }}
            >
              <div
                style={{
                  background: "#fff",
                  borderRadius: "34px",
                  padding: "24px 18px",
                  color: "#13202A",
                  textAlign: "center",
                }}
              >
                <p
                  style={{
                    fontSize: "10.5px",
                    fontWeight: "700",
                    letterSpacing: ".14em",
                    color: "#1C6B57",
                  }}
                >
                  {t("inicio.t08")}
                </p>
                <p style={{ fontWeight: "700", fontSize: "19px", marginTop: "4px" }}>
                  {t("inicio.t09")}
                </p>
                <p style={{ fontSize: "12.5px", color: "#52616A" }}>{t("inicio.t10")}</p>
                <div
                  style={{
                    position: "relative",
                    width: "171px",
                    height: "171px",
                    margin: "18px auto 0",
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pg-spin"
                    style={{
                      position: "absolute",
                      inset: "-7px",
                      borderRadius: "22px",
                      background:
                        "conic-gradient(from var(--m-a,0deg),#2E9C7E 0, #3FB28F 35%, #9FE3CC 70%, #E4F3EC 70% 100%)",
                    }}
                  ></div>
                  <div
                    style={{
                      position: "absolute",
                      inset: "0",
                      background: "#fff",
                      borderRadius: "16px",
                      padding: "12px",
                    }}
                  >
                    <svg
                      aria-label={t("inicio.t11")}
                      role="img"
                      shapeRendering="crispEdges"
                      style={{ width: "100%", height: "100%", display: "block" }}
                      viewBox="-1 -1 27 27"
                    >
                      <path
                        d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM14 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM10 1h1v1h-1zM13 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM13 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM11 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM14 8h1v1h-1zM18 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM10 9h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM21 9h1v1h-1zM24 9h1v1h-1zM1 10h1v1h-1zM2 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM9 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM1 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM8 11h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM22 11h1v1h-1zM23 11h1v1h-1zM1 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM22 12h1v1h-1zM24 12h1v1h-1zM2 13h1v1h-1zM3 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM1 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM11 14h1v1h-1zM14 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM0 15h1v1h-1zM3 15h1v1h-1zM5 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM14 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM21 15h1v1h-1zM24 15h1v1h-1zM3 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM10 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM8 17h1v1h-1zM10 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM23 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM12 18h1v1h-1zM14 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM10 19h1v1h-1zM11 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM9 20h1v1h-1zM12 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM0 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM4 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM14 21h1v1h-1zM15 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM23 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM10 23h1v1h-1zM13 23h1v1h-1zM15 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1z"
                        fill="#13202A"
                      />
                    </svg>
                  </div>
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-geist-mono), monospace",
                    fontSize: "17px",
                    fontWeight: "600",
                    letterSpacing: ".2em",
                    marginTop: "16px",
                  }}
                >
                  {t("inicio.t12")}
                </p>
                <p
                  style={{
                    fontSize: "12px",
                    color: "#1C6B57",
                    marginTop: "4px",
                    fontWeight: "600",
                  }}
                >
                  {t("inicio.t13")}
                </p>
              </div>
            </div>
          </div>
          <div
            className="r-hide"
            style={{ flex: "1", height: "700px", position: "relative", perspective: "1500px" }}
          >
            <div
              style={{
                position: "absolute",
                inset: "0",
                transformStyle: "preserve-3d",
                transform: "rotateY(-20deg) rotateX(6deg)",
              }}
            >
              <div
                className="pg-bob"
                style={{
                  position: "absolute",
                  left: "20px",
                  top: "70px",
                  transform: "translateZ(60px)",
                }}
              >
                <div
                  style={{
                    width: "270px",
                    borderRadius: "44px",
                    background: "#22323D",
                    padding: "11px",
                    boxShadow:
                      "0 50px 80px -30px rgba(0,0,0,.85), inset 0 0 0 1px rgba(255,255,255,.1)",
                  }}
                >
                  <div
                    style={{
                      background: "#fff",
                      borderRadius: "34px",
                      padding: "24px 18px",
                      color: "#13202A",
                      textAlign: "center",
                    }}
                  >
                    <p
                      style={{
                        fontSize: "10.5px",
                        fontWeight: "700",
                        letterSpacing: ".14em",
                        color: "#1C6B57",
                      }}
                    >
                      {t("inicio.t08")}
                    </p>
                    <p style={{ fontWeight: "700", fontSize: "19px", marginTop: "4px" }}>
                      {t("inicio.t09")}
                    </p>
                    <p style={{ fontSize: "12.5px", color: "#52616A" }}>{t("inicio.t10")}</p>
                    <div
                      style={{
                        position: "relative",
                        width: "178px",
                        height: "178px",
                        margin: "18px auto 0",
                      }}
                    >
                      <div
                        aria-hidden="true"
                        className="pg-spin"
                        style={{
                          position: "absolute",
                          inset: "-7px",
                          borderRadius: "22px",
                          background:
                            "conic-gradient(from var(--m-a,0deg),#2E9C7E 0, #3FB28F 35%, #9FE3CC 70%, #E4F3EC 70% 100%)",
                        }}
                      ></div>
                      <div
                        style={{
                          position: "absolute",
                          inset: "0",
                          background: "#fff",
                          borderRadius: "16px",
                          padding: "12px",
                        }}
                      >
                        <svg
                          aria-label={t("inicio.t11")}
                          role="img"
                          shapeRendering="crispEdges"
                          style={{ width: "100%", height: "100%", display: "block" }}
                          viewBox="-1 -1 27 27"
                        >
                          <path
                            d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM14 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM10 1h1v1h-1zM13 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM13 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM11 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM14 8h1v1h-1zM18 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM10 9h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM21 9h1v1h-1zM24 9h1v1h-1zM1 10h1v1h-1zM2 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM9 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM1 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM8 11h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM22 11h1v1h-1zM23 11h1v1h-1zM1 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM22 12h1v1h-1zM24 12h1v1h-1zM2 13h1v1h-1zM3 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM1 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM11 14h1v1h-1zM14 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM0 15h1v1h-1zM3 15h1v1h-1zM5 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM14 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM21 15h1v1h-1zM24 15h1v1h-1zM3 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM10 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM8 17h1v1h-1zM10 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM23 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM12 18h1v1h-1zM14 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM10 19h1v1h-1zM11 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM9 20h1v1h-1zM12 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM0 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM4 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM14 21h1v1h-1zM15 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM23 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM10 23h1v1h-1zM13 23h1v1h-1zM15 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1z"
                            fill="#13202A"
                          />
                        </svg>
                      </div>
                    </div>
                    <p
                      style={{
                        fontFamily: "var(--font-geist-mono), monospace",
                        fontSize: "17px",
                        fontWeight: "600",
                        letterSpacing: ".2em",
                        marginTop: "16px",
                      }}
                    >
                      {t("inicio.t12")}
                    </p>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "#1C6B57",
                        marginTop: "4px",
                        fontWeight: "600",
                      }}
                    >
                      {t("inicio.t13")}
                    </p>
                  </div>
                </div>
              </div>
              <div
                className="pg-bob"
                style={{
                  position: "absolute",
                  right: "-10px",
                  top: "300px",
                  animationDelay: "1.2s",
                  transform: "translateZ(140px)",
                }}
              >
                <div
                  style={{
                    width: "330px",
                    background: "#16252F",
                    border: "1px solid #2A3B47",
                    borderRadius: "22px",
                    padding: "20px",
                    boxShadow: "0 40px 70px -30px rgba(0,0,0,.85)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <b style={{ fontSize: "14px" }}>{t("inicio.t14")}</b>
                    <span
                      style={{
                        width: "32px",
                        height: "18px",
                        borderRadius: "99px",
                        background: "#9FE3CC",
                        position: "relative",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          right: "2px",
                          top: "2px",
                          width: "14px",
                          height: "14px",
                          borderRadius: "50%",
                          background: "#fff",
                        }}
                      ></span>
                    </span>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "8px",
                      marginTop: "14px",
                    }}
                  >
                    <div style={{ background: "#1E3340", borderRadius: "12px", padding: "10px" }}>
                      <p style={{ fontSize: "22px", fontWeight: "700" }} data-count="128">
                        {"128"}
                      </p>
                      <p style={{ fontSize: "11px", color: "#9DB2BA" }}>{t("inicio.t15")}</p>
                    </div>
                    <div style={{ background: "#1E3340", borderRadius: "12px", padding: "10px" }}>
                      <p
                        className="gt"
                        style={{ fontSize: "22px", fontWeight: "700" }}
                        data-count="63"
                        data-suffix=" %"
                      >
                        {"63 %"}
                      </p>
                      <p style={{ fontSize: "11px", color: "#9DB2BA" }}>{t("inicio.t16")}</p>
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: "6px",
                      height: "90px",
                      marginTop: "14px",
                      borderBottom: "1px solid #2A3B47",
                    }}
                  >
                    <div
                      className="pg-gb"
                      style={{
                        flex: "1",
                        height: "30%",
                        background: "#2E9C7E",
                        borderRadius: "4px 4px 0 0",
                      }}
                    ></div>
                    <div
                      className="pg-gb"
                      style={{
                        flex: "1",
                        height: "46%",
                        background: "#35A486",
                        borderRadius: "4px 4px 0 0",
                      }}
                    ></div>
                    <div
                      className="pg-gb"
                      style={{
                        flex: "1",
                        height: "40%",
                        background: "#3FB28F",
                        borderRadius: "4px 4px 0 0",
                      }}
                    ></div>
                    <div
                      className="pg-gb"
                      style={{
                        flex: "1",
                        height: "64%",
                        background: "#5CC6A4",
                        borderRadius: "4px 4px 0 0",
                      }}
                    ></div>
                    <div
                      className="pg-gb"
                      style={{
                        flex: "1",
                        height: "88%",
                        background: "#9FE3CC",
                        borderRadius: "4px 4px 0 0",
                      }}
                    ></div>
                  </div>
                  <p style={{ fontSize: "10px", color: "#7D8D94", marginTop: "10px" }}>
                    {t("inicio.t17")}
                  </p>
                </div>
              </div>
            </div>
            <div className="ctoast" style={{ position: "absolute", right: "40px", top: "90px" }}>
              <div
                style={{
                  background: "#fff",
                  color: "#13202A",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  boxShadow: "0 20px 40px -16px rgba(0,0,0,.6)",
                  display: "flex",
                  gap: "10px",
                  alignItems: "center",
                  fontSize: "13px",
                }}
              >
                <span
                  className="gbtn"
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "700",
                  }}
                >
                  {"+1"}
                </span>
                <span>
                  <b>{t("inicio.t18")}</b>
                  <br />
                  <span style={{ color: "#52616A" }}>{t("inicio.t19")}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section
        className="r-sec"
        id="por-que"
        style={{ background: "#f7f5f0", color: "#13202a", padding: "64px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "auto" }}>
          <p className="v6-eyebrow">{t("porQue.t01")}</p>
          <h2
            className="r-h2"
            style={{ fontSize: "clamp(32px,4vw,48px)", lineHeight: "1.1", marginTop: "12px" }}
          >
            {t("porQue.t02")}
          </h2>
          <p
            style={{
              color: "#52616a",
              fontSize: "17px",
              lineHeight: "1.6",
              marginTop: "14px",
              maxWidth: "740px",
            }}
          >
            {t("porQue.t03")}
          </p>
          <div className="v6-points">
            <div>
              <strong>{t("porQue.t04")}</strong>
              <p>{t("porQue.t05")}</p>
            </div>
            <div>
              <strong>{t("porQue.t06")}</strong>
              <p>{t("porQue.t07")}</p>
            </div>
            <div>
              <strong>{t("porQue.t08")}</strong>
              <p>{t("porQue.t09")}</p>
            </div>
          </div>
          <p style={{ marginTop: "22px" }}>
            <a href="#simulador" style={{ fontWeight: "700", color: "#1c6b57" }}>
              {t("porQue.t10")}
            </a>
          </p>
        </div>
      </section>
      <section
        className="r-sec"
        id="simulador"
        style={{ background: "#E4F3EC", color: "#13202A", padding: "112px 40px" }}
      >
        <div
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            gap: "56px",
            alignItems: "center",
          }}
        >
          <div className="rv" style={{ flex: "1 1 440px", minWidth: "0" }}>
            <p
              style={{
                fontSize: "12px",
                fontWeight: "700",
                letterSpacing: ".16em",
                color: "#1C6B57",
                textTransform: "uppercase",
              }}
            >
              {t("simulador.t01")}
            </p>
            <h2
              style={{
                fontSize: "clamp(36px, 4.4vw, 54px)",
                lineHeight: "1.04",
                fontWeight: "700",
                marginTop: "14px",
              }}
            >
              {t("simulador.t02")}
            </h2>
            <p style={{ fontSize: "17px", lineHeight: "1.6", color: "#52616A", marginTop: "18px" }}>
              {t("simulador.t03")}
            </p>
          </div>
          <div className="rv" style={{ flex: "1 1 440px", minWidth: "0" }}>
            <SimuladorClub />
          </div>
        </div>
      </section>
      <section
        className="r-sec"
        id="funcionamiento"
        style={{ background: "#13202A", color: "#F7F5EF", padding: "112px 40px" }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div className="rv" style={{ textAlign: "center", maxWidth: "820px", margin: "0 auto" }}>
            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                letterSpacing: ".2em",
                color: "#3FB28F",
              }}
            >
              {t("funcionamiento.t01")}
            </p>
            <h2
              className="r-h2"
              style={{ fontSize: "52px", lineHeight: "1.04", fontWeight: "700", marginTop: "14px" }}
            >
              {t("funcionamiento.t02")}
            </h2>
            <p style={{ fontSize: "18px", lineHeight: "1.6", color: "#AEBFC6", marginTop: "16px" }}>
              {t("funcionamiento.t03")}
            </p>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "64px",
              alignItems: "center",
              marginTop: "80px",
            }}
          >
            <div className="rv" style={{ flex: "1 1 440px", minWidth: "0" }}>
              <p
                className="gt"
                style={{ fontSize: "72px", fontWeight: "700", lineHeight: "1", opacity: ".6" }}
              >
                {"01"}
              </p>
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  letterSpacing: ".14em",
                  color: "#9FE3CC",
                  marginTop: "8px",
                }}
              >
                {t("funcionamiento.t04")}
              </p>
              <h3 style={{ fontSize: "36px", lineHeight: "1.1", marginTop: "10px" }}>
                {t("funcionamiento.t05")}
              </h3>
              <ol
                style={{
                  margin: "28px 0 0",
                  padding: "0",
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                  fontSize: "16px",
                  lineHeight: "1.5",
                  color: "#AEBFC6",
                }}
              >
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"1"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t06")}</b>{" "}
                    {t("funcionamiento.t07")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"2"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t08")}</b>{" "}
                    {t("funcionamiento.t09")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"3"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t10")}</b>{" "}
                    {t("funcionamiento.t11")}
                  </span>
                </li>
              </ol>
            </div>
            <div
              className="rv"
              style={{ flex: "1 1 380px", display: "flex", justifyContent: "center" }}
            >
              <div
                style={{
                  width: "300px",
                  borderRadius: "44px",
                  background: "#22323D",
                  padding: "12px",
                  boxShadow:
                    "0 40px 80px -30px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.08)",
                }}
              >
                <div
                  style={{
                    background: "#fff",
                    borderRadius: "34px",
                    padding: "24px 20px",
                    color: "#13202A",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      letterSpacing: ".14em",
                      color: "#1C6B57",
                    }}
                  >
                    {t("inicio.t08")}
                  </p>
                  <p style={{ fontWeight: "700", fontSize: "20px", marginTop: "4px" }}>
                    {t("inicio.t09")}
                  </p>
                  <p style={{ fontSize: "13px", color: "#52616A", marginTop: "2px" }}>
                    {t("inicio.t10")}
                  </p>
                  <div
                    style={{
                      position: "relative",
                      width: "196px",
                      height: "196px",
                      margin: "20px auto 0",
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="spin"
                      style={{
                        position: "absolute",
                        inset: "-8px",
                        borderRadius: "24px",
                        background:
                          "conic-gradient(from var(--m-a,0deg),#2E9C7E 0, #3FB28F 35%, #9FE3CC 70%, #E4F3EC 70% 100%)",
                      }}
                    ></div>
                    <div
                      style={{
                        position: "absolute",
                        inset: "0",
                        background: "#fff",
                        borderRadius: "18px",
                        padding: "14px",
                      }}
                    >
                      <svg
                        aria-label={t("inicio.t11")}
                        role="img"
                        shapeRendering="crispEdges"
                        style={{ width: "100%", height: "100%", display: "block" }}
                        viewBox="-1 -1 27 27"
                      >
                        <path
                          d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM14 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM10 1h1v1h-1zM13 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM13 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM11 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM14 8h1v1h-1zM18 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM10 9h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM21 9h1v1h-1zM24 9h1v1h-1zM1 10h1v1h-1zM2 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM9 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM1 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM8 11h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM22 11h1v1h-1zM23 11h1v1h-1zM1 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM22 12h1v1h-1zM24 12h1v1h-1zM2 13h1v1h-1zM3 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM1 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM11 14h1v1h-1zM14 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM0 15h1v1h-1zM3 15h1v1h-1zM5 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM14 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM21 15h1v1h-1zM24 15h1v1h-1zM3 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM10 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM8 17h1v1h-1zM10 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM23 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM12 18h1v1h-1zM14 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM10 19h1v1h-1zM11 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM9 20h1v1h-1zM12 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM0 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM4 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM14 21h1v1h-1zM15 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM23 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM10 23h1v1h-1zM13 23h1v1h-1zM15 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1z"
                          fill="#13202A"
                        />
                      </svg>
                    </div>
                  </div>
                  <p
                    style={{
                      fontFamily: "ui-monospace, monospace",
                      fontSize: "18px",
                      fontWeight: "600",
                      letterSpacing: ".2em",
                      marginTop: "18px",
                    }}
                  >
                    {t("inicio.t12")}
                  </p>
                  <p
                    className="blink"
                    style={{
                      fontSize: "12px",
                      color: "#1C6B57",
                      marginTop: "6px",
                      fontWeight: "600",
                    }}
                  >
                    {t("funcionamiento.t12")}
                  </p>
                  <p style={{ fontSize: "11.5px", color: "#52616A", marginTop: "4px" }}>
                    {t("funcionamiento.t13")}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap-reverse",
              gap: "64px",
              alignItems: "center",
              marginTop: "120px",
            }}
          >
            <div
              className="rv"
              style={{ flex: "1 1 380px", display: "flex", justifyContent: "center" }}
            >
              <div
                style={{
                  width: "300px",
                  borderRadius: "44px",
                  background: "#22323D",
                  padding: "12px",
                  boxShadow:
                    "0 40px 80px -30px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.08)",
                }}
              >
                <div
                  style={{
                    background: "#0F1A22",
                    borderRadius: "34px",
                    padding: "22px 18px",
                    color: "#F7F5EF",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      color: "#9DB2BA",
                    }}
                  >
                    <span>{t("funcionamiento.t14")}</span>
                    <span style={{ color: "#9FE3CC" }}>{t("funcionamiento.t15")}</span>
                  </div>
                  <div
                    style={{
                      position: "relative",
                      height: "190px",
                      borderRadius: "22px",
                      background: "#16262F",
                      marginTop: "14px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: "26px 50px",
                        border: "3px solid #9FE3CC",
                        borderRadius: "18px",
                      }}
                    ></div>
                    <div
                      aria-hidden="true"
                      className="scan"
                      style={{
                        position: "absolute",
                        left: "40px",
                        right: "40px",
                        height: "2px",
                        background: "#9FE3CC",
                        boxShadow: "0 0 18px 4px rgba(159,227,204,.55)",
                      }}
                    ></div>
                    <p
                      style={{
                        position: "absolute",
                        bottom: "10px",
                        width: "100%",
                        textAlign: "center",
                        fontSize: "12px",
                        color: "#9DB2BA",
                      }}
                    >
                      {t("funcionamiento.t16")}
                    </p>
                  </div>
                  <div
                    style={{
                      background: "#1B2E39",
                      border: "1px solid #2A4452",
                      borderRadius: "18px",
                      padding: "14px",
                      marginTop: "12px",
                    }}
                  >
                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}
                    >
                      <b>{t("funcionamiento.t17")}</b>
                      <span style={{ color: "#9FE3CC" }}>{t("funcionamiento.t18")}</span>
                    </div>
                    <div
                      style={{
                        height: "8px",
                        background: "#2A4452",
                        borderRadius: "99px",
                        marginTop: "10px",
                        overflow: "hidden",
                      }}
                    >
                      <div style={{ width: "70%", height: "100%", background: "#9FE3CC" }}></div>
                    </div>
                    <p style={{ fontSize: "12px", color: "#9DB2BA", marginTop: "6px" }}>
                      {t("funcionamiento.t19")}
                    </p>
                  </div>
                  <div
                    style={{
                      marginTop: "12px",
                      background: "#9FE3CC",
                      color: "#0F1A22",
                      textAlign: "center",
                      borderRadius: "16px",
                      padding: "15px",
                      fontWeight: "700",
                      fontSize: "15px",
                    }}
                  >
                    {t("funcionamiento.t20")}
                  </div>
                  <p
                    style={{
                      textAlign: "center",
                      fontSize: "11.5px",
                      color: "#9DB2BA",
                      marginTop: "10px",
                    }}
                  >
                    {t("funcionamiento.t21")}
                  </p>
                </div>
              </div>
            </div>
            <div className="rv" style={{ flex: "1 1 440px", minWidth: "0" }}>
              <p
                className="gt"
                style={{ fontSize: "72px", fontWeight: "700", lineHeight: "1", opacity: ".6" }}
              >
                {"02"}
              </p>
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  letterSpacing: ".14em",
                  color: "#9FE3CC",
                  marginTop: "8px",
                }}
              >
                {t("funcionamiento.t22")}
              </p>
              <h3 style={{ fontSize: "36px", lineHeight: "1.1", marginTop: "10px" }}>
                {t("funcionamiento.t23")}
              </h3>
              <ol
                style={{
                  margin: "28px 0 0",
                  padding: "0",
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                  fontSize: "16px",
                  lineHeight: "1.5",
                  color: "#AEBFC6",
                }}
              >
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"1"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t24")}</b>{" "}
                    {t("funcionamiento.t25")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"2"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t26")}</b>{" "}
                    {t("funcionamiento.t27")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"3"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t28")}</b>{" "}
                    {t("funcionamiento.t29")}
                  </span>
                </li>
              </ol>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "64px",
              alignItems: "center",
              marginTop: "120px",
            }}
          >
            <div className="rv" style={{ flex: "1 1 440px", minWidth: "0" }}>
              <p
                className="gt"
                style={{ fontSize: "72px", fontWeight: "700", lineHeight: "1", opacity: ".6" }}
              >
                {"03"}
              </p>
              <p
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  letterSpacing: ".14em",
                  color: "#9FE3CC",
                  marginTop: "8px",
                }}
              >
                {t("funcionamiento.t30")}
              </p>
              <h3 style={{ fontSize: "36px", lineHeight: "1.1", marginTop: "10px" }}>
                {t("funcionamiento.t31")}
              </h3>
              <ol
                style={{
                  margin: "28px 0 0",
                  padding: "0",
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                  fontSize: "16px",
                  lineHeight: "1.5",
                  color: "#AEBFC6",
                }}
              >
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"1"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t32")}</b>{" "}
                    {t("funcionamiento.t33")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"2"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t34")}</b>{" "}
                    {t("funcionamiento.t35")}
                  </span>
                </li>
                <li style={{ display: "flex", gap: "14px" }}>
                  <span
                    style={{
                      flex: "none",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg,#2E9C7E,#9FE3CC)",
                      color: "#13202A",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                    }}
                  >
                    {"3"}
                  </span>
                  <span>
                    <b style={{ color: "#fff" }}>{t("funcionamiento.t36")}</b>{" "}
                    {t("funcionamiento.t37")}
                  </span>
                </li>
              </ol>
            </div>
            <div
              className="rv"
              style={{
                flex: "1 1 420px",
                minWidth: "0",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: "100%",
                  maxWidth: "480px",
                  background: "#16252F",
                  border: "1px solid rgba(255,255,255,.1)",
                  borderRadius: "24px",
                  padding: "22px",
                  boxShadow: "0 40px 80px -30px rgba(0,0,0,.8)",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <b style={{ fontSize: "16px" }}>{t("funcionamiento.t38")}</b>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#AEBFC6",
                    }}
                  >
                    {t("funcionamiento.t39")}{" "}
                    <span
                      style={{
                        width: "34px",
                        height: "20px",
                        borderRadius: "99px",
                        background: "#9FE3CC",
                        position: "relative",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          right: "3px",
                          top: "3px",
                          width: "14px",
                          height: "14px",
                          borderRadius: "50%",
                          background: "#fff",
                        }}
                      ></span>
                    </span>
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "10px",
                    marginTop: "16px",
                  }}
                >
                  <div style={{ background: "#1E3340", borderRadius: "14px", padding: "12px" }}>
                    <p style={{ fontSize: "22px", fontWeight: "700" }} data-count="128">
                      {"128"}
                    </p>
                    <p style={{ fontSize: "11.5px", color: "#9DB2BA" }}>{t("inicio.t15")}</p>
                  </div>
                  <div style={{ background: "#1E3340", borderRadius: "14px", padding: "12px" }}>
                    <p style={{ fontSize: "22px", fontWeight: "700" }} data-count="412">
                      {"412"}
                    </p>
                    <p style={{ fontSize: "11.5px", color: "#9DB2BA" }}>
                      {t("funcionamiento.t40")}
                    </p>
                  </div>
                  <div style={{ background: "#1E3340", borderRadius: "14px", padding: "12px" }}>
                    <p
                      style={{ fontSize: "22px", fontWeight: "700", color: "#9FE3CC" }}
                      data-count="63"
                      data-suffix=" %"
                    >
                      {"63 %"}
                    </p>
                    <p style={{ fontSize: "11.5px", color: "#9DB2BA" }}>
                      {t("funcionamiento.t41")}
                    </p>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "8px",
                    height: "110px",
                    marginTop: "18px",
                    padding: "0 4px",
                    borderBottom: "1px solid rgba(255,255,255,.1)",
                  }}
                >
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "30%",
                      background: "#1C6B57",
                      borderRadius: "6px 6px 0 0",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "42%",
                      background: "#1C6B57",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".1s",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "38%",
                      background: "#1C6B57",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".2s",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "56%",
                      background: "#1C6B57",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".3s",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "64%",
                      background: "#1C6B57",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".4s",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "78%",
                      background: "#9FE3CC",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".5s",
                    }}
                  ></div>
                  <div
                    className="gbar"
                    style={{
                      flex: "1",
                      height: "92%",
                      background: "#9FE3CC",
                      borderRadius: "6px 6px 0 0",
                      animationDelay: ".6s",
                    }}
                  ></div>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    background: "#1E3340",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    marginTop: "16px",
                  }}
                >
                  <span style={{ fontSize: "12px", color: "#9DB2BA" }}>
                    {t("funcionamiento.t42")}
                    <br />
                    <b
                      style={{
                        fontFamily: "ui-monospace, monospace",
                        fontSize: "18px",
                        letterSpacing: ".14em",
                        color: "#fff",
                      }}
                    >
                      {t("funcionamiento.t43")}
                    </b>
                  </span>
                  <span style={{ fontSize: "11.5px", color: "#9FE3CC" }}>
                    {t("funcionamiento.t44")}
                  </span>
                </div>
                <p style={{ fontSize: "11px", color: "#9DB2BA", marginTop: "12px" }}>
                  {t("funcionamiento.t45")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section
        className="r-sec sc-claro"
        id="tus-reglas"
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
                {t("tusReglas.t01")}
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
                {t("tusReglas.t02")}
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
                {t("tusReglas.t03")}
              </p>
              <ul
                style={{
                  listStyle: "none",
                  padding: "0",
                  margin: "26px 0 0",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  fontSize: "15.5px",
                }}
              >
                <li>{t("tusReglas.t04")}</li>
                <li>{t("tusReglas.t05")}</li>
                <li>{t("tusReglas.t06")}</li>
              </ul>
            </div>
            <div
              className="rv r-fixed r-pad"
              style={{
                flex: "0 0 480px",
                background: "#fff",
                border: "1px solid #E3E0D8",
                borderRadius: "24px",
                padding: "28px 30px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <b style={{ fontSize: "17px" }}>{t("tusReglas.t07")}</b>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "13px",
                    color: "#52616A",
                  }}
                >
                  {t("funcionamiento.t39")}
                  <span
                    style={{
                      width: "36px",
                      height: "21px",
                      borderRadius: "99px",
                      background: "#9FE3CC",
                      position: "relative",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        right: "3px",
                        top: "3px",
                        width: "15px",
                        height: "15px",
                        borderRadius: "50%",
                        background: "#fff",
                      }}
                    ></span>
                  </span>
                </span>
              </div>
              <div style={{ marginTop: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t08")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {"10"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t09")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {"5,00 €"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t10")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {t("tusReglas.t11")}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t12")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {t("tusReglas.t13")}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t14")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {"10"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #E3E0D8",
                  }}
                >
                  <span style={{ fontSize: "14.5px", color: "#52616A" }}>{t("tusReglas.t15")}</span>
                  <span
                    style={{
                      background: "#F4F2EC",
                      border: "1px solid #E3E0D8",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontWeight: "600",
                      fontSize: "14.5px",
                      minWidth: "120px",
                      textAlign: "right",
                    }}
                  >
                    {t("tusReglas.t16")}
                  </span>
                </div>
              </div>
              <div
                className="gbtn"
                style={{
                  marginTop: "20px",
                  textAlign: "center",
                  borderRadius: "999px",
                  padding: "13px",
                  fontWeight: "600",
                  fontSize: "14.5px",
                }}
              >
                {t("tusReglas.t17")}
              </div>
            </div>
          </div>
          <details className="v6-details">
            <summary>{t("tusReglas.t18")}</summary>
            <ul
              className="r-g1"
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: "16px",
              }}
            >
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#2E9C7E"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <rect height="5" rx="1" width="5" x="3" y="3" />
                    <rect height="5" rx="1" width="5" x="16" y="3" />
                    <rect height="5" rx="1" width="5" x="3" y="16" />
                    <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                    <path d="M21 21v.01" />
                    <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                    <path d="M3 12h.01" />
                    <path d="M12 3h.01" />
                    <path d="M12 16v.01" />
                    <path d="M16 12h1" />
                    <path d="M21 12v.01" />
                    <path d="M12 21v-1" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t19")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t20")}
                </p>
              </li>
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#35A486"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t21")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t22")}
                </p>
              </li>
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#3FB28F"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <rect height="4" rx="1" width="18" x="3" y="8" />
                    <path d="M12 8v13" />
                    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t23")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t24")}
                </p>
              </li>
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#5CC6A4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <rect height="11" rx="2" width="18" x="3" y="11" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t25")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t26")}
                </p>
              </li>
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#9FE3CC"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <path d="M9 14 4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t27")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t28")}
                </p>
              </li>
              <li
                className="clift rv"
                style={{
                  background: "#fff",
                  border: "1px solid #E3E0D8",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    border: "1px solid #E3E0D8",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="22"
                    stroke="#2E9C7E"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                    width="22"
                  >
                    <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
                    <circle cx="16.5" cy="7.5" r=".5" />
                  </svg>
                </span>
                <h3 style={{ fontSize: "20px", marginTop: "18px" }}>{t("tusReglas.t29")}</h3>
                <p
                  style={{
                    color: "#52616A",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    marginTop: "8px",
                  }}
                >
                  {t("tusReglas.t30")}
                </p>
              </li>
            </ul>
          </details>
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
