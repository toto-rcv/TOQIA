"use client";

import * as React from "react";

/**
 * Registra qué toca el cliente en la página: la carta, los horarios, el
 * Wi-Fi, el cambio de idioma…
 *
 * Un solo escuchador para toda la página en lugar de convertir cada botón en
 * un componente de cliente: la landing sigue siendo HTML del servidor y lo
 * único que viaja al celular es este archivo. Cualquier elemento con
 * `data-evento="<tipo>"` (y opcionalmente `data-detalle`) se cuenta al tocarlo.
 *
 * El token de la interacción se guarda en `sessionStorage`: la carta y la
 * vuelta del selector de idioma no registran una interacción nueva, así que
 * no tienen token propio y usan el de la página que la persona abrió en esta
 * misma pestaña.
 *
 * Como el botón de reseña, usa `sendBeacon`: el aviso sale aunque la página se
 * esté yendo a WhatsApp o a Maps. Y nunca bloquea nada — si falla, la persona
 * llega igual a donde iba.
 */
const CLAVE = "toqia_interaccion";

export function RastreoDeEventos({ token }: { token: string | null }) {
  React.useEffect(() => {
    if (token) {
      try {
        sessionStorage.setItem(CLAVE, token);
      } catch {
        // Navegación privada sin almacenamiento: se cuenta solo en esta página.
      }
    }

    function tokenActual(): string | null {
      if (token) return token;
      try {
        return sessionStorage.getItem(CLAVE);
      } catch {
        return null;
      }
    }

    function alTocar(evento: MouseEvent) {
      const objetivo = evento.target;
      if (!(objetivo instanceof Element)) return;

      const elemento = objetivo.closest<HTMLElement>("[data-evento]");
      if (!elemento) return;
      // El idioma que ya está elegido no es un cambio.
      if (elemento.getAttribute("aria-current") === "true") return;

      const actual = tokenActual();
      if (!actual) return;

      const cuerpo = JSON.stringify({
        token: actual,
        tipo: elemento.dataset.evento,
        detalle: elemento.dataset.detalle ?? null,
      });

      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon(
            "/api/evento",
            new Blob([cuerpo], { type: "application/json" })
          );
          return;
        }
        void fetch("/api/evento", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: cuerpo,
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Silencio a propósito: la métrica nunca interrumpe a la persona.
      }
    }

    // En captura: un enlace que abre otra app puede cortar la página antes
    // de que el evento burbujee hasta el documento.
    document.addEventListener("click", alTocar, true);
    return () => document.removeEventListener("click", alTocar, true);
  }, [token]);

  return null;
}
