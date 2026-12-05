"use client";

import { useState, type CSSProperties } from "react";

export type Sector = {
  clave: string;
  total: number;
  label: string;
  nombre: string;
  regla: string;
  premio: string;
};

type Textos = {
  grupo: string;
  ejemplo: string;
  sumar: string;
  canjear: string;
  nota: string;
  /** Con {premio}. */
  faltaUno: string;
  /** Con {n} y {premio}. */
  faltanVarios: string;
  /** Con {premio}. */
  desbloqueada: string;
  canjeada: string;
};

type Estado = { sector: number; sellos: number; ultimo: number; canjeada: boolean };

const boton: CSSProperties = {
  border: 0,
  borderRadius: 999,
  padding: "15px 18px",
  font: "600 15px var(--font-geist-sans), sans-serif",
  cursor: "pointer",
};

export function SimuladorClubCliente({ sectores, textos }: { sectores: Sector[]; textos: Textos }) {
  const [st, setSt] = useState<Estado>({ sector: 0, sellos: sectores[0].total - 3, ultimo: -1, canjeada: false });
  const p = sectores[st.sector];
  const faltan = p.total - st.sellos;
  const completa = faltan === 0;

  let mensaje =
    faltan === 1
      ? textos.faltaUno.replace("{premio}", p.premio)
      : textos.faltanVarios.replace("{n}", String(faltan)).replace("{premio}", p.premio);
  if (completa) mensaje = textos.desbloqueada.replace("{premio}", p.premio);
  else if (st.canjeada && st.sellos === 0) mensaje = textos.canjeada;

  return (
    <div style={{ background: "#fff", borderRadius: 28, padding: 28, boxShadow: "0 30px 60px -30px rgba(15,27,36,.35)" }}>
      <div aria-label={textos.grupo} role="group" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {sectores.map((s, i) => (
          <button
            key={s.clave}
            type="button"
            className={i === st.sector ? "chip act" : "chip"}
            aria-pressed={i === st.sector}
            onClick={() => setSt({ sector: i, sellos: s.total - 3, ultimo: -1, canjeada: false })}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", color: "#1C6B57", marginTop: 24 }}>{textos.ejemplo}</p>
      <p style={{ fontWeight: 700, fontSize: 26, marginTop: 4 }}>{p.nombre}</p>
      <p style={{ fontSize: 15, color: "#52616A", marginTop: 4 }}>{p.regla}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
        {Array.from({ length: p.total }, (_, i) => {
          const on = i < st.sellos;
          return (
            <span key={`${st.sector}-${i}-${on}`} className={"stp" + (on ? " on" : "") + (i === st.ultimo ? " pop" : "")}>
              {on ? "✓" : String(i + 1)}
            </span>
          );
        })}
      </div>
      <div style={{ height: 8, background: "#E4F3EC", borderRadius: 99, marginTop: 22, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${Math.round((st.sellos / p.total) * 100)}%`, background: "#1C6B57", borderRadius: 99, transition: "width .4s" }} />
      </div>
      <p aria-live="polite" style={{ fontSize: 15, fontWeight: 600, marginTop: 14, minHeight: 22 }}>
        {mensaje}
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
        <button
          className="btn"
          type="button"
          disabled={completa}
          style={{ ...boton, flex: "1 1 180px", background: "#9FE3CC", color: "#13202A" }}
          onClick={() => st.sellos < p.total && setSt({ ...st, ultimo: st.sellos, sellos: st.sellos + 1, canjeada: false })}
        >
          {textos.sumar}
        </button>
        <button
          className="btn"
          type="button"
          disabled={!completa}
          style={{ ...boton, flex: "1 1 140px", background: "#13202A", color: "#fff" }}
          onClick={() => completa && setSt({ sector: st.sector, sellos: 0, ultimo: -1, canjeada: true })}
        >
          {textos.canjear}
        </button>
      </div>
      <p style={{ fontSize: 12, color: "#52616A", marginTop: 14 }}>{textos.nota}</p>
    </div>
  );
}
