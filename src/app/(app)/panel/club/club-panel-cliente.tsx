"use client";

import { Ban, Cake, Gift, KeyRound, MonitorSmartphone, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { SelectorDeIcono } from "@/components/landing/icon-selector";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { ClubRewardType } from "@/db/schema";
import { fraseDelPrograma, textoDelPremio, titularDelPrograma, type Programa, type Regalo } from "@/lib/club/programa";
import { cn } from "@/lib/utils";
import {
  actualizarCaja,
  alternarClub,
  anularDesdeElPanel,
  definirPin,
  generarCodigoDeVinculacion,
  guardarConfiguracion,
  revocarDispositivo,
  vincularEsteDispositivo,
  type CodigoDeVinculacion,
} from "./actions";

type Resultado = { ok: true } | { ok: false; error: string };

function AvisoDeError({ texto }: { texto: string }) {
  return (
    <p role="alert" className="rounded-control border border-ex-danger/30 bg-ex-danger/10 px-3 py-2 text-[13px] text-ex-danger">
      {texto}
    </p>
  );
}

/* ── Interruptor ───────────────────────────────────────────────────────────── */

export function InterruptorDelClub({ locationId, enabled }: { locationId: number; enabled: boolean }) {
  const t = useTranslations("ClubPanel");
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            setError(null);
            const r = await alternarClub(locationId, !enabled);
            if (!r.ok) return setError(r.error);
            router.refresh();
          })
        }
        className="flex h-11 items-center gap-3 rounded-full border border-ex-border bg-ex-surface pl-4 pr-1.5 text-[14px] font-medium text-ex-text disabled:opacity-60"
      >
        {enabled ? t("clubActivo") : t("clubApagado")}
        <span
          className={cn(
            "relative h-7 w-12 rounded-full transition-colors",
            enabled ? "bg-ex-blue-bright" : "bg-ex-border"
          )}
        >
          <span
            className={cn(
              "absolute top-[3px] size-[22px] rounded-full bg-white shadow transition-[left]",
              enabled ? "left-[23px]" : "left-[3px]"
            )}
          />
        </span>
      </button>
      {error ? <AvisoDeError texto={error} /> : null}
    </div>
  );
}

/* ── Configuración ─────────────────────────────────────────────────────────── */

const segmento =
  "flex flex-wrap gap-1 rounded-control border border-ex-border bg-ex-elevated p-1";
function opcion(activa: boolean) {
  return cn(
    "min-w-[3rem] flex-1 rounded-[8px] px-3 py-2 text-[13.5px] transition-colors",
    activa ? "bg-ex-blue-bright font-semibold text-ex-on-action dark:text-[#020C16]" : "text-ex-text-secondary hover:text-ex-text"
  );
}

function euros(centimos: number | null): string {
  if (centimos === null) return "";
  return centimos % 100 === 0 ? String(centimos / 100) : (centimos / 100).toFixed(2).replace(".", ",");
}

function aCentimos(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "" || !/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

/**
 * Un regalo opcional (bienvenida o cumpleaños): interruptor, qué se regala y
 * los campos propios de cada uno. Los valores viajan en campos ocultos, así
 * que apagarlo no pierde lo que ya estaba escrito.
 */
function BloqueDeRegalo({
  prefijo,
  icono,
  titulo,
  subtitulo,
  inicial,
  simbolo,
  onCambio,
  children,
}: {
  prefijo: "welcome" | "birthday";
  icono: React.ReactNode;
  titulo: string;
  subtitulo: string;
  inicial: Regalo;
  simbolo: string;
  onCambio: (regalo: Regalo) => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("ClubPanel");
  const [regalo, setRegalo] = React.useState<Regalo>(inicial);
  const [valor, setValor] = React.useState(inicial.value === null ? "" : String(inicial.value).replace(".", ","));
  const [etiqueta, setEtiqueta] = React.useState(inicial.label ?? "");

  function cambiar(parcial: Partial<Regalo>, nuevoValor = valor, nuevaEtiqueta = etiqueta) {
    const siguiente = {
      ...regalo,
      ...parcial,
      value: Number(nuevoValor.replace(",", ".")) || null,
      label: nuevaEtiqueta,
    };
    setRegalo(siguiente);
    onCambio(siguiente);
  }

  const tipos: Array<{ id: ClubRewardType; label: string }> = [
    { id: "percent", label: t("tipoPorcentaje") },
    { id: "amount", label: t("tipoImporte") },
    { id: "item", label: t("tipoArticulo") },
    { id: "experience", label: t("tipoExperiencia") },
  ];
  const esDescuento = regalo.type === "percent" || regalo.type === "amount";

  return (
    <div className="space-y-4 rounded-2xl border border-ex-border bg-ex-elevated p-4">
      <input type="hidden" name={`${prefijo}Enabled`} value={regalo.enabled ? "1" : "0"} />
      <input type="hidden" name={`${prefijo}Type`} value={regalo.type} />
      <input type="hidden" name={`${prefijo}Value`} value={valor} />
      <input type="hidden" name={`${prefijo}Label`} value={etiqueta} />

      <label className="flex cursor-pointer items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ex-blue-wash text-ex-blue-deep">{icono}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ex-text">{titulo}</span>
          <span className="block text-[13px] leading-relaxed text-ex-text-muted">{subtitulo}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label={titulo}
          checked={regalo.enabled}
          onChange={(e) => cambiar({ enabled: e.target.checked })}
          className="mt-1 size-5 shrink-0 accent-[#0B5ED7]"
        />
      </label>

      {regalo.enabled ? (
        <div className="space-y-4 border-t border-ex-border-subtle pt-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {tipos.map((opcionDeTipo) => (
              <button
                key={opcionDeTipo.id}
                type="button"
                onClick={() => cambiar({ type: opcionDeTipo.id })}
                className={cn(
                  "min-h-[48px] rounded-xl border px-3 text-[13px] font-medium",
                  regalo.type === opcionDeTipo.id
                    ? "border-ex-blue-bright bg-ex-blue-wash text-ex-blue-deep"
                    : "border-ex-border bg-ex-surface text-ex-text-secondary"
                )}
              >
                {opcionDeTipo.label}
              </button>
            ))}
          </div>
          {esDescuento ? (
            <div className="space-y-1.5 md:max-w-[50%]">
              <Label htmlFor={`${prefijo}-valor`}>
                {regalo.type === "percent" ? t("valorPorcentaje") : t("valorImporte", { simbolo })}
              </Label>
              <Input
                id={`${prefijo}-valor`}
                inputMode="decimal"
                value={valor}
                onChange={(e) => {
                  setValor(e.target.value);
                  cambiar({}, e.target.value);
                }}
                placeholder={regalo.type === "percent" ? "10" : "5"}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor={`${prefijo}-etiqueta`}>{t("quePremio")}</Label>
              <Input
                id={`${prefijo}-etiqueta`}
                maxLength={160}
                value={etiqueta}
                onChange={(e) => {
                  setEtiqueta(e.target.value);
                  cambiar({}, valor, e.target.value);
                }}
                placeholder={prefijo === "birthday" ? t("ejemploCumple") : t("ejemploBienvenida")}
              />
            </div>
          )}
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function FormularioDelClub({
  locationId,
  programa,
  simbolo,
  tarjetasEnCurso,
}: {
  locationId: number;
  programa: Programa;
  simbolo: string;
  tarjetasEnCurso: number;
}) {
  const t = useTranslations("ClubPanel");
  const tc = useTranslations("Club");
  const locale = useLocale();
  const router = useRouter();
  const [pendiente, iniciar] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [guardado, setGuardado] = React.useState(false);

  const [sellos, setSellos] = React.useState(String(programa.stampsRequired));
  const [minimo, setMinimo] = React.useState(euros(programa.minPurchaseCents));
  const [tipo, setTipo] = React.useState<ClubRewardType>(programa.rewardType);
  const [valor, setValor] = React.useState(
    programa.rewardValue === null ? "" : String(programa.rewardValue).replace(".", ",")
  );
  const [etiqueta, setEtiqueta] = React.useState(programa.rewardLabel ?? "");
  const [bienvenida, setBienvenida] = React.useState<Regalo>(programa.bienvenida);
  const [cumple, setCumple] = React.useState<Regalo>(programa.cumple);

  const vista: Programa = {
    ...programa,
    stampsRequired: Number(sellos) || programa.stampsRequired,
    minPurchaseCents: aCentimos(minimo),
    rewardType: tipo,
    rewardValue: tipo === "percent" || tipo === "amount" ? Number(valor.replace(",", ".")) || 0 : null,
    rewardLabel: etiqueta,
  };
  const tt = (clave: string, valores?: Record<string, string | number>) => tc(clave, valores);

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setError(null);
    setGuardado(false);
    iniciar(async () => {
      const r = await guardarConfiguracion(datos);
      if (!r.ok) return setError(r.error);
      setGuardado(true);
      router.refresh();
    });
  }

  const tipos: Array<{ id: ClubRewardType; label: string }> = [
    { id: "percent", label: t("tipoPorcentaje") },
    { id: "amount", label: t("tipoImporte") },
    { id: "item", label: t("tipoArticulo") },
    { id: "experience", label: t("tipoExperiencia") },
  ];

  return (
    <form onSubmit={enviar} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <input type="hidden" name="locationId" value={locationId} />
      <input type="hidden" name="rewardType" value={tipo} />
      <input type="hidden" name="stampsRequired" value={sellos} />

      <div className="space-y-5">
        <section className="space-y-4 rounded-card border border-ex-border bg-ex-surface p-5 shadow-card">
          <div>
            <h2 className="text-[16px] font-semibold text-ex-text">{t("seccionSellos")}</h2>
            <p className="text-[13px] text-ex-text-muted">{t("seccionSellosSub")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <p className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-ex-text-muted">
                {t("sellosNecesarios")}
              </p>
              <div className={segmento}>
                {["5", "8", "10", "12"].map((n) => (
                  <button key={n} type="button" className={opcion(sellos === n)} onClick={() => setSellos(n)}>
                    {n}
                  </button>
                ))}
                <input
                  aria-label={t("otroNumero")}
                  inputMode="numeric"
                  className="w-16 rounded-[8px] bg-transparent px-2 text-center text-[13.5px] text-ex-text outline-none focus:bg-ex-surface"
                  placeholder={t("otro")}
                  value={["5", "8", "10", "12"].includes(sellos) ? "" : sellos}
                  onChange={(e) => setSellos(e.target.value.replace(/\D/g, "").slice(0, 2))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="club-min">{t("compraMinima", { simbolo })}</Label>
              <Input
                id="club-min"
                name="minPurchase"
                inputMode="decimal"
                placeholder={t("sinMinimo")}
                value={minimo}
                onChange={(e) => setMinimo(e.target.value)}
              />
            </div>
          </div>
          <SelectorDeIcono
            name="stampIcon"
            inicial={programa.stampIcon}
            ayudaElegido={t("iconoElegido")}
            ayudaVacio={t("iconoVacio")}
          />
        </section>

        <section className="space-y-4 rounded-card border border-ex-border bg-ex-surface p-5 shadow-card">
          <div>
            <h2 className="text-[16px] font-semibold text-ex-text">{t("seccionPremio")}</h2>
            <p className="text-[13px] text-ex-text-muted">{t("seccionPremioSub")}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {tipos.map((opcionDeTipo) => (
              <button
                key={opcionDeTipo.id}
                type="button"
                onClick={() => setTipo(opcionDeTipo.id)}
                className={cn(
                  "min-h-[64px] rounded-2xl border px-3 text-[13.5px] font-medium",
                  tipo === opcionDeTipo.id
                    ? "border-ex-blue-bright bg-ex-blue-wash text-ex-blue-deep"
                    : "border-ex-border bg-ex-elevated text-ex-text-secondary"
                )}
              >
                {opcionDeTipo.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {tipo === "percent" || tipo === "amount" ? (
              <div className="space-y-1.5">
                <Label htmlFor="club-valor">
                  {tipo === "percent" ? t("valorPorcentaje") : t("valorImporte", { simbolo })}
                </Label>
                <Input
                  id="club-valor"
                  name="rewardValue"
                  inputMode="decimal"
                  required
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder={tipo === "percent" ? "20" : "5"}
                />
              </div>
            ) : (
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="club-etiqueta">{t("quePremio")}</Label>
                <Input
                  id="club-etiqueta"
                  name="rewardLabel"
                  required
                  maxLength={160}
                  value={etiqueta}
                  onChange={(e) => setEtiqueta(e.target.value)}
                  placeholder={tipo === "item" ? t("ejemploArticulo") : t("ejemploExperiencia")}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="club-caduca">{t("caducidad")}</Label>
              <Select
                id="club-caduca"
                name="rewardExpiryDays"
                defaultValue={programa.rewardExpiryDays === null ? "" : String(programa.rewardExpiryDays)}
              >
                <option value="30">{t("dias", { n: 30 })}</option>
                <option value="60">{t("dias", { n: 60 })}</option>
                <option value="90">{t("dias", { n: 90 })}</option>
                <option value="180">{t("dias", { n: 180 })}</option>
                <option value="">{t("sinCaducidad")}</option>
              </Select>
            </div>
            {tipo === "percent" || tipo === "amount" ? (
              <div className="space-y-1.5">
                <Label htmlFor="club-mincanje">{t("minimoCanje", { simbolo })}</Label>
                <Input
                  id="club-mincanje"
                  name="minRedeem"
                  inputMode="decimal"
                  placeholder={t("sinMinimo")}
                  defaultValue={euros(programa.minRedeemCents)}
                />
              </div>
            ) : null}
            {tipo === "percent" ? (
              <div className="space-y-1.5">
                <Label htmlFor="club-tope">{t("descuentoMaximo", { simbolo })}</Label>
                <Input
                  id="club-tope"
                  name="maxDiscount"
                  inputMode="decimal"
                  placeholder={t("sinTope")}
                  defaultValue={euros(programa.maxDiscountCents)}
                />
              </div>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="club-terminos">{t("condiciones")}</Label>
            <Textarea
              id="club-terminos"
              name="terms"
              rows={2}
              maxLength={300}
              defaultValue={programa.terms ?? ""}
              placeholder={t("condicionesPlaceholder")}
            />
          </div>
        </section>

        <section className="space-y-4 rounded-card border border-ex-border bg-ex-surface p-5 shadow-card">
          <div>
            <h2 className="text-[16px] font-semibold text-ex-text">{t("seccionSeguridad")}</h2>
            <p className="text-[13px] text-ex-text-muted">{t("seccionSeguridadSub")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="club-espera">{t("esperaEntreSellos")}</Label>
              <Input
                id="club-espera"
                name="cooldownMinutes"
                inputMode="numeric"
                required
                defaultValue={String(programa.cooldownMinutes)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="club-limite">{t("limiteDiario")}</Label>
              <Input
                id="club-limite"
                name="dailyLimit"
                inputMode="numeric"
                placeholder={t("sinLimite")}
                defaultValue={programa.dailyLimit === null ? "" : String(programa.dailyLimit)}
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-card border border-ex-border bg-ex-surface p-5 shadow-card">
          <div>
            <h2 className="text-[16px] font-semibold text-ex-text">{t("seccionRegalos")}</h2>
            <p className="text-[13px] text-ex-text-muted">{t("seccionRegalosSub")}</p>
          </div>

          <BloqueDeRegalo
            prefijo="welcome"
            icono={<Gift className="size-5" aria-hidden />}
            titulo={t("regaloBienvenida")}
            subtitulo={t("regaloBienvenidaSub")}
            inicial={programa.bienvenida}
            simbolo={simbolo}
            onCambio={setBienvenida}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="welcome-cuando">{t("bienvenidaCuando")}</Label>
                <Select id="welcome-cuando" name="welcomeOnJoin" defaultValue={programa.bienvenida.alUnirse ? "1" : "0"}>
                  <option value="0">{t("bienvenidaPrimerSello")}</option>
                  <option value="1">{t("bienvenidaAlUnirse")}</option>
                </Select>
                <p className="text-[12px] leading-relaxed text-ex-text-muted">{t("bienvenidaCuandoAyuda")}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="welcome-caduca">{t("caducidad")}</Label>
                <Select
                  id="welcome-caduca"
                  name="welcomeExpiryDays"
                  defaultValue={programa.bienvenida.caducidadDias === null ? "" : String(programa.bienvenida.caducidadDias)}
                >
                  {[15, 30, 60, 90].map((n) => (
                    <option key={n} value={String(n)}>
                      {t("dias", { n })}
                    </option>
                  ))}
                  <option value="">{t("sinCaducidad")}</option>
                </Select>
              </div>
            </div>
          </BloqueDeRegalo>

          <BloqueDeRegalo
            prefijo="birthday"
            icono={<Cake className="size-5" aria-hidden />}
            titulo={t("regaloCumple")}
            subtitulo={t("regaloCumpleSub")}
            inicial={programa.cumple}
            simbolo={simbolo}
            onCambio={setCumple}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="birthday-antes">{t("cumpleDiasAntes")}</Label>
                <Select id="birthday-antes" name="birthdayBefore" defaultValue={String(programa.cumple.diasAntes)}>
                  {[0, 1, 3, 5, 7, 15].map((n) => (
                    <option key={n} value={String(n)}>
                      {n === 0 ? t("cumpleMismoDia") : t("dias", { n })}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="birthday-despues">{t("cumpleDiasDespues")}</Label>
                <Select id="birthday-despues" name="birthdayAfter" defaultValue={String(programa.cumple.diasDespues)}>
                  {[0, 3, 7, 14, 30].map((n) => (
                    <option key={n} value={String(n)}>
                      {n === 0 ? t("cumpleMismoDia") : t("dias", { n })}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <p className="text-[12.5px] leading-relaxed text-ex-text-muted">{t("cumpleAyuda")}</p>
          </BloqueDeRegalo>
          <p className="text-[12.5px] leading-relaxed text-ex-text-muted">{t("regalosCondiciones")}</p>
        </section>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <section className="rounded-card border border-ex-border bg-ex-surface p-5 shadow-card">
          <h2 className="text-[15px] font-semibold text-ex-text">{t("asiLoVe")}</h2>
          <div className="mt-3 rounded-2xl bg-tq-cream p-4 text-tq-ink">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-tq-gold-dim">{tc("kicker")}</p>
            <p className="mt-1 text-[17px] font-semibold leading-snug">{titularDelPrograma(vista, tt, locale, simbolo)}</p>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ex-text-secondary">
            «{fraseDelPrograma(vista, tt, locale, simbolo)}»
          </p>
          {bienvenida.enabled || cumple.enabled ? (
            <ul className="mt-3 space-y-1.5 text-[13px] text-ex-text-secondary">
              {bienvenida.enabled ? (
                <li className="flex items-center gap-2">
                  <Gift className="size-4 shrink-0 text-ex-blue" aria-hidden />
                  {tc("regaloBienvenidaDe", { premio: textoDelPremio(bienvenida, tt, locale, simbolo) })}
                </li>
              ) : null}
              {cumple.enabled ? (
                <li className="flex items-center gap-2">
                  <Cake className="size-4 shrink-0 text-ex-blue" aria-hidden />
                  {tc("regaloCumpleDe", { premio: textoDelPremio(cumple, tt, locale, simbolo) })}
                </li>
              ) : null}
            </ul>
          ) : null}
          <p className="mt-2 text-[12px] text-ex-text-muted">{t("seTraduce")}</p>
        </section>

        {tarjetasEnCurso > 0 ? (
          <p className="rounded-card border border-ex-warning/30 bg-ex-warning/10 px-4 py-3 text-[13px] leading-relaxed text-ex-text">
            {t("avisoTarjetasEnCurso", { n: tarjetasEnCurso })}
          </p>
        ) : null}

        {error ? <AvisoDeError texto={error} /> : null}
        {guardado ? (
          <p role="status" className="rounded-control border border-ex-success/30 bg-ex-success/10 px-3 py-2 text-[13px] text-ex-success">
            {t("guardado")}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pendiente}>
          {pendiente ? t("guardando") : t("guardar")}
        </Button>
      </aside>
    </form>
  );
}

/* ── Historial: anular ─────────────────────────────────────────────────────── */

function DialogoConMotivo({
  disparador,
  titulo,
  descripcion,
  confirmar,
  conMotivo,
  accion,
}: {
  disparador: React.ReactNode;
  titulo: string;
  descripcion: string;
  confirmar: string;
  conMotivo: boolean;
  accion: (motivo: string) => Promise<Resultado>;
}) {
  const t = useTranslations("ClubPanel");
  const router = useRouter();
  const [abierto, setAbierto] = React.useState(false);
  const [motivo, setMotivo] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <span onClick={() => setAbierto(true)}>{disparador}</span>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        {conMotivo ? (
          <DialogBody className="space-y-1.5">
            <Label htmlFor="club-motivo">{t("motivo")}</Label>
            <Input id="club-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} />
            {error ? <AvisoDeError texto={error} /> : null}
          </DialogBody>
        ) : error ? (
          <DialogBody>
            <AvisoDeError texto={error} />
          </DialogBody>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setAbierto(false)} disabled={pendiente}>
            {t("cancelar")}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pendiente}
            onClick={() =>
              iniciar(async () => {
                setError(null);
                const r = await accion(motivo);
                if (!r.ok) return setError(r.error);
                setAbierto(false);
                setMotivo("");
                router.refresh();
              })
            }
          >
            {confirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AnularMovimiento({ locationId, eventId }: { locationId: number; eventId: number }) {
  const t = useTranslations("ClubPanel");
  return (
    <DialogoConMotivo
      disparador={
        <Button type="button" variant="outline" size="sm">
          <Undo2 />
          {t("anular")}
        </Button>
      }
      titulo={t("anularTitulo")}
      descripcion={t("anularTexto")}
      confirmar={t("anular")}
      conMotivo
      accion={(motivo) => anularDesdeElPanel(locationId, eventId, motivo)}
    />
  );
}

/* ── Caja ──────────────────────────────────────────────────────────────────── */

export function VincularDispositivo({ locationId }: { locationId: number }) {
  const t = useTranslations("ClubPanel");
  const locale = useLocale();
  const router = useRouter();
  const [nombre, setNombre] = React.useState("");
  const [codigo, setCodigo] = React.useState<CodigoDeVinculacion | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  function generar() {
    iniciar(async () => {
      setError(null);
      const r = await generarCodigoDeVinculacion(locationId, nombre);
      if (!r.ok) return setError(r.error);
      setCodigo(r);
    });
  }

  function listo() {
    iniciar(async () => {
      await actualizarCaja();
      setCodigo(null);
      setNombre("");
      router.refresh();
    });
  }

  if (codigo) {
    const visible = `${codigo.codigo.slice(0, 4)}-${codigo.codigo.slice(4)}`;
    const hora = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(codigo.expira);
    const direccion = codigo.enlace.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
    return (
      <div className="space-y-4 rounded-2xl border border-ex-border bg-ex-surface p-4">
        <div className="flex flex-wrap items-center gap-4">
          <svg
            viewBox={`-2 -2 ${codigo.qr.tamano + 4} ${codigo.qr.tamano + 4}`}
            className="size-36 shrink-0 rounded-xl bg-white"
            role="img"
            aria-label={t("vinculoQrAlt")}
            shapeRendering="crispEdges"
          >
            <path d={codigo.qr.path} fill="#020C16" />
          </svg>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ex-text-muted">{t("vinculoCodigo")}</p>
            <p className="font-mono text-[28px] font-semibold tracking-[0.12em] text-ex-text">{visible}</p>
            <p className="text-[12.5px] text-ex-text-muted">{t("vinculoVence", { hora })}</p>
          </div>
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed text-ex-text-muted">
          <li>{t("vinculoPaso1", { direccion })}</li>
          <li>{t("vinculoPaso2")}</li>
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="primary" disabled={pendiente} onClick={listo}>
            {t("vinculoListo")}
          </Button>
          <Button type="button" variant="outline" disabled={pendiente} onClick={generar}>
            {t("vinculoOtro")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="club-dispositivo">{t("nombreDispositivo")}</Label>
        <div className="flex flex-wrap gap-2">
          <Input
            id="club-dispositivo"
            className="min-w-[12rem] flex-1"
            placeholder={t("nombreDispositivoPlaceholder")}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={80}
          />
          <Button type="button" variant="primary" disabled={pendiente} onClick={generar}>
            <KeyRound />
            {t("vinculoGenerar")}
          </Button>
        </div>
        <p className="text-[12.5px] text-ex-text-muted">{t("vinculoAyuda")}</p>
      </div>
      {error ? <AvisoDeError texto={error} /> : null}
      <button
        type="button"
        disabled={pendiente}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ex-blue hover:underline disabled:opacity-50"
        onClick={() =>
          iniciar(async () => {
            setError(null);
            const r = await vincularEsteDispositivo(locationId, nombre);
            if (!r.ok) return setError(r.error);
            router.push("/validar");
          })
        }
      >
        <MonitorSmartphone className="size-4" aria-hidden />
        {t("vincular")}
      </button>
    </div>
  );
}

export function RevocarDispositivo({
  locationId,
  deviceId,
  nombre,
}: {
  locationId: number;
  deviceId: number;
  nombre: string;
}) {
  const t = useTranslations("ClubPanel");
  return (
    <DialogoConMotivo
      disparador={
        <Button type="button" variant="ghost" size="sm" aria-label={t("revocar")}>
          <Ban />
        </Button>
      }
      titulo={t("revocarTitulo", { nombre })}
      descripcion={t("revocarTexto")}
      confirmar={t("revocar")}
      conMotivo={false}
      accion={() => revocarDispositivo(locationId, deviceId)}
    />
  );
}

export function DefinirPin({ waiterId, nombre, tienePin }: { waiterId: number; nombre: string; tienePin: boolean }) {
  const t = useTranslations("ClubPanel");
  const router = useRouter();
  const [abierto, setAbierto] = React.useState(false);
  const [pin, setPin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  function guardar(valor: string) {
    iniciar(async () => {
      setError(null);
      const r = await definirPin(waiterId, valor);
      if (!r.ok) return setError(r.error);
      setAbierto(false);
      setPin("");
      router.refresh();
    });
  }

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <Button type="button" variant="outline" size="sm" onClick={() => setAbierto(true)}>
        <KeyRound />
        {tienePin ? t("cambiarPin") : t("definirPin")}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("pinDe", { nombre })}</DialogTitle>
          <DialogDescription>{t("pinAyuda")}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2">
          <Input
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            className="text-center text-[22px] tracking-[0.5em]"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            aria-label={t("pin")}
          />
          {error ? <AvisoDeError texto={error} /> : null}
        </DialogBody>
        <DialogFooter>
          {tienePin ? (
            <Button type="button" variant="danger" disabled={pendiente} onClick={() => guardar("")}>
              {t("quitarPin")}
            </Button>
          ) : null}
          <Button type="button" variant="primary" disabled={pendiente || pin.length !== 4} onClick={() => guardar(pin)}>
            {t("guardar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
