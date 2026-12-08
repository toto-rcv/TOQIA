import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { TriangleAlert } from "lucide-react";

import { SignOutButton } from "@/components/admin/sign-out-button";
import { metadatosDeEmpresa } from "@/components/sitio-nuevo/metadatos";
import { SelectorIdioma } from "@/components/landing/selector-idioma";
import { esRestauranteSinCuenta, getSessionUser, homeForRole } from "@/lib/session";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";
import estilos from "./login.module.css";

/** La pestaña dice "Iniciar sesión"; al compartir el enlace, el banner de empresas. */
export async function generateMetadata() {
  const t = await getTranslations("Login");
  return {
    ...(await metadatosDeEmpresa(await getLocale(), "/login")),
    title: t("titulo"),
    robots: { index: false, follow: false },
  };
}
export const dynamic = "force-dynamic";

/**
 * Pantalla de ingreso a los paneles.
 *
 * Dos mitades en escritorio: a la izquierda la marca (oscura, con la luz y las
 * ondas NFC que cuentan qué es Toqia sin una palabra de más) y a la derecha el
 * formulario sobre el lienzo claro de los paneles, que es adonde se llega al
 * entrar. En celular la marca se reduce a una cabecera con el isotipo latiendo
 * y el formulario ocupa la pantalla.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  // Si ya hay sesión no tiene sentido mostrar el formulario… salvo que sea un
  // usuario de restaurante sin cuenta asignada: /panel lo devuelve acá, y
  // mandarlo de nuevo al panel sería un bucle de redirecciones. A ese se le
  // explica qué pasa y se le deja cerrar la sesión.
  const user = await getSessionUser();
  const sinCuenta = user !== null && esRestauranteSinCuenta(user);
  if (user && !sinCuenta) {
    const destino = homeForRole(user.role);
    // Defensa extra: un rol que no lleve a ningún panel tampoco debe rebotar
    // contra esta misma página.
    if (destino !== "/login") redirect(destino);
  }

  const [{ error }, t] = await Promise.all([searchParams, getTranslations("Login")]);

  return (
    <main className="ex-scope grid min-h-dvh bg-ex-black lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* ── Marca (escritorio) ─────────────────────────────────────────── */}
      <section
        aria-hidden
        className="relative hidden overflow-hidden bg-mk-bg text-mk-text lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16"
      >
        <div className={estilos.auroraAzul} />
        <div className={estilos.auroraTurquesa} />
        <div className={estilos.auroraVerde} />
        <div className={estilos.puntos} />

        <div className="relative flex items-center gap-2.5 animate-fade-up">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/toqia-isotipo.webp" alt="" width={320} height={227} className="h-7 w-auto" />
          <span className="text-[17px] font-medium leading-none tracking-[0.22em]">TOQIA</span>
        </div>

        <div className="relative flex flex-col items-start gap-10">
          <Ondas tamano="grande" />

          <div className="max-w-md animate-fade-up [animation-delay:150ms]">
            <h2 className="text-[40px] font-semibold leading-[1.08] tracking-tight xl:text-[46px]">
              {t.rich("marcaTitulo", {
                destacado: (trozo) => <span className={estilos.degradado}>{trozo}</span>,
              })}
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-mk-muted">{t("marcaTexto")}</p>
          </div>
        </div>

        <p className="relative font-mono text-[11px] tracking-[0.08em] text-mk-muted/70 animate-fade-up [animation-delay:300ms]">
          {t("accesoRestringido")}
        </p>
      </section>

      {/* ── Formulario ─────────────────────────────────────────────────── */}
      <section className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16 sm:px-6 lg:min-h-0">
        {/* El selector vive en la esquina superior derecha de la pantalla, no
            del formulario: así no pelea con el logo ni con el título. El idioma
            que elija acá se guarda en cookie y persiste en los paneles. */}
        <div className="absolute right-4 top-4 sm:right-5 sm:top-5">
          <SelectorIdioma volverA="/login" tono="carta" />
        </div>

        {/* Cabecera de marca en celular y tablet, donde no entra la mitad oscura. */}
        <div className="mb-8 flex flex-col items-center gap-4 animate-fade-up lg:hidden">
          <span className="grid size-[88px] place-items-center rounded-[26px] bg-mk-bg shadow-pop">
            <Ondas tamano="chico" />
          </span>
          <span className="text-[15px] font-medium leading-none tracking-[0.22em] text-ex-text">TOQIA</span>
        </div>

        {sinCuenta ? (
          <SesionSinCuenta
            email={user.email}
            subtitulo={t("subtitulo")}
            titulo={t("acceso")}
            aviso={t("errorSinCuenta")}
          />
        ) : (
          <LoginForm aviso={error === "sin-cuenta" ? t("errorSinCuenta") : null} />
        )}

        <p className="mt-8 text-center font-mono text-[11px] tracking-[0.08em] text-ex-text-disabled lg:hidden">
          {t("accesoRestringido")}
        </p>
      </section>
    </main>
  );
}

/**
 * Lo que ve un usuario de restaurante sin cuenta asignada: el mismo aviso que
 * antes acompañaba al formulario, el email con el que entró y la salida. Sin
 * formulario: ya tiene sesión, lo único que puede hacer es cerrarla.
 */
function SesionSinCuenta({
  email,
  subtitulo,
  titulo,
  aviso,
}: {
  email: string;
  subtitulo: string;
  titulo: string;
  aviso: string;
}) {
  return (
    <div className="w-full max-w-[380px] animate-fade-up">
      <div className="mb-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ex-text-muted">
          {subtitulo}
        </p>
        <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-ex-text">
          {titulo}
        </h1>
        <p className="mt-1.5 break-all text-sm text-ex-text-muted">{email}</p>
      </div>

      <p
        role="status"
        className="mb-4 flex gap-2.5 rounded-control border border-ex-warning/30 bg-ex-warning/10 px-3 py-2.5 text-[13px] leading-snug text-ex-text"
      >
        <TriangleAlert className="mt-px size-4 shrink-0 text-ex-warning" aria-hidden />
        <span>{aviso}</span>
      </p>

      <div className="rounded-card border border-ex-border bg-ex-surface p-5 shadow-card sm:p-7">
        <SignOutButton variant="primary" size="lg" siempreConTexto />
      </div>
    </div>
  );
}

/** El isotipo con las ondas NFC saliendo de él. */
function Ondas({ tamano }: { tamano: "grande" | "chico" }) {
  const grande = tamano === "grande";
  return (
    <span className={cn(estilos.ondas, grande ? "size-[132px]" : "size-[60px]")}>
      <span className={cn(estilos.onda, grande ? "size-[96px]" : "size-[44px]")} />
      <span className={cn(estilos.onda, grande ? "size-[96px]" : "size-[44px]")} />
      <span className={cn(estilos.onda, grande ? "size-[96px]" : "size-[44px]")} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/marca/toqia-isotipo.webp"
        alt=""
        width={320}
        height={227}
        className={cn("relative w-auto select-none", estilos.latido, grande ? "h-14" : "h-7")}
      />
    </span>
  );
}
