"use client";

import { Link2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";

import { vincularConCodigo } from "./actions";

/**
 * Vincular esta caja con el código del panel. Si se llegó escaneando el QR
 * del panel, el código ya viene en la URL y se envía solo.
 */
export function VincularCaja({ codigoInicial }: { codigoInicial: string | null }) {
  const t = useTranslations("ClubCaja");
  const router = useRouter();
  const [valor, setValor] = React.useState(formatear(codigoInicial ?? ""));
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();
  const enviado = React.useRef(false);

  const enviar = React.useCallback(
    (codigo: string) => {
      iniciar(async () => {
        setError(null);
        const r = await vincularConCodigo(codigo);
        if (!r.ok) return setError(r.error);
        router.replace("/validar");
        router.refresh();
      });
    },
    [router]
  );

  React.useEffect(() => {
    if (codigoInicial && !enviado.current) {
      enviado.current = true;
      enviar(codigoInicial);
    }
  }, [codigoInicial, enviar]);

  return (
    <form
      className="space-y-3 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        enviar(valor);
      }}
    >
      <label htmlFor="caja-vinculo" className="block text-[13px] font-semibold text-[#94A8BE]">
        {t("codigoVinculo")}
      </label>
      <input
        id="caja-vinculo"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        placeholder="ABCD-2345"
        value={valor}
        onChange={(e) => setValor(formatear(e.target.value))}
        className="h-14 w-full rounded-2xl border border-[#133448] bg-[#071B2A] px-4 text-center font-mono text-[24px] tracking-[0.18em] text-[#F0F7FF] outline-none focus:border-[#03CBFD]"
      />
      {error ? (
        <p role="alert" className="rounded-xl border border-[#5B2230] bg-[#2A0F17] px-3 py-2 text-[13.5px] text-[#FFB4C2]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pendiente || valor.replace(/[^0-9A-Z]/g, "").length !== 8}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#03CBFD] px-6 text-[15px] font-semibold text-[#020C16] disabled:opacity-50"
      >
        <Link2 className="size-4" aria-hidden />
        {pendiente ? t("vinculando") : t("vincularCaja")}
      </button>
    </form>
  );
}

/** "abcd2345" → "ABCD-2345", tal como se ve en el panel. */
function formatear(texto: string): string {
  const limpio = texto.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8);
  return limpio.length > 4 ? `${limpio.slice(0, 4)}-${limpio.slice(4)}` : limpio;
}
