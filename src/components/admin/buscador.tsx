"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

/**
 * Buscador de las listas del admin y del distribuidor.
 *
 * Escribe en la query string (`?q=`), igual que el resto de los filtros: el
 * resultado sobrevive al refresh y el link se puede compartir. Espera a que la
 * persona deje de tipear para no navegar con cada letra.
 */
export function Buscador({
  placeholder,
  etiqueta,
  param = "q",
}: {
  placeholder: string;
  etiqueta: string;
  param?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [valor, setValor] = React.useState(searchParams.get(param) ?? "");
  const [, startTransition] = React.useTransition();
  const id = React.useId();

  React.useEffect(() => {
    const actual = searchParams.get(param) ?? "";
    if (valor.trim() === actual) return;

    const espera = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (valor.trim()) params.set(param, valor.trim());
      else params.delete(param);
      params.delete("page");
      const query = params.toString();
      startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname));
    }, 300);

    return () => clearTimeout(espera);
  }, [valor, param, pathname, router, searchParams]);

  return (
    <label
      htmlFor={id}
      className="flex h-11 min-w-0 flex-[1_1_240px] items-center gap-2.5 rounded-xl border border-ex-border
                 bg-ex-surface px-3.5 transition-[border-color,box-shadow] sm:max-w-[360px]
                 focus-within:border-ex-blue focus-within:ring-4 focus-within:ring-ex-blue/15"
    >
      <Search className="size-[17px] shrink-0 text-ex-text-muted" aria-hidden />
      <span className="sr-only">{etiqueta}</span>
      <input
        id={id}
        type="search"
        value={valor}
        onChange={(evento) => setValor(evento.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[14px] text-ex-text outline-none placeholder:text-ex-text-disabled"
      />
    </label>
  );
}
