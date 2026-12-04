/**
 * Sustituto de `next-intl/server` para correr `email.ts` fuera de Next (solo
 * para este script de prueba). Carga los textos del idioma pedido desde
 * messages/*.json, igual que la app.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "next-intl";

export async function getTranslations({ locale, namespace }: { locale: string; namespace: string }) {
  const messages = JSON.parse(readFileSync(join(process.cwd(), "messages", `${locale}.json`), "utf8"));
  return createTranslator({ locale, messages, namespace } as never) as never;
}
