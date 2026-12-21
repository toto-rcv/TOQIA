"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import {
  borrarCumpleDeSocio,
  borrarDatosDeSocio,
  cambiarEmailDeSocio,
  consultarSocio,
  type SocioParaAdmin,
} from "./actions";

export function BuscadorDeSocio() {
  const t = useTranslations("ClubAdmin");
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [motivo, setMotivo] = React.useState("");
  const [socio, setSocio] = React.useState<SocioParaAdmin | null | undefined>(undefined);
  const [nuevoEmail, setNuevoEmail] = React.useState("");
  const [mensaje, setMensaje] = React.useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciar] = React.useTransition();

  function buscar(evento: React.FormEvent) {
    evento.preventDefault();
    setMensaje(null);
    iniciar(async () => {
      const r = await consultarSocio(email, motivo);
      if (!r.ok) return setMensaje({ ok: false, texto: r.error });
      setSocio(r.datos);
      router.refresh();
    });
  }

  return (
    <Card className="p-5">
      <form onSubmit={buscar} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="admin-club-email">{t("emailDelSocio")}</Label>
          <Input id="admin-club-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-club-motivo">{t("motivo")}</Label>
          <Input
            id="admin-club-motivo"
            required
            minLength={5}
            maxLength={250}
            placeholder={t("motivoPlaceholder")}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" disabled={pendiente}>
          <Search />
          {t("buscar")}
        </Button>
      </form>

      {mensaje ? (
        <p className={mensaje.ok ? "mt-4 text-[14px] text-ex-success" : "mt-4 text-[14px] text-ex-danger"}>{mensaje.texto}</p>
      ) : null}

      {socio === null ? <p className="mt-5 text-[14px] text-ex-text-muted">{t("noEncontrado")}</p> : null}

      {socio ? (
        <div className="mt-5 space-y-4 rounded-2xl border border-ex-border p-4">
          <div>
            <p className="text-[16px] font-semibold text-ex-text">{socio.email}</p>
            <p className="text-[13px] text-ex-text-muted">
              {socio.nombre ? `${socio.nombre} · ` : ""}
              {t("alta")}: {formatDateTime(socio.alta, locale)} · {t("ultimaVisita")}:{" "}
              {socio.ultimaVisita ? formatDateTime(socio.ultimaVisita, locale) : "—"}
            </p>
            {socio.cumple ? (
              <p className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-ex-text-muted">
                {t("cumple")}: {socio.cumple}
                <button
                  type="button"
                  disabled={pendiente}
                  className="font-semibold text-ex-blue underline-offset-2 hover:underline disabled:opacity-50"
                  onClick={() =>
                    iniciar(async () => {
                      const r = await borrarCumpleDeSocio(socio.id, motivo);
                      if (!r.ok) return setMensaje({ ok: false, texto: r.error });
                      setMensaje({ ok: true, texto: t("cumpleBorrado") });
                      setSocio({ ...socio, cumple: null });
                    })
                  }
                >
                  {t("borrarCumple")}
                </button>
              </p>
            ) : null}
          </div>
          <ul className="divide-y divide-ex-border-subtle rounded-xl border border-ex-border-subtle">
            {socio.tarjetas.map((tarjeta) => (
              <li key={tarjeta.alias + tarjeta.local} className="flex justify-between px-3 py-2 text-[13.5px]">
                <span className="text-ex-text">
                  {tarjeta.local} <span className="font-mono text-ex-text-muted">#{tarjeta.alias}</span>
                </span>
                <span className="tabular-nums text-ex-text-muted">{t("sellosN", { n: tarjeta.stamps })}</span>
              </li>
            ))}
          </ul>
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="admin-club-nuevo">{t("nuevoEmail")}</Label>
              <Input id="admin-club-nuevo" type="email" value={nuevoEmail} onChange={(e) => setNuevoEmail(e.target.value)} />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={pendiente || nuevoEmail.trim() === ""}
              onClick={() =>
                iniciar(async () => {
                  const r = await cambiarEmailDeSocio(socio.id, nuevoEmail, motivo);
                  if (!r.ok) return setMensaje({ ok: false, texto: r.error });
                  setMensaje({ ok: true, texto: t("emailCambiado") });
                  setSocio({ ...socio, email: nuevoEmail.trim().toLowerCase() });
                  setNuevoEmail("");
                  router.refresh();
                })
              }
            >
              {t("cambiarEmail")}
            </Button>
          </div>
          <Button
            type="button"
            variant="danger"
            disabled={pendiente}
            onClick={() => {
              if (!window.confirm(t("confirmarBorrado"))) return;
              iniciar(async () => {
                const r = await borrarDatosDeSocio(socio.id, motivo);
                if (!r.ok) return setMensaje({ ok: false, texto: r.error });
                setMensaje({ ok: true, texto: t("datosBorrados") });
                setSocio(undefined);
                router.refresh();
              });
            }}
          >
            {t("borrarDatos")}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
