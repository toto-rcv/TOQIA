"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check, ChevronLeft, Gift, Mail, QrCode, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";

import { MenuIcon } from "@/components/landing/menu-icons";
import { cn } from "@/lib/utils";
import { entrarConCodigo, pedirCodigo, salir, unirme } from "./actions";

export type EstadoDelCliente =
  | { tipo: "anonimo"; emailInicial: string; codigoInicial: string }
  | { tipo: "sinTarjeta"; email: string }
  | {
      tipo: "socio";
      email: string;
      tarjeta: { id: number; stamps: number };
      recompensa: { titulo: string; condiciones: string[]; caduca: string | null } | null;
      movimientos: { id: number; tipo: "stamp" | "redeem"; fecha: string }[];
    };

type ProgramaVisible = {
  titular: string;
  regla: string;
  frase: string;
  icono: string;
  requeridos: number;
  condiciones: string[];
  caducidad: string | null;
};

export function ClubCliente({
  code,
  local,
  volver,
  programa,
  estado,
}: {
  code: string;
  local: string;
  volver: string;
  programa: ProgramaVisible;
  estado: EstadoDelCliente;
}) {
  const t = useTranslations("Club");

  return (
    <div className="space-y-4">
      <Link
        href={volver}
        className="inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-tq-ink-soft"
      >
        <ChevronLeft className="size-4" aria-hidden />
        {t("volver")}
      </Link>

      {estado.tipo === "socio" ? (
        <TarjetaDelSocio code={code} local={local} programa={programa} estado={estado} />
      ) : (
        <>
          <Presentacion programa={programa} />
          {estado.tipo === "anonimo" ? (
            <Registro code={code} local={local} estado={estado} programa={programa} />
          ) : (
            <Unirse code={code} email={estado.email} programa={programa} />
          )}
        </>
      )}
    </div>
  );
}

/* ── Antes de ser socio ────────────────────────────────────────────────────── */

function Presentacion({ programa }: { programa: ProgramaVisible }) {
  const t = useTranslations("Club");
  return (
    <section className="tq-card p-5">
      <div className="flex items-center gap-3.5">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tq-blue-wash text-tq-blue">
          <Gift className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tq-gold-dim">
            {t("kicker")}
          </p>
          <h1 className="mt-0.5 text-[20px] font-semibold leading-tight text-tq-ink">{programa.titular}</h1>
          <p className="mt-0.5 text-[13.5px] text-tq-muted">{programa.regla}</p>
        </div>
      </div>
      <Sellos requeridos={programa.requeridos} hechos={0} icono={programa.icono} compacto />
    </section>
  );
}

function Condiciones({ programa }: { programa: ProgramaVisible }) {
  const t = useTranslations("Club");
  return (
    <details className="rounded-2xl border border-tq-cream-border bg-white px-4 py-3 text-[13px] text-tq-ink-soft">
      <summary className="cursor-pointer font-semibold text-tq-ink">{t("condicionesTitulo")}</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>{programa.frase}</li>
        {programa.caducidad ? <li>{programa.caducidad}</li> : null}
        {programa.condiciones.map((linea) => (
          <li key={linea}>{linea}</li>
        ))}
        <li>{t("condicionUnPremio")}</li>
        <li>{t("condicionPrivacidad")}</li>
      </ul>
    </details>
  );
}

function Registro({
  code,
  local,
  estado,
  programa,
}: {
  code: string;
  local: string;
  estado: { emailInicial: string; codigoInicial: string };
  programa: ProgramaVisible;
}) {
  const t = useTranslations("Club");
  const router = useRouter();
  const [paso, setPaso] = React.useState<"email" | "codigo">(
    estado.emailInicial && estado.codigoInicial ? "codigo" : "email"
  );
  const [email, setEmail] = React.useState(estado.emailInicial);
  const [codigo, setCodigo] = React.useState(estado.codigoInicial);
  const [acepta, setAcepta] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();
  const [espera, setEspera] = React.useState(0);

  React.useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  function enviarEmail(evento?: React.FormEvent) {
    evento?.preventDefault();
    setError(null);
    setAviso(null);
    iniciar(async () => {
      const r = await pedirCodigo(code, email);
      if (!r.ok) return setError(r.error);
      setPaso("codigo");
      setCodigo("");
      setEspera(45);
      setAviso(t("codigoEnviado"));
    });
  }

  function entrar(evento: React.FormEvent) {
    evento.preventDefault();
    setError(null);
    iniciar(async () => {
      const r = await entrarConCodigo(code, email, codigo, acepta);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  }

  if (paso === "email") {
    return (
      <section className="tq-card p-5">
        <form onSubmit={enviarEmail} className="space-y-3">
          <h2 className="text-[18px] font-semibold text-tq-ink">{t("unete")}</h2>
          <p className="text-[14px] leading-relaxed text-tq-ink-soft">{t("uneteTexto")}</p>
          <label htmlFor="club-email" className="block pt-1 text-[13px] font-semibold text-tq-ink">
            {t("tuEmail")}
          </label>
          <div className="flex h-[52px] items-center gap-2.5 rounded-xl border border-tq-cream-border bg-white px-3.5 focus-within:border-tq-blue focus-within:ring-4 focus-within:ring-tq-blue-wash">
            <Mail className="size-5 text-tq-muted" aria-hidden />
            <input
              id="club-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              className="min-w-0 flex-1 bg-transparent text-[16px] text-tq-ink outline-none placeholder:text-tq-muted"
            />
          </div>
          {error ? <AvisoDeError texto={error} /> : null}
          <button type="submit" disabled={pendiente} className="tq-btn-review !min-h-[52px] disabled:opacity-60">
            {pendiente ? t("enviando") : t("recibirCodigo")}
          </button>
          <ul className="space-y-2.5 pt-2 text-[13.5px] text-tq-ink-soft">
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-tq-ink-soft" aria-hidden />
              {t("ventajaSinContrasena")}
            </li>
            <li className="flex gap-2.5">
              <Gift className="mt-0.5 size-[18px] shrink-0 text-tq-ink-soft" aria-hidden />
              {t("ventajaUnaCuenta")}
            </li>
          </ul>
          <p className="pt-1 text-[12px] leading-relaxed text-tq-muted">{t("privacidadEmail", { local })}</p>
        </form>
      </section>
    );
  }

  return (
    <section className="tq-card p-5">
      <form onSubmit={entrar} className="space-y-3">
        <h2 className="text-[18px] font-semibold text-tq-ink">{t("revisaEmail")}</h2>
        <p className="text-[14px] leading-relaxed text-tq-ink-soft">
          {t("codigoEnviadoA")} <b className="text-tq-ink">{email}</b> ·{" "}
          <button
            type="button"
            className="font-semibold text-tq-blue underline-offset-2 hover:underline"
            onClick={() => {
              setPaso("email");
              setError(null);
            }}
          >
            {t("cambiar")}
          </button>
        </p>
        {aviso ? <p className="text-[13px] text-tq-muted">{aviso}</p> : null}
        <label htmlFor="club-codigo" className="block text-[13px] font-semibold text-tq-ink">
          {t("codigoLabel")}
        </label>
        <input
          id="club-codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          required
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
          placeholder="······"
          className="h-[60px] w-full rounded-xl border border-tq-cream-border bg-white text-center text-[28px] font-semibold tracking-[0.5em] text-tq-ink outline-none focus:border-tq-blue focus:ring-4 focus:ring-tq-blue-wash"
        />
        <p className="text-[12px] text-tq-muted">{t("codigoVigencia")}</p>

        <Condiciones programa={programa} />
        <label className="flex items-start gap-3 text-[13.5px] leading-snug text-tq-ink-soft">
          <input
            type="checkbox"
            checked={acepta}
            onChange={(e) => setAcepta(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[#0B5ED7]"
          />
          <span>{t("aceptoCondiciones", { local })}</span>
        </label>

        {error ? <AvisoDeError texto={error} /> : null}
        <button
          type="submit"
          disabled={pendiente || codigo.length !== 6}
          className="tq-btn-review !min-h-[52px] disabled:opacity-60"
        >
          {pendiente ? t("entrando") : t("entrar")}
        </button>
        <p className="text-center text-[13px] text-tq-muted">
          {t("noLlega")}{" "}
          {espera > 0 ? (
            <span className="font-medium text-tq-ink">{t("reenviarEn", { s: espera })}</span>
          ) : (
            <button
              type="button"
              className="font-semibold text-tq-blue"
              disabled={pendiente}
              onClick={() => enviarEmail()}
            >
              {t("reenviar")}
            </button>
          )}
        </p>
        <p className="text-[12px] leading-relaxed text-tq-muted">{t("privacidadEmail", { local })}</p>
      </form>
    </section>
  );
}

function Unirse({ code, email, programa }: { code: string; email: string; programa: ProgramaVisible }) {
  const t = useTranslations("Club");
  const router = useRouter();
  const [acepta, setAcepta] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  return (
    <section className="tq-card space-y-3 p-5">
      <h2 className="text-[18px] font-semibold text-tq-ink">{t("yaTienesCuenta")}</h2>
      <p className="text-[14px] leading-relaxed text-tq-ink-soft">{t("yaTienesCuentaTexto", { email })}</p>
      <Condiciones programa={programa} />
      <label className="flex items-start gap-3 text-[13.5px] leading-snug text-tq-ink-soft">
        <input
          type="checkbox"
          checked={acepta}
          onChange={(e) => setAcepta(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[#0B5ED7]"
        />
        <span>{t("aceptoCondicionesCorto")}</span>
      </label>
      {error ? <AvisoDeError texto={error} /> : null}
      <button
        type="button"
        disabled={pendiente}
        className="tq-btn-review !min-h-[52px] disabled:opacity-60"
        onClick={() =>
          iniciar(async () => {
            const r = await unirme(code, acepta);
            if (!r.ok) return setError(r.error);
            router.refresh();
          })
        }
      >
        {t("unirmeAlClub")}
      </button>
      <BotonesDeCuenta />
    </section>
  );
}

/* ── Socio ─────────────────────────────────────────────────────────────────── */

function TarjetaDelSocio({
  code,
  local,
  programa,
  estado,
}: {
  code: string;
  local: string;
  programa: ProgramaVisible;
  estado: Extract<EstadoDelCliente, { tipo: "socio" }>;
}) {
  const t = useTranslations("Club");
  const { stamps } = estado.tarjeta;
  const faltan = programa.requeridos - stamps;

  return (
    <>
      <section className="overflow-hidden rounded-[22px] bg-tq-surface p-5 text-tq-text">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tq-gold">{t("kicker")}</p>
        <h1 className="mt-1 text-[21px] font-semibold">{t("clubDe", { local })}</h1>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-tq-border bg-tq-elevated px-4 py-3">
          <Gift className="size-6 shrink-0 text-tq-gold" aria-hidden />
          <div className="min-w-0">
            <p className="text-[12px] text-tq-text-muted">{t("tuRecompensa")}</p>
            <p className="text-[15px] font-semibold">{programa.titular}</p>
            <p className="text-[12px] text-tq-text-muted">{programa.regla}</p>
          </div>
        </div>
      </section>

      {estado.recompensa ? (
        <section className="tq-card border-tq-gold-soft p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tq-gold-dim">
            {t("recompensaLista")}
          </p>
          <h2 className="mt-1 text-[22px] font-semibold text-tq-ink">{estado.recompensa.titulo}</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-tq-ink-soft">{t("recompensaComoUsar")}</p>
          <ul className="mt-3 space-y-1 text-[13px] text-tq-ink-soft">
            {estado.recompensa.caduca ? <li>{t("validaHasta", { fecha: estado.recompensa.caduca })}</li> : null}
            {estado.recompensa.condiciones.map((linea) => (
              <li key={linea}>{linea}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="tq-card space-y-4 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold text-tq-ink">{t("tusSellos")}</h2>
          <p className="text-[22px] font-semibold tabular-nums text-tq-ink">
            {stamps} <span className="font-medium text-tq-muted">/ {programa.requeridos}</span>
          </p>
        </div>
        <Sellos requeridos={programa.requeridos} hechos={stamps} icono={programa.icono} />
        <p className="text-center text-[14px] leading-snug text-tq-ink-soft">
          {estado.recompensa && faltan <= 1
            ? t("canjeaPrimero")
            : t("teFaltan", { n: faltan })}
        </p>
        <HojaDelQr cardId={estado.tarjeta.id} stampsIniciales={stamps} />
        <Condiciones programa={programa} />
      </section>

      {estado.movimientos.length > 0 ? (
        <section className="tq-card p-5">
          <h2 className="text-[15px] font-semibold text-tq-ink">{t("ultimosMovimientos")}</h2>
          <ul className="mt-2 divide-y divide-tq-night-line text-[13.5px]">
            {estado.movimientos.map((m) => (
              <li key={m.id} className="flex justify-between py-2 text-tq-ink-soft">
                <span>{m.tipo === "stamp" ? t("movSello") : t("movCanje")}</span>
                <span className="tabular-nums text-tq-muted">{m.fecha}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <BotonesDeCuenta volver={`/r/${encodeURIComponent(code)}/club`} />
    </>
  );
}

function BotonesDeCuenta({ volver }: { volver?: string }) {
  const t = useTranslations("Club");
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();
  return (
    <div className="flex items-center justify-center gap-6 pt-1 text-[13.5px] font-medium text-tq-ink-soft">
      <Link
        href={volver ? `/club/cuenta?volver=${encodeURIComponent(volver)}` : "/club/cuenta"}
        className="min-h-11 py-3"
      >
        {t("miCuenta")}
      </Link>
      <button
        type="button"
        disabled={pendiente}
        className="min-h-11 py-3"
        onClick={() =>
          iniciar(async () => {
            await salir();
            router.refresh();
          })
        }
      >
        {t("cerrarSesion")}
      </button>
    </div>
  );
}

function Sellos({
  requeridos,
  hechos,
  icono,
  compacto = false,
}: {
  requeridos: number;
  hechos: number;
  icono: string;
  compacto?: boolean;
}) {
  const columnas = requeridos <= 8 ? 4 : 5;
  if (compacto) {
    return (
      <div
        aria-hidden
        className="mt-4 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${requeridos}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: requeridos }, (_, i) => (
          <span key={i} className={cn("h-2 rounded-full", i < hechos ? "bg-tq-blue" : "bg-tq-cream-border")} />
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
      {Array.from({ length: requeridos }, (_, i) => (
        <span
          key={i}
          className={cn(
            "grid aspect-square place-items-center rounded-full",
            i < hechos
              ? "bg-tq-blue text-white"
              : "border-[1.5px] border-dashed border-tq-cream-border bg-tq-cream text-[#C9C1B4]"
          )}
        >
          <MenuIcon name={icono} className="size-[22px]" />
        </span>
      ))}
    </div>
  );
}

/* ── QR ────────────────────────────────────────────────────────────────────── */

type EstadoQr = {
  token: string;
  corto: string;
  modulos: string;
  tamano: number;
  venceEn: number;
  stamps: number;
  recompensa: boolean;
};

function HojaDelQr({ cardId, stampsIniciales }: { cardId: number; stampsIniciales: number }) {
  const t = useTranslations("Club");
  const router = useRouter();
  const [abierta, setAbierta] = React.useState(false);
  const [qr, setQr] = React.useState<EstadoQr | null>(null);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [restante, setRestante] = React.useState(0);
  const ultimo = React.useRef<{ stamps: number; recompensa: boolean } | null>(null);

  React.useEffect(() => {
    if (!abierta) return;
    let vivo = true;

    async function cargar() {
      try {
        const r = await fetch(`/api/club/qr?c=${cardId}`, { cache: "no-store" });
        if (!r.ok) return;
        const datos = (await r.json()) as EstadoQr;
        if (!vivo) return;
        const previo = ultimo.current ?? { stamps: stampsIniciales, recompensa: false };
        if (ultimo.current && (datos.stamps !== previo.stamps || datos.recompensa !== previo.recompensa)) {
          setAviso(datos.recompensa && !previo.recompensa ? t("avisoRecompensa") : t("avisoSello"));
          router.refresh();
        }
        ultimo.current = { stamps: datos.stamps, recompensa: datos.recompensa };
        setQr(datos);
        setRestante(Math.ceil(datos.venceEn / 1000));
      } catch {
        // Sin red: se vuelve a intentar en la próxima vuelta.
      }
    }

    void cargar();
    const consulta = setInterval(cargar, 4000);
    const reloj = setInterval(() => setRestante((s) => Math.max(0, s - 1)), 1000);
    return () => {
      vivo = false;
      clearInterval(consulta);
      clearInterval(reloj);
    };
  }, [abierta, cardId, router, stampsIniciales, t]);

  return (
    <DialogPrimitive.Root
      open={abierta}
      onOpenChange={(valor) => {
        setAbierta(valor);
        if (!valor) {
          setAviso(null);
          ultimo.current = null;
        }
      }}
    >
      <DialogPrimitive.Trigger className="tq-btn-review !min-h-[52px]">
        <QrCode className="size-5" aria-hidden />
        {t("mostrarQr")}
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgba(15,17,22,0.42)] backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[460px] flex-col items-center overflow-y-auto rounded-t-[28px] bg-tq-cream px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-3">
          <span aria-hidden className="h-1 w-10 rounded-full bg-tq-cream-border" />
          <DialogPrimitive.Close
            aria-label={t("cerrar")}
            className="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-tq-ink-soft hover:bg-white"
          >
            <X className="size-5" aria-hidden />
          </DialogPrimitive.Close>
          <DialogPrimitive.Title className="mt-7 text-center text-[22px] font-semibold text-tq-ink">
            {t("ensenaEnCaja")}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-1 text-center text-[14px] text-tq-ink-soft">
            {t("qrExplicacion")}
          </DialogPrimitive.Description>

          {aviso ? (
            <p className="mt-4 flex items-center gap-2 rounded-full bg-tq-ink px-4 py-2 text-[14px] font-semibold text-white">
              <Check className="size-4 text-[#16C5AD]" aria-hidden />
              {aviso}
            </p>
          ) : null}

          <div className="mt-5 rounded-[24px] bg-white p-5 shadow-[0_12px_32px_-16px_rgba(18,22,46,0.25)]">
            {qr ? (
              <svg
                viewBox={`-2 -2 ${qr.tamano + 4} ${qr.tamano + 4}`}
                className="size-[240px]"
                shapeRendering="crispEdges"
                role="img"
                aria-label={t("qrAlt")}
              >
                <rect x="-2" y="-2" width={qr.tamano + 4} height={qr.tamano + 4} fill="#fff" />
                <path d={qr.modulos} fill="#15171C" />
              </svg>
            ) : (
              <div className="size-[240px] animate-pulse rounded-xl bg-tq-cream" />
            )}
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-tq-cream-border">
              <div
                className="h-full bg-tq-blue transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.min(100, (restante / 30) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-[12px] text-tq-muted">{t("seRenueva", { s: restante })}</p>
          </div>

          <p className="mt-5 text-[12px] text-tq-muted">{t("codigoManual")}</p>
          <p className="font-mono text-[26px] font-semibold tracking-[0.18em] text-tq-ink">
            {qr ? `${qr.corto.slice(0, 3)} ${qr.corto.slice(3)}` : "··· ···"}
          </p>
          <p className="mt-5 flex gap-2.5 rounded-2xl border border-tq-cream-border bg-white px-4 py-3 text-[12.5px] leading-relaxed text-tq-ink-soft">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("qrSeguridad")}
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function AvisoDeError({ texto }: { texto: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] text-red-700">
      {texto}
    </p>
  );
}
