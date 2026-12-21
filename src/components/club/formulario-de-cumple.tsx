"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { guardarCumple } from "@/app/(app)/club/cuenta/actions";

const campo =
  "h-12 w-full rounded-xl border border-tq-cream-border bg-white px-3 text-[16px] text-tq-ink outline-none focus:border-tq-blue focus:ring-4 focus:ring-tq-blue-wash";

/** "enero", "febrero"… en el idioma de la página. */
function nombresDeMeses(locale: string): string[] {
  const formato = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => formato.format(new Date(Date.UTC(2024, i, 1))));
}

/**
 * Día y mes del cumpleaños, sin año. Lo usan la tarjeta del Club (cuando el
 * local da regalo de cumpleaños y el socio no lo cargó) y la cuenta del socio.
 */
export function FormularioDeCumple({
  inicial,
  permitirBorrar = false,
  onGuardado,
}: {
  inicial: { dia: number; mes: number } | null;
  permitirBorrar?: boolean;
  onGuardado?: () => void;
}) {
  const t = useTranslations("Club");
  const locale = useLocale();
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();
  const [dia, setDia] = React.useState(inicial ? String(inicial.dia) : "");
  const [mes, setMes] = React.useState(inicial ? String(inicial.mes) : "");
  const [mensaje, setMensaje] = React.useState<{ ok: boolean; texto: string } | null>(null);
  const meses = React.useMemo(() => nombresDeMeses(locale), [locale]);

  function enviar(valorDia: number | null, valorMes: number | null) {
    setMensaje(null);
    iniciar(async () => {
      const r = await guardarCumple(valorDia, valorMes);
      if (!r.ok) return setMensaje({ ok: false, texto: r.error });
      setMensaje({ ok: true, texto: t("cumpleGuardado") });
      onGuardado?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
        <label className="sr-only" htmlFor="club-cumple-dia">
          {t("cumpleDia")}
        </label>
        <select id="club-cumple-dia" className={campo} value={dia} onChange={(e) => setDia(e.target.value)}>
          <option value="">{t("cumpleDia")}</option>
          {Array.from({ length: 31 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {i + 1}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="club-cumple-mes">
          {t("cumpleMes")}
        </label>
        <select id="club-cumple-mes" className={campo} value={mes} onChange={(e) => setMes(e.target.value)}>
          <option value="">{t("cumpleMes")}</option>
          {meses.map((nombre, i) => (
            <option key={nombre} value={String(i + 1)}>
              {nombre}
            </option>
          ))}
        </select>
      </div>
      {mensaje ? (
        <p
          role="status"
          className={
            mensaje.ok
              ? "rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13.5px] text-emerald-800"
              : "rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] text-red-700"
          }
        >
          {mensaje.texto}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pendiente || !dia || !mes}
          className="min-h-11 rounded-xl bg-tq-blue px-4 text-[14px] font-semibold text-white disabled:opacity-50"
          onClick={() => enviar(Number(dia), Number(mes))}
        >
          {t("cumpleGuardar")}
        </button>
        {permitirBorrar && inicial ? (
          <button
            type="button"
            disabled={pendiente}
            className="min-h-11 rounded-xl border border-tq-cream-border bg-white px-4 text-[14px] font-semibold text-tq-ink disabled:opacity-60"
            onClick={() => enviar(null, null)}
          >
            {t("cumpleBorrar")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
