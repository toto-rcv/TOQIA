"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";

import { FormularioDeCumple } from "@/components/club/formulario-de-cumple";

import {
  borrarCuenta,
  cerrarTodasLasSesiones,
  confirmarCambioDeEmail,
  guardarNombre,
  pedirCambioDeEmail,
} from "./actions";

type TarjetaResumida = { id: number; local: string; stamps: number; requeridos: number; activo: boolean };

const campo =
  "h-12 w-full rounded-xl border border-tq-cream-border bg-white px-3.5 text-[16px] text-tq-ink outline-none focus:border-tq-blue focus:ring-4 focus:ring-tq-blue-wash";
const botonSecundario =
  "min-h-11 rounded-xl border border-tq-cream-border bg-white px-4 text-[14px] font-semibold text-tq-ink disabled:opacity-60";

export function CuentaDelSocio({
  email,
  nombre,
  cumple,
  volver,
  tarjetas,
}: {
  email: string;
  nombre: string;
  cumple: { actual: { dia: number; mes: number } | null; cambiaDesde: string | null };
  volver: string | null;
  tarjetas: TarjetaResumida[];
}) {
  const t = useTranslations("Club");
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();
  const [mensaje, setMensaje] = React.useState<{ ok: boolean; texto: string } | null>(null);

  const [nombreActual, setNombre] = React.useState(nombre);
  const [nuevoEmail, setNuevoEmail] = React.useState("");
  const [codigo, setCodigo] = React.useState("");
  const [esperandoCodigo, setEsperandoCodigo] = React.useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = React.useState(false);

  function correr(accion: () => Promise<{ ok: true } | { ok: false; error: string }>, exito: string, alTerminar?: () => void) {
    setMensaje(null);
    iniciar(async () => {
      const r = await accion();
      if (!r.ok) return setMensaje({ ok: false, texto: r.error });
      setMensaje({ ok: true, texto: exito });
      alTerminar?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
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

      <section className="tq-card space-y-2 p-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-tq-muted">{t("tuEmail")}</p>
        <p className="break-all text-[16px] font-semibold text-tq-ink">{email}</p>
        <p className="text-[12.5px] leading-relaxed text-tq-muted">{t("privacidadEmailGeneral")}</p>
      </section>

      <section className="tq-card space-y-3 p-5">
        <label htmlFor="club-nombre" className="block text-[14px] font-semibold text-tq-ink">
          {t("nombreLabel")}
        </label>
        <p className="text-[12.5px] leading-relaxed text-tq-muted">{t("nombreAyuda")}</p>
        <input
          id="club-nombre"
          className={campo}
          maxLength={60}
          value={nombreActual}
          onChange={(e) => setNombre(e.target.value)}
          autoComplete="given-name"
        />
        <button
          type="button"
          disabled={pendiente}
          className={botonSecundario}
          onClick={() => correr(() => guardarNombre(nombreActual), t("guardado"))}
        >
          {t("guardar")}
        </button>
      </section>

      <section className="tq-card space-y-3 p-5">
        <h2 className="text-[14px] font-semibold text-tq-ink">{t("cumpleTitulo")}</h2>
        <p className="text-[12.5px] leading-relaxed text-tq-muted">{t("cumpleAyuda")}</p>
        <FormularioDeCumple inicial={cumple.actual} permitirBorrar />
        {cumple.cambiaDesde ? (
          <p className="text-[12.5px] leading-relaxed text-tq-muted">{t("cumpleCambiaDesde", { fecha: cumple.cambiaDesde })}</p>
        ) : null}
      </section>

      <section className="tq-card p-5">
        <h2 className="text-[15px] font-semibold text-tq-ink">{t("misTarjetas")}</h2>
        <ul className="mt-2 divide-y divide-tq-night-line">
          {tarjetas.map((tarjeta) => (
            <li key={tarjeta.id} className="flex items-center justify-between py-2.5 text-[14px]">
              <span className="text-tq-ink">{tarjeta.local}</span>
              <span className="tabular-nums text-tq-muted">
                {tarjeta.activo ? `${tarjeta.stamps} / ${tarjeta.requeridos}` : t("clubPausado")}
              </span>
            </li>
          ))}
          {tarjetas.length === 0 ? <li className="py-2.5 text-[14px] text-tq-muted">{t("sinTarjetas")}</li> : null}
        </ul>
      </section>

      <section className="tq-card space-y-3 p-5">
        <h2 className="text-[15px] font-semibold text-tq-ink">{t("cambiarEmail")}</h2>
        {!esperandoCodigo ? (
          <>
            <input
              type="email"
              inputMode="email"
              className={campo}
              placeholder={t("nuevoEmail")}
              value={nuevoEmail}
              onChange={(e) => setNuevoEmail(e.target.value)}
            />
            <button
              type="button"
              disabled={pendiente || nuevoEmail.trim() === ""}
              className={botonSecundario}
              onClick={() =>
                correr(() => pedirCambioDeEmail(nuevoEmail), t("codigoEnviado"), () => setEsperandoCodigo(true))
              }
            >
              {t("recibirCodigo")}
            </button>
          </>
        ) : (
          <>
            <p className="text-[13.5px] text-tq-ink-soft">
              {t("codigoEnviadoA")} <b>{nuevoEmail}</b>
            </p>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className={`${campo} text-center tracking-[0.4em]`}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
            <button
              type="button"
              disabled={pendiente || codigo.length !== 6}
              className={botonSecundario}
              onClick={() =>
                correr(() => confirmarCambioDeEmail(nuevoEmail, codigo), t("emailCambiado"), () => {
                  setEsperandoCodigo(false);
                  setCodigo("");
                  setNuevoEmail("");
                })
              }
            >
              {t("confirmar")}
            </button>
          </>
        )}
      </section>

      <section className="tq-card space-y-3 p-5">
        <button
          type="button"
          disabled={pendiente}
          className={`${botonSecundario} w-full`}
          onClick={() =>
            iniciar(async () => {
              await cerrarTodasLasSesiones();
              router.push(volver ?? "/club/cuenta");
              router.refresh();
            })
          }
        >
          {t("cerrarSesionEnTodos")}
        </button>

        {!confirmarBorrado ? (
          <button
            type="button"
            className="min-h-11 w-full rounded-xl px-4 text-[14px] font-semibold text-red-700"
            onClick={() => setConfirmarBorrado(true)}
          >
            {t("borrarCuenta")}
          </button>
        ) : (
          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3.5">
            <p className="text-[13.5px] leading-relaxed text-red-800">{t("borrarCuentaAviso")}</p>
            <div className="flex gap-2">
              <button type="button" className={botonSecundario} onClick={() => setConfirmarBorrado(false)}>
                {t("cancelar")}
              </button>
              <button
                type="button"
                disabled={pendiente}
                className="min-h-11 flex-1 rounded-xl bg-red-700 px-4 text-[14px] font-semibold text-white disabled:opacity-60"
                onClick={() =>
                  iniciar(async () => {
                    await borrarCuenta();
                    router.push(volver ?? "/club/cuenta");
                    router.refresh();
                  })
                }
              >
                {t("borrarDefinitivamente")}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
