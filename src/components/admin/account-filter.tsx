"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import { Select } from "@/components/ui/input";

/**
 * Filtro por cuenta para las tablas del admin.
 * Va a la query string para que el filtro sobreviva al refresh y el link se
 * pueda compartir.
 */
export function AccountFilter({
  accounts,
  paramName = "cuenta",
}: {
  accounts: { id: number; name: string }[];
  paramName?: string;
}) {
  const t = useTranslations("Admin");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = React.useTransition();

  const current = searchParams.get(paramName) ?? "";

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    if (event.target.value === "") params.delete(paramName);
    else params.set(paramName, event.target.value);
    // Cambiar de cuenta invalida el local elegido y la paginación.
    params.delete("local");
    params.delete("page");

    const query = params.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  }

  return (
    <Select
      value={current}
      onChange={handleChange}
      disabled={pending}
      aria-label={t("filtrarPorCuenta")}
      className="h-11 w-auto min-w-[220px] rounded-xl text-[14px]"
    >
      <option value="">{t("todasLasCuentas")}</option>
      {accounts.map((cuenta) => (
        <option key={cuenta.id} value={cuenta.id}>
          {cuenta.name}
        </option>
      ))}
    </Select>
  );
}
