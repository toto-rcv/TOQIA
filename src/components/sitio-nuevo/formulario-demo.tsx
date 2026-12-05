import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";

import { CONTACTO } from "@/components/sitio/config";
import { FormularioDemoCliente } from "./formulario-demo-cliente";

/**
 * El pedido de demo. No guarda nada en el servidor: arma el mensaje con lo que
 * escribió la persona y abre WhatsApp, que es el canal de ventas de TOQIA.
 */
export async function FormularioDemo({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  const t = await getTranslations("SitioComun.formulario");
  return (
    <FormularioDemoCliente
      className={className}
      style={style}
      whatsapp={CONTACTO.whatsapp}
      textos={{
        etiqueta: t("etiqueta"),
        nombre: t("nombre"),
        negocio: t("negocio"),
        contacto: t("contacto"),
        mejorar: t("mejorar"),
        enviar: t("enviar"),
        nota: t("nota"),
        enviado: t("enviado"),
        mensaje: t.raw("mensaje") as string,
      }}
    />
  );
}
