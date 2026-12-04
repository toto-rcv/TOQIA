"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { LogOut } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

import { useTranslations } from "next-intl";

/**
 * Por defecto es el botón de la lateral del panel, que en tablet se colapsa a
 * solo el ícono. `siempreConTexto` lo deja con el texto a cualquier ancho
 * (p. ej. en el login, donde no hay lateral) y `className` ajusta el estilo.
 */
export function SignOutButton({
  className,
  siempreConTexto = false,
  variant = "ghost",
  size = "sm",
}: {
  className?: string;
  siempreConTexto?: boolean;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
} = {}) {
  const router = useRouter();
  const t = useTranslations("Nav");
  const [pending, setPending] = React.useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("[sign-out] no se pudo cerrar la sesión", error);
      // Si el servidor no responde, al menos sacamos al usuario de las
      // pantallas del panel.
      router.push("/login");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={pending}
      title={t("cerrarSesion")}
      className={cn(
        "w-full justify-center",
        !siempreConTexto && "lg:justify-start",
        className
      )}
    >
      <LogOut className="size-4 shrink-0" aria-hidden />
      {/* En la lateral colapsada (tablet) queda solo el ícono. */}
      <span className={siempreConTexto ? undefined : "hidden max-sm:inline lg:inline"}>
        {pending ? t("saliendo") : t("cerrarSesion")}
      </span>
    </Button>
  );
}
