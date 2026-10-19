import { getLocale, getTranslations } from "next-intl/server";

import { Buscador } from "@/components/admin/buscador";
import {
  Acciones,
  AvisoAmbar,
  BarraDeFiltros,
  ChipsDeFiltro,
  Fila,
  Identidad,
  ListaDeFilas,
  Pastilla,
  conParametro,
  type TonoDePastilla,
} from "@/components/admin/filas";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/table";
import { listAccountOptions } from "@/db/queries/accounts";
import { listUsers } from "@/db/queries/users";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { getViewerTimeZone } from "@/lib/timezone-server";
import { DeleteUserDialog, EditUserDialog, NewUserDialog } from "./user-dialogs";

/**
 * El título de la pestaña también viaja por las traducciones: el panel está en
 * siete idiomas y la pestaña es lo primero que se lee al volver a la ventana.
 */
export async function generateMetadata() {
  const t = await getTranslations("Usuarios");
  return { title: t("titulo") };
}
export const dynamic = "force-dynamic";

/** El tono es visual; el nombre del rol sale de las traducciones. */
const ROLES: Record<string, { clave: string; filtro: string; tono: TonoDePastilla }> = {
  admin: { clave: "rolAdmin", filtro: "opcionAdmin", tono: "noche" },
  distributor: { clave: "rolDistribuidor", filtro: "opcionDistribuidor", tono: "indigo" },
  restaurant: { clave: "rolEmpresa", filtro: "opcionEmpresa", tono: "cian" },
};

/**
 * Usuarios: quién puede entrar al sistema y con qué rol. Arriba avisa si hay
 * algún usuario de empresa sin cuenta asignada, que entra y no ve nada.
 */
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string }>;
}) {
  const actual = await requireAdmin();

  const [params, usuarios, cuentas, t, locale, timeZone] = await Promise.all([
    searchParams,
    listUsers(),
    listAccountOptions(),
    getTranslations("Usuarios"),
    getLocale(),
    getViewerTimeZone(),
  ]);

  const rol = params.rol && params.rol in ROLES ? params.rol : null;
  const texto = (params.q ?? "").trim().toLocaleLowerCase(locale);
  const visibles = usuarios
    .filter((usuario) => !rol || usuario.role === rol)
    .filter(
      (usuario) =>
        !texto ||
        [usuario.name, usuario.email, usuario.accountName]
          .filter(Boolean)
          .some((valor) => String(valor).toLocaleLowerCase(locale).includes(texto))
    );

  const sinCuenta = usuarios.filter(
    (usuario) => usuario.role === "restaurant" && usuario.accountId === null
  ).length;

  return (
    <>
      <PageHeader title={t("titulo")} subtitle={t("subtitulo")}>
        <NewUserDialog accounts={cuentas} />
      </PageHeader>

      <BarraDeFiltros>
        <Buscador placeholder={t("buscarPlaceholder")} etiqueta={t("buscar")} />
        <ChipsDeFiltro
          etiqueta={t("colRol")}
          items={[
            {
              clave: "todos",
              label: t("filtroTodos"),
              n: usuarios.length,
              href: conParametro("/admin/usuarios", params, "rol", null),
              activo: rol === null,
            },
            ...Object.entries(ROLES).map(([clave, datos]) => ({
              clave,
              label: t(datos.filtro),
              n: usuarios.filter((usuario) => usuario.role === clave).length,
              href: conParametro("/admin/usuarios", params, "rol", clave),
              activo: rol === clave,
            })),
          ]}
        />
      </BarraDeFiltros>

      {sinCuenta > 0 ? <AvisoAmbar>{t("avisoSinCuenta", { n: sinCuenta })}</AvisoAmbar> : null}

      {visibles.length === 0 ? (
        <Card>
          <EmptyState>{usuarios.length === 0 ? t("sinUsuarios") : t("sinResultados")}</EmptyState>
        </Card>
      ) : (
        <ListaDeFilas
          pie={
            <p className="px-[18px] py-3 text-[13px] text-ex-text-muted">
              {t("pieLista", { n: visibles.length })}
            </p>
          }
        >
          {visibles.map((usuario, i) => {
            const datosDeRol = ROLES[usuario.role];
            const esVos = usuario.id === actual.id;
            const sinAsignar = usuario.role === "restaurant" && usuario.accountId === null;

            return (
              <Fila key={usuario.id} indice={i}>
                <Identidad
                  className="flex-[1_1_260px]"
                  forma="redonda"
                  tono={usuario.role === "restaurant" ? "claro" : "oscuro"}
                  avatar={usuario.name.charAt(0).toLocaleUpperCase(locale)}
                  titulo={usuario.name}
                  extra={esVos ? <Pastilla tono="gris">{t("vos")}</Pastilla> : null}
                  subtitulo={usuario.email}
                />

                <span className="flex-[0_0_120px]">
                  <Pastilla tono={datosDeRol?.tono ?? "gris"}>
                    {datosDeRol ? t(datosDeRol.clave) : usuario.role}
                  </Pastilla>
                </span>

                <span
                  className={
                    "min-w-0 flex-[1_1_180px] truncate text-[13.5px] " +
                    (sinAsignar ? "font-medium text-[#8A5A00] dark:text-[#F2C46D]" : "text-ex-text-secondary")
                  }
                >
                  {usuario.accountName ?? (sinAsignar ? t("sinCuentaAsignada") : "—")}
                </span>

                <span className="flex-[0_0_120px] text-[12.5px] tabular-nums text-ex-text-muted">
                  {t("altaEl", { fecha: formatDate(usuario.createdAt, locale, timeZone) })}
                </span>

                <Acciones>
                  <EditUserDialog
                    usuario={{
                      id: usuario.id,
                      name: usuario.name,
                      email: usuario.email,
                      role: usuario.role,
                      accountId: usuario.accountId,
                    }}
                    accounts={cuentas}
                    esVos={esVos}
                  />
                  <DeleteUserDialog
                    usuario={{ id: usuario.id, name: usuario.name }}
                    esVos={esVos}
                  />
                </Acciones>
              </Fila>
            );
          })}
        </ListaDeFilas>
      )}
    </>
  );
}
