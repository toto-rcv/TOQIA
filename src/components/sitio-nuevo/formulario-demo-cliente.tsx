"use client";

import { useState, type CSSProperties, type FormEvent } from "react";

type Textos = {
  etiqueta: string;
  nombre: string;
  negocio: string;
  contacto: string;
  mejorar: string;
  enviar: string;
  nota: string;
  enviado: string;
  /** Con {nombre}, {negocio}, {contacto} y {mejorar}. */
  mensaje: string;
};

const campo: CSSProperties = {
  background: "#13202A",
  border: "1px solid #2A3B47",
  color: "#F7F5EF",
  borderRadius: 12,
  padding: "13px 14px",
  fontSize: 15,
};
const etiqueta: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  fontSize: 13,
  fontWeight: 500,
  color: "#AEBFC6",
};

export function FormularioDemoCliente({
  className,
  style,
  whatsapp,
  textos,
}: {
  className?: string;
  style?: CSSProperties;
  whatsapp: string;
  textos: Textos;
}) {
  const [enviado, setEnviado] = useState(false);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const valor = (k: string) => String(datos.get(k) ?? "").trim() || "—";
    const mensaje = textos.mensaje
      .replace("{nombre}", valor("nombre"))
      .replace("{negocio}", valor("negocio"))
      .replace("{contacto}", valor("contacto"))
      .replace("{mejorar}", valor("mejorar"));
    window.open(
      `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`,
      "_blank",
      "noopener"
    );
    setEnviado(true);
  }

  return (
    <form className={className} style={style} onSubmit={enviar}>
      <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".2em", color: "#3FB28F" }}>
        {textos.etiqueta}
      </p>
      <label style={etiqueta}>
        {textos.nombre}
        <input name="nombre" autoComplete="name" required style={campo} type="text" />
      </label>
      <label style={etiqueta}>
        {textos.negocio}
        <input name="negocio" autoComplete="organization" required style={campo} type="text" />
      </label>
      <label style={etiqueta}>
        {textos.contacto}
        <input name="contacto" autoComplete="email" required style={campo} type="text" />
      </label>
      <label style={etiqueta}>
        {textos.mejorar}
        <textarea name="mejorar" rows={3} style={{ ...campo, resize: "vertical" }} />
      </label>
      <button
        className="btn gbtn"
        style={{ border: 0, borderRadius: 999, padding: 16, font: "600 15px var(--font-geist-sans), sans-serif", cursor: "pointer" }}
        type="submit"
      >
        {textos.enviar}
      </button>
      <p style={{ fontSize: 12, color: "#AEBFC6" }}>{textos.nota}</p>
      {enviado ? (
        <p role="status" style={{ fontSize: 13, color: "#b4e5d6" }}>
          {textos.enviado}
        </p>
      ) : null}
    </form>
  );
}
