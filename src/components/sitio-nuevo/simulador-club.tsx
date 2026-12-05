import { getTranslations } from "next-intl/server";

import { SimuladorClubCliente, type Sector } from "./simulador-club-cliente";

const SECTORES = [
  { clave: "cafe", total: 10 },
  { clave: "rest", total: 8 },
  { clave: "barb", total: 6 },
  { clave: "tienda", total: 8 },
  { clave: "hela", total: 10 },
] as const;

/** La tarjeta de sellos de prueba de /club. Todo pasa en el navegador. */
export async function SimuladorClub() {
  const t = await getTranslations("SitioClub.sim");
  const sectores: Sector[] = SECTORES.map((s) => ({
    clave: s.clave,
    total: s.total,
    label: t(`sectores.${s.clave}.label`),
    nombre: t(`sectores.${s.clave}.nombre`),
    regla: t(`sectores.${s.clave}.regla`),
    premio: t(`sectores.${s.clave}.premio`),
  }));
  return (
    <SimuladorClubCliente
      sectores={sectores}
      textos={{
        grupo: t("grupo"),
        ejemplo: t("ejemplo"),
        sumar: t("sumar"),
        canjear: t("canjear"),
        nota: t("nota"),
        faltaUno: t.raw("faltaUno") as string,
        faltanVarios: t.raw("faltanVarios") as string,
        desbloqueada: t.raw("desbloqueada") as string,
        canjeada: t("canjeada"),
      }}
    />
  );
}
