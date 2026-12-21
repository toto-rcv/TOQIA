"use client";

import jsQR from "jsqr";
import { Cake, Check, Delete, Gift, Info, Keyboard, LogOut, Plus, ScanLine, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  buscarTarjeta,
  canjearRecompensa,
  deshacer,
  entrarConPin,
  sellarTarjeta,
  terminarTurno,
  type FichaVisible,
  type Hecho,
} from "./actions";

/* Paleta del panel oscuro, fija: esta pantalla siempre es oscura. */
const tarjeta = "rounded-[18px] border border-[#133448] bg-[#02101C]";
const botonPrincipal =
  "flex h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#03CBFD] text-[17px] font-semibold text-[#020C16] disabled:opacity-50";
const botonSecundario =
  "flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#133448] bg-[#071B2A] px-4 text-[14px] font-medium text-[#F0F7FF] disabled:opacity-50";

type Fase =
  | { tipo: "escaner" }
  | { tipo: "ficha"; ficha: FichaVisible; clave: string }
  | { tipo: "hecho"; hecho: Hecho; nombre: string; hasta: number };

function nuevaClave() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function Caja({
  local,
  dispositivo,
  empleado,
  activo,
  regla,
}: {
  local: string;
  dispositivo: string;
  empleado: { id: number; name: string } | null;
  activo: boolean;
  regla: string;
}) {
  const t = useTranslations("ClubCaja");
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();

  if (!empleado) return <EntradaConPin local={local} dispositivo={dispositivo} />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[460px] flex-col px-4 pb-6 pt-4">
      <header className="mb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/toqia-isotipo.webp" alt="" className="h-7 w-auto" />
            <span className="text-[15px] font-bold tracking-[0.14em]">TOQIA</span>
            <span className="text-[13px] text-[#94A8BE]">· {t("validacion")}</span>
          </div>
          <span className="max-w-[45%] truncate rounded-full border border-[#133448] bg-[#071B2A] px-3 py-1 text-[12px] text-[#CBD9E7]">
            {local}
          </span>
        </div>
        <div className={cn(tarjeta, "flex items-center gap-3 py-2 pl-3 pr-2")}>
          <span className="grid size-9 place-items-center rounded-full bg-[#1677FF] text-[14px] font-semibold">
            {empleado.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-[#94A8BE]">{t("validando")}</p>
            <p className="truncate text-[15px] font-semibold">{empleado.name}</p>
          </div>
          <button
            type="button"
            disabled={pendiente}
            className={botonSecundario}
            onClick={() =>
              iniciar(async () => {
                await terminarTurno();
                router.refresh();
              })
            }
          >
            <LogOut className="size-4" aria-hidden />
            {t("cambiar")}
          </button>
        </div>
      </header>

      {activo ? (
        <Flujo regla={regla} />
      ) : (
        <div className={cn(tarjeta, "mt-6 flex gap-3 p-4 text-[14px] leading-relaxed text-[#CBD9E7]")}>
          <Info className="mt-0.5 size-5 shrink-0 text-[#FDAB32]" aria-hidden />
          {t("clubApagado")}
        </div>
      )}
    </div>
  );
}

/* ── PIN ───────────────────────────────────────────────────────────────────── */

function EntradaConPin({ local, dispositivo }: { local: string; dispositivo: string }) {
  const t = useTranslations("ClubCaja");
  const router = useRouter();
  const [pin, setPin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  function pulsar(digito: string) {
    if (pendiente) return;
    setError(null);
    const nuevo = (pin + digito).slice(0, 4);
    setPin(nuevo);
    if (nuevo.length === 4) {
      iniciar(async () => {
        const r = await entrarConPin(nuevo);
        if (!r.ok) {
          setError(r.error);
          setPin("");
          return;
        }
        router.refresh();
      });
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[380px] flex-col items-center px-6 pt-14">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/toqia-isotipo.webp" alt="" className="h-10 w-auto" />
      <h1 className="mt-5 text-[24px] font-semibold">{t("pinTitulo")}</h1>
      <p className="mt-1 text-center text-[14px] text-[#94A8BE]">{t("pinTexto", { local, dispositivo })}</p>
      <div className="mt-7 flex gap-3" aria-live="polite" aria-label={t("pinTitulo")}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("size-4 rounded-full border-2 border-[#03CBFD]", i < pin.length && "bg-[#03CBFD]")}
          />
        ))}
      </div>
      {error ? <p className="mt-4 text-center text-[14px] text-[#FF6B6F]">{error}</p> : null}
      <div className="mt-8 grid w-full grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" onClick={() => pulsar(d)} className="h-16 rounded-2xl bg-[#071B2A] text-[24px] font-semibold">
            {d}
          </button>
        ))}
        <span />
        <button type="button" onClick={() => pulsar("0")} className="h-16 rounded-2xl bg-[#071B2A] text-[24px] font-semibold">
          0
        </button>
        <button
          type="button"
          aria-label={t("borrar")}
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="grid h-16 place-items-center rounded-2xl text-[#CBD9E7]"
        >
          <Delete className="size-6" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* ── Escanear → ficha → hecho ──────────────────────────────────────────────── */

function Flujo({ regla }: { regla: string }) {
  const t = useTranslations("ClubCaja");
  const [fase, setFase] = React.useState<Fase>({ tipo: "escaner" });
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  const buscar = React.useCallback((valor: string) => {
    setError(null);
    iniciar(async () => {
      const r = await buscarTarjeta(valor);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(40);
      setFase({ tipo: "ficha", ficha: r.ficha, clave: nuevaClave() });
    });
  }, []);

  if (fase.tipo === "escaner") {
    return (
      <div className="flex flex-1 flex-col gap-3">
        <Escaner onCodigo={buscar} pausado={pendiente} />
        {error ? (
          <p role="alert" className="rounded-2xl border border-[#FF6B6F]/40 bg-[#FF6B6F]/10 px-4 py-3 text-[14px] text-[#FFB4B6]">
            {error}
          </p>
        ) : null}
        <CodigoManual onCodigo={buscar} pendiente={pendiente} />
      </div>
    );
  }

  if (fase.tipo === "ficha") {
    const { ficha, clave } = fase;
    const nombre = ficha.nombre ?? t("socio", { alias: ficha.alias });
    const bloqueado =
      ficha.esperaMinutos !== null ||
      ficha.limiteDiario ||
      (ficha.premioDeSellosPendiente && ficha.stamps + 1 >= ficha.requeridos);
    const etiquetaDe = {
      stamps: t("recompensaDisponible"),
      welcome: t("regaloBienvenida"),
      birthday: t("regaloCumple"),
    };

    return (
      <div className="flex flex-1 flex-col gap-3">
        <section className={cn(tarjeta, "space-y-3 p-4")}>
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full border border-[#0E5A78] bg-[#00223B] font-semibold text-[#58E6F0]">
              {(ficha.nombre ?? ficha.alias).charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[18px] font-semibold">{nombre}</p>
              {ficha.nombre ? (
                <p className="text-[12px] text-[#94A8BE]">{t("socio", { alias: ficha.alias })}</p>
              ) : null}
            </div>
            <span className="rounded-full bg-[#16C5AD]/15 px-2.5 py-1 text-[11px] font-semibold text-[#16C5AD]">
              {t("qrValido")}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] text-[#CBD9E7]">{t("sellos")}</span>
            <span className="text-[24px] font-semibold tabular-nums">
              {ficha.stamps} <span className="font-medium text-[#94A8BE]">/ {ficha.requeridos}</span>
            </span>
          </div>
          <Barras hechos={ficha.stamps} total={ficha.requeridos} />
          <p className="text-[12px] text-[#94A8BE]">
            {ficha.ultimoSello
              ? t("ultimoSello", { fecha: ficha.ultimoSello, quien: ficha.ultimoEmpleado ?? "—" })
              : t("primeraVisita")}
          </p>
        </section>

        {ficha.recompensas.map((recompensa) => (
          <section
            key={recompensa.id}
            className="space-y-3 rounded-[18px] border border-[#FDAB32]/40 bg-[#FDAB32]/[0.07] p-4"
          >
            <div className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FDAB32]/15 text-[#FDAB32]">
                {recompensa.tipo === "birthday" ? <Cake className="size-5" aria-hidden /> : <Gift className="size-5" aria-hidden />}
              </span>
              <div>
                <p className="text-[12px] font-semibold tracking-[0.08em] text-[#FDAB32]">{etiquetaDe[recompensa.tipo]}</p>
                <p className="text-[17px] font-semibold">{recompensa.titulo}</p>
                <p className="text-[12.5px] leading-relaxed text-[#CBD9E7]">
                  {[...recompensa.condiciones, recompensa.caduca ? t("caduca", { fecha: recompensa.caduca }) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={pendiente}
              className="h-12 w-full rounded-2xl border border-[#FDAB32] text-[15px] font-semibold text-[#FDAB32] disabled:opacity-50"
              onClick={() =>
                iniciar(async () => {
                  setError(null);
                  // Una clave por recompensa: canjear dos en la misma ficha no
                  // puede confundirse con un doble toque.
                  const r = await canjearRecompensa(ficha.ticket, recompensa.id, `${clave}-r${recompensa.id}`.slice(0, 64));
                  if (!r.ok) return setError(r.error);
                  setFase({ tipo: "hecho", hecho: r.hecho, nombre, hasta: Date.now() + 120_000 });
                })
              }
            >
              {t("canjear")}
            </button>
          </section>
        ))}

        {error ? (
          <p role="alert" className="rounded-2xl border border-[#FF6B6F]/40 bg-[#FF6B6F]/10 px-4 py-3 text-[14px] text-[#FFB4B6]">
            {error}
          </p>
        ) : null}

        <div className="mt-auto space-y-3 pt-2">
          <p className={cn(tarjeta, "flex items-center gap-3 px-4 py-3.5 text-[15px]")}>
            <Info className="size-5 shrink-0 text-[#58E6F0]" aria-hidden />
            <span>
              {regla}
              {ficha.esperaMinutos !== null ? (
                <span className="block text-[13px] text-[#FDAB32]">{t("enEspera", { n: ficha.esperaMinutos })}</span>
              ) : null}
              {ficha.limiteDiario ? <span className="block text-[13px] text-[#FDAB32]">{t("limiteHoy")}</span> : null}
            </span>
          </p>
          <button
            type="button"
            disabled={pendiente || bloqueado}
            className={botonPrincipal}
            onClick={() =>
              iniciar(async () => {
                setError(null);
                const r = await sellarTarjeta(ficha.ticket, clave);
                if (!r.ok) return setError(r.error);
                if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([40, 60, 40]);
                setFase({ tipo: "hecho", hecho: r.hecho, nombre, hasta: Date.now() + 120_000 });
              })
            }
          >
            <Plus className="size-6" aria-hidden />
            {pendiente ? t("guardando") : t("anadirSello")}
          </button>
          <button type="button" className={cn(botonSecundario, "w-full")} onClick={() => setFase({ tipo: "escaner" })}>
            {t("cancelar")}
          </button>
        </div>
      </div>
    );
  }

  return <Confirmacion fase={fase} onSiguiente={() => setFase({ tipo: "escaner" })} />;
}

function Confirmacion({
  fase,
  onSiguiente,
}: {
  fase: Extract<Fase, { tipo: "hecho" }>;
  onSiguiente: () => void;
}) {
  const t = useTranslations("ClubCaja");
  const { hecho, nombre } = fase;
  const [restante, setRestante] = React.useState(() => Math.max(0, Math.round((fase.hasta - Date.now()) / 1000)));
  const [deshecho, setDeshecho] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  React.useEffect(() => {
    const id = setInterval(() => setRestante(Math.max(0, Math.round((fase.hasta - Date.now()) / 1000))), 1000);
    return () => clearInterval(id);
  }, [fase.hasta]);

  const titulo = deshecho
    ? t("deshecho")
    : hecho.tipo === "canje"
      ? t("canjeHecho")
      : hecho.desbloqueo
        ? t("tarjetaCompleta")
        : t("selloAnadido");
  const texto = deshecho
    ? t("deshechoTexto")
    : hecho.tipo === "canje"
      ? t("canjeTexto", { premio: hecho.premio ?? "", nombre })
      : hecho.desbloqueo
        ? t("tarjetaCompletaTexto", { nombre, premio: hecho.premio ?? "" })
        : t("selloTexto", { nombre, n: hecho.stamps, total: hecho.requeridos });

  return (
    <div className="flex flex-1 flex-col items-center px-2 pt-10 text-center">
      <div className={cn("grid size-28 place-items-center rounded-full", deshecho ? "bg-[#FDAB32]/15" : "bg-[#16C5AD]/15")}>
        <span
          className={cn(
            "grid size-20 place-items-center rounded-full text-[#02080F]",
            deshecho ? "bg-[#FDAB32]" : "bg-[#16C5AD]"
          )}
        >
          {deshecho ? <Undo2 className="size-10" aria-hidden /> : <Check className="size-11" strokeWidth={2.5} aria-hidden />}
        </span>
      </div>
      <h1 className="mt-6 text-[28px] font-semibold tracking-tight">{titulo}</h1>
      <p className="mt-2 max-w-[320px] text-[15px] leading-relaxed text-[#CBD9E7]">{texto}</p>
      {hecho.regalo && !deshecho ? (
        <p className="mt-4 flex max-w-[320px] items-center gap-2 rounded-2xl border border-[#FDAB32]/40 bg-[#FDAB32]/[0.07] px-4 py-3 text-left text-[14px] text-[#FDE3B5]">
          <Gift className="size-5 shrink-0 text-[#FDAB32]" aria-hidden />
          {t("regaloBienvenidaDesbloqueado", { premio: hecho.regalo })}
        </p>
      ) : null}
      {hecho.tipo === "sello" && !deshecho ? (
        <div className={cn(tarjeta, "mt-6 w-full p-4")}>
          <Barras hechos={hecho.stamps} total={hecho.requeridos} destacar={hecho.stamps - 1} />
        </div>
      ) : null}
      {error ? <p className="mt-4 text-[14px] text-[#FFB4B6]">{error}</p> : null}

      <div className="mt-auto w-full space-y-3 pt-8">
        {!deshecho && restante > 0 ? (
          <button
            type="button"
            disabled={pendiente}
            className={cn(botonSecundario, "w-full")}
            onClick={() =>
              iniciar(async () => {
                setError(null);
                const r = await deshacer(hecho.eventId);
                if (!r.ok) return setError(r.error);
                setDeshecho(true);
              })
            }
          >
            <Undo2 className="size-4" aria-hidden />
            {t("deshacer", { tiempo: `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, "0")}` })}
          </button>
        ) : null}
        <button type="button" className={botonPrincipal} onClick={onSiguiente}>
          <ScanLine className="size-6" aria-hidden />
          {t("escanearSiguiente")}
        </button>
      </div>
    </div>
  );
}

function Barras({ hechos, total, destacar }: { hechos: number; total: number; destacar?: number }) {
  return (
    <div aria-hidden className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2 rounded-full",
            i === destacar ? "bg-[#16C5AD]" : i < hechos ? "bg-[#03CBFD]" : "bg-[#133448]"
          )}
        />
      ))}
    </div>
  );
}

/* ── Cámara ────────────────────────────────────────────────────────────────── */

function Escaner({ onCodigo, pausado }: { onCodigo: (valor: string) => void; pausado: boolean }) {
  const t = useTranslations("ClubCaja");
  const video = React.useRef<HTMLVideoElement>(null);
  const lienzo = React.useRef<HTMLCanvasElement>(null);
  const [estado, setEstado] = React.useState<"iniciando" | "listo" | "sinCamara">("iniciando");
  const pausa = React.useRef(pausado);
  pausa.current = pausado;

  React.useEffect(() => {
    let flujo: MediaStream | null = null;
    let cuadro = 0;
    let vivo = true;
    let ultimo = 0;
    let ultimoLeido = "";
    let ultimoLeidoEn = 0;

    async function iniciar() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setEstado("sinCamara");
        return;
      }
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!vivo || !video.current) return;
        video.current.srcObject = flujo;
        await video.current.play();
        setEstado("listo");
        cuadro = requestAnimationFrame(leer);
      } catch {
        if (vivo) setEstado("sinCamara");
      }
    }

    function leer(ahora: number) {
      if (!vivo) return;
      cuadro = requestAnimationFrame(leer);
      if (ahora - ultimo < 200 || pausa.current) return;
      ultimo = ahora;
      const v = video.current;
      const c = lienzo.current;
      if (!v || !c || v.readyState < 2 || !v.videoWidth) return;
      const escala = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
      c.width = Math.round(v.videoWidth * escala);
      c.height = Math.round(v.videoHeight * escala);
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const imagen = ctx.getImageData(0, 0, c.width, c.height);
      const resultado = jsQR(imagen.data, c.width, c.height, { inversionAttempts: "dontInvert" });
      if (resultado?.data) {
        // El mismo QR delante de la cámara no se manda dos veces seguidas.
        if (resultado.data === ultimoLeido && ahora - ultimoLeidoEn < 4000) return;
        ultimoLeido = resultado.data;
        ultimoLeidoEn = ahora;
        onCodigo(resultado.data);
      }
    }

    void iniciar();
    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
      flujo?.getTracks().forEach((pista) => pista.stop());
    };
  }, [onCodigo]);

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[22px] bg-[#071B2A]">
      <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      <canvas ref={lienzo} className="hidden" />
      <div aria-hidden className="absolute inset-[18%] rounded-[22px] border-[3px] border-[#03CBFD]/90 shadow-[0_0_0_2000px_rgba(2,8,15,0.35)]" />
      <p className="absolute inset-x-0 bottom-4 text-center text-[14px] font-medium">
        {estado === "sinCamara" ? t("sinCamara") : pausado ? t("buscando") : t("apuntaAlQr")}
      </p>
    </div>
  );
}

function CodigoManual({ onCodigo, pendiente }: { onCodigo: (valor: string) => void; pendiente: boolean }) {
  const t = useTranslations("ClubCaja");
  const [abierto, setAbierto] = React.useState(false);
  const [valor, setValor] = React.useState("");

  if (!abierto) {
    return (
      <button type="button" className={botonSecundario} onClick={() => setAbierto(true)}>
        <Keyboard className="size-5" aria-hidden />
        {t("teclearCodigo")}
      </button>
    );
  }
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valor.trim()) onCodigo(valor);
      }}
    >
      <input
        autoFocus
        autoCapitalize="characters"
        autoComplete="off"
        aria-label={t("teclearCodigo")}
        placeholder="K7M 4QP"
        value={valor}
        onChange={(e) => setValor(e.target.value.toUpperCase())}
        className="h-12 min-w-0 flex-1 rounded-2xl border border-[#133448] bg-[#071B2A] px-4 text-center font-mono text-[20px] tracking-[0.2em] text-[#F0F7FF] outline-none focus:border-[#03CBFD]"
      />
      <button type="submit" disabled={pendiente} className={cn(botonSecundario, "bg-[#03CBFD] text-[#020C16]")}>
        {t("buscar")}
      </button>
    </form>
  );
}
