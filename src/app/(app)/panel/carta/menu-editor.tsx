"use client";

import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Eye,
  Languages,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import * as React from "react";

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
import { AlergenoIcono } from "@/components/landing/alergeno-icono";
import { MenuIcon } from "@/components/landing/menu-icons";
import { SelectorDeIcono } from "@/components/landing/icon-selector";
import { FileField } from "@/components/ui/file-field";
import { Input, Label, Textarea } from "@/components/ui/input";
import type { MenuCategoryRow } from "@/db/queries/menu";
import { alergenosGuardados } from "@/lib/alergenos";
import { palabrasProtegidas } from "@/lib/traduccion/marcas";
import { cn } from "@/lib/utils";
import { SelectorAlergenos } from "./selector-alergenos";
import {
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  moveCategory,
  moveItem,
  toggleCategory,
  toggleItemAvailable,
  updateCategory,
  updateItem,
} from "./actions";

/**
 * Editor de la carta.
 *
 * Todo se edita en la misma pantalla, sin navegar: el restaurante suele estar
 * corrigiendo un precio o marcando un plato agotado con el local abierto, y
 * cada pantalla de por medio es tiempo que no tiene.
 */
export function MenuEditor({
  locationId,
  currency,
  categories,
}: {
  locationId: number;
  currency: string;
  categories: MenuCategoryRow[];
}) {
  const t = useTranslations("CartaAdmin");

  return (
    <div className="space-y-3">
      {categories.length === 0 ? (
        <div className="rounded-card border border-ex-border bg-ex-surface px-5 py-14 text-center">
          <p className="text-sm text-ex-text-muted">{t("cartaVacia")}</p>
          <div className="mt-4 flex justify-center">
            <NewCategoryDialog locationId={locationId} />
          </div>
        </div>
      ) : (
        categories.map((categoria, index) => (
          <CategoryBlock
            key={categoria.id}
            categoria={categoria}
            locationId={locationId}
            currency={currency}
            esPrimera={index === 0}
            esUltima={index === categories.length - 1}
          />
        ))
      )}
    </div>
  );
}

function CategoryBlock({
  categoria,
  locationId,
  currency,
  esPrimera,
  esUltima,
}: {
  categoria: MenuCategoryRow;
  locationId: number;
  currency: string;
  esPrimera: boolean;
  esUltima: boolean;
}) {
  const t = useTranslations("CartaAdmin");
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function correr(accion: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const resultado = await accion();
      if (!resultado.ok) setError(resultado.error ?? t("noSePudo"));
    });
  }

  return (
    <section
      className={cn(
        "overflow-hidden rounded-card border border-ex-border bg-ex-surface",
        !categoria.active && "opacity-60"
      )}
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-ex-border-subtle px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <MenuIcon
            name={categoria.icon}
            className="mt-0.5 size-[18px] shrink-0 text-ex-text-secondary"
          />

          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-ex-text">
              {categoria.name}
              {!categoria.active ? (
                <span className="ml-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ex-text-muted">
                  {t("oculta")}
                </span>
              ) : null}
            </h2>
            {categoria.description ? (
              <p className="mt-0.5 text-[12px] text-ex-text-muted">
                {categoria.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <IconButton
            title={t("subir")}
            disabled={pending || esPrimera}
            onClick={() => correr(() => moveCategory(categoria.id, locationId, "arriba"))}
          >
            <ChevronUp className="size-3.5" />
          </IconButton>
          <IconButton
            title={t("bajar")}
            disabled={pending || esUltima}
            onClick={() => correr(() => moveCategory(categoria.id, locationId, "abajo"))}
          >
            <ChevronDown className="size-3.5" />
          </IconButton>
          <IconButton
            title={categoria.active ? t("ocultarCategoria") : t("mostrarCategoria")}
            disabled={pending}
            onClick={() =>
              correr(() => toggleCategory(categoria.id, locationId, !categoria.active))
            }
          >
            {categoria.active ? (
              <EyeOff className="size-3.5" />
            ) : (
              <Eye className="size-3.5" />
            )}
          </IconButton>
          <EditCategoryDialog categoria={categoria} locationId={locationId} />
          <DeleteCategoryDialog categoria={categoria} locationId={locationId} />
        </div>
      </header>

      {error ? (
        <p role="alert" className="border-b border-ex-border-subtle px-5 py-2 text-xs text-ex-danger">
          {error}
        </p>
      ) : null}

      {categoria.items.length === 0 ? (
        <p className="px-5 py-6 text-center text-xs text-ex-text-muted">
          {t("sinPlatosCategoria")}
        </p>
      ) : (
        <ul>
          {categoria.items.map((plato, index) => (
            <ItemRow
              key={plato.id}
              plato={plato}
              categoria={categoria}
              locationId={locationId}
              currency={currency}
              esPrimero={index === 0}
              esUltimo={index === categoria.items.length - 1}
            />
          ))}
        </ul>
      )}

      <div className="border-t border-ex-border-subtle px-5 py-3">
        <NewItemDialog categoryId={categoria.id} locationId={locationId} currency={currency} />
      </div>
    </section>
  );
}

function ItemRow({
  plato,
  categoria,
  locationId,
  currency,
  esPrimero,
  esUltimo,
}: {
  plato: MenuCategoryRow["items"][number];
  categoria: MenuCategoryRow;
  locationId: number;
  currency: string;
  esPrimero: boolean;
  esUltimo: boolean;
}) {
  const t = useTranslations("CartaAdmin");
  const tAlergenos = useTranslations("Alergenos");
  const formato = useFormatter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function correr(accion: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const resultado = await accion();
      if (!resultado.ok) setError(resultado.error ?? t("noSePudo"));
    });
  }

  return (
    <li className="ex-card-flush flex items-center gap-3 px-4 py-3 sm:px-5">
      {plato.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={plato.imageUrl}
          alt=""
          className="size-11 shrink-0 rounded-control object-cover"
        />
      ) : (
        <div className="size-11 shrink-0 rounded-control border border-dashed border-ex-border" />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span
            className={cn(
              "truncate text-[14px] font-medium text-ex-text",
              !plato.available && "line-through opacity-60"
            )}
          >
            {plato.name}
          </span>
          {plato.price ? (
            // Mismo formato que ve el cliente: sin el ".00" cuando es redondo.
            <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ex-text-secondary">
              {formatearPrecio(plato.price, currency, formato)}
            </span>
          ) : null}
        </div>

        {plato.allergens.length > 0 ? (
          <ul aria-label={t("alergenosTitulo")} className="mt-1 flex flex-wrap gap-1">
            {alergenosGuardados(plato.allergens).map((codigo) => (
              <li key={codigo}>
                <AlergenoIcono
                  codigo={codigo}
                  titulo={tAlergenos(codigo)}
                  className="size-[18px]"
                />
              </li>
            ))}
          </ul>
        ) : null}

        {plato.description ? (
          <p className="mt-0.5 truncate text-[12px] text-ex-text-muted">
            {plato.description}
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="mt-1 text-[11px] text-ex-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <IconButton
          title={t("subir")}
          disabled={pending || esPrimero}
          onClick={() => correr(() => moveItem(plato.id, locationId, "arriba"))}
        >
          <ChevronUp className="size-3.5" />
        </IconButton>
        <IconButton
          title={t("bajar")}
          disabled={pending || esUltimo}
          onClick={() => correr(() => moveItem(plato.id, locationId, "abajo"))}
        >
          <ChevronDown className="size-3.5" />
        </IconButton>
        <IconButton
          title={plato.available ? t("marcarAgotado") : t("volverAOfrecer")}
          disabled={pending}
          onClick={() =>
            correr(() => toggleItemAvailable(plato.id, locationId, !plato.available))
          }
        >
          {plato.available ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </IconButton>
        <EditItemDialog
          plato={plato}
          categoria={categoria}
          locationId={locationId}
          currency={currency}
        />
        <DeleteItemDialog plato={plato} locationId={locationId} />
      </div>
    </li>
  );
}

/* ── Diálogos ────────────────────────────────────────────────────────────── */

export function NewCategoryDialog({ locationId }: { locationId: number }) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const resultado = await createCategory(formData);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      formRef.current?.reset();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus />
        {t("nuevaCategoria")}
      </Button>

      <DialogContent>
        <form ref={formRef} onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("nuevaCategoria")}</DialogTitle>
            <DialogDescription>{t("nuevaCategoriaDesc")}</DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <input type="hidden" name="locationId" value={locationId} />

            <AyudaAsterisco />

            <div className="space-y-1.5">
              <Label htmlFor="cat-name">{t("nombre")}</Label>
              <Input
                id="cat-name"
                name="name"
                required
                placeholder={t("nombreCategoriaPlaceholder")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">
                {t("descripcion")}{" "}
                <span className="text-ex-text-disabled">{t("opcional")}</span>
              </Label>
              <Input
                id="cat-desc"
                name="description"
                placeholder={t("descCategoriaPlaceholder")}
              />
            </div>

            <SelectorDeIcono
              name="icon"
              ayudaElegido={t("iconoElegido")}
              ayudaVacio={t("iconoVacio")}
            />

            {error ? <ErrorBox message={error} /> : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {t("cancelar")}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? t("creando") : t("crear")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditCategoryDialog({
  categoria,
  locationId,
}: {
  categoria: MenuCategoryRow;
  locationId: number;
}) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const resultado = await updateCategory(formData);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <IconButton title={t("editarCategoria")} onClick={() => setOpen(true)}>
        <Settings2 className="size-3.5" />
      </IconButton>

      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("editarCategoria")}</DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <input type="hidden" name="id" value={categoria.id} />
            <input type="hidden" name="locationId" value={locationId} />

            <AyudaAsterisco />

            <div className="space-y-1.5">
              <Label htmlFor={`c-name-${categoria.id}`}>{t("nombre")}</Label>
              <Input
                id={`c-name-${categoria.id}`}
                name="name"
                defaultValue={categoria.name}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`c-desc-${categoria.id}`}>{t("descripcion")}</Label>
              <Input
                id={`c-desc-${categoria.id}`}
                name="description"
                defaultValue={categoria.description ?? ""}
              />
            </div>

            <SelectorDeIcono
              name="icon"
              inicial={categoria.icon}
              ayudaElegido={t("iconoElegido")}
              ayudaVacio={t("iconoVacio")}
            />

            {error ? <ErrorBox message={error} /> : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {t("cancelar")}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? t("guardando") : t("guardar")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteCategoryDialog({
  categoria,
  locationId,
}: {
  categoria: MenuCategoryRow;
  locationId: number;
}) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <IconButton title={t("borrarCategoria")} danger onClick={() => setOpen(true)}>
        <Trash2 className="size-3.5" />
      </IconButton>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("borrarNombre", { nombre: categoria.name })}</DialogTitle>
          <DialogDescription>
            {/* Se dice el número exacto: no es lo mismo perder una categoría
                vacía que una con veinte platos cargados. */}
            {t("borrarCategoriaDesc", { n: categoria.items.length })}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>{error ? <ErrorBox message={error} /> : null}</DialogBody>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            {t("cancelar")}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const resultado = await deleteCategory(categoria.id, locationId);
                if (!resultado.ok) {
                  setError(resultado.error);
                  return;
                }
                setOpen(false);
              });
            }}
          >
            {pending ? t("borrando") : t("borrarIgual")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewItemDialog({
  categoryId,
  locationId,
  currency,
}: {
  categoryId: number;
  locationId: number;
  currency: string;
}) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const resultado = await createItem(formData);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      formRef.current?.reset();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Plus />
        {t("agregarPlato")}
      </Button>

      <DialogContent>
        <form ref={formRef} onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("nuevoPlato")}</DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <input type="hidden" name="categoryId" value={categoryId} />
            <input type="hidden" name="locationId" value={locationId} />
            <ItemFields currency={currency} />
            {error ? <ErrorBox message={error} /> : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {t("cancelar")}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? t("agregando") : t("agregar")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditItemDialog({
  plato,
  categoria,
  locationId,
  currency,
}: {
  plato: MenuCategoryRow["items"][number];
  categoria: MenuCategoryRow;
  locationId: number;
  currency: string;
}) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const resultado = await updateItem(formData);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <IconButton title={t("editarPlato")} onClick={() => setOpen(true)}>
        <Settings2 className="size-3.5" />
      </IconButton>

      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("editarPlato")}</DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <input type="hidden" name="id" value={plato.id} />
            <input type="hidden" name="locationId" value={locationId} />
            <input type="hidden" name="categoryId" value={categoria.id} />
            <ItemFields currency={currency} plato={plato} />
            {error ? <ErrorBox message={error} /> : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {t("cancelar")}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? t("guardando") : t("guardar")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteItemDialog({
  plato,
  locationId,
}: {
  plato: MenuCategoryRow["items"][number];
  locationId: number;
}) {
  const t = useTranslations("CartaAdmin");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <IconButton title={t("borrarPlato")} danger onClick={() => setOpen(true)}>
        <Trash2 className="size-3.5" />
      </IconButton>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("borrarNombre", { nombre: plato.name })}</DialogTitle>
          <DialogDescription>{t("borrarPlatoDesc")}</DialogDescription>
        </DialogHeader>

        <DialogBody>{error ? <ErrorBox message={error} /> : null}</DialogBody>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            {t("cancelar")}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const resultado = await deleteItem(plato.id, locationId);
                if (!resultado.ok) {
                  setError(resultado.error);
                  return;
                }
                setOpen(false);
              });
            }}
          >
            {pending ? t("borrando") : t("borrar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ItemFields({
  currency,
  plato,
}: {
  currency: string;
  plato?: MenuCategoryRow["items"][number];
}) {
  const t = useTranslations("CartaAdmin");
  const id = plato?.id ?? "nuevo";

  return (
    <>
      <AyudaAsterisco />

      <div className="grid grid-cols-[1fr_120px] gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`i-name-${id}`}>{t("nombre")}</Label>
          <Input
            id={`i-name-${id}`}
            name="name"
            defaultValue={plato?.name ?? ""}
            required
            placeholder={t("nombrePlatoPlaceholder")}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`i-price-${id}`}>
            {t("precio", { moneda: currency })}
          </Label>
          <Input
            id={`i-price-${id}`}
            name="price"
            defaultValue={plato?.price ?? ""}
            placeholder="12"
            inputMode="decimal"
            className="font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`i-desc-${id}`}>
          {t("descripcion")}{" "}
          <span className="text-ex-text-disabled">{t("opcional")}</span>
        </Label>
        <Textarea
          id={`i-desc-${id}`}
          name="description"
          rows={2}
          defaultValue={plato?.description ?? ""}
          placeholder={t("descPlatoPlaceholder")}
        />
      </div>

      <SelectorAlergenos inicial={plato?.allergens} />

      <FileField
        name="image"
        label={t("fotoPlato")}
        actual={plato?.imageUrl ?? null}
        formato="imagen"
        hint={t("fotoPlatoHint")}
      />
    </>
  );
}

/* ── Piezas chicas ───────────────────────────────────────────────────────── */

/**
 * Recordatorio del asterisco en cada formulario de la carta, para que nadie
 * tenga que acordarse: el nombre y la descripción se traducen solos, y una
 * palabra con `*` delante queda igual en todos los idiomas.
 *
 * Escucha lo que se escribe en su formulario y muestra en vivo qué palabras
 * quedan protegidas, así se ve enseguida si el asterisco quedó bien puesto.
 */
function AyudaAsterisco() {
  const t = useTranslations("CartaAdmin");
  const ref = React.useRef<HTMLDivElement>(null);
  const [palabras, setPalabras] = React.useState<string[]>([]);

  React.useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;

    const revisar = () => {
      const textos = Array.from(
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          'input[name="name"], input[name="description"], textarea[name="description"]'
        ),
        (campo) => campo.value
      );
      setPalabras(palabrasProtegidas(textos.join(" ")));
    };

    revisar();
    form.addEventListener("input", revisar);
    return () => form.removeEventListener("input", revisar);
  }, []);

  return (
    <div
      ref={ref}
      className="flex gap-3 rounded-xl border border-ex-blue/15 bg-ex-blue-wash/60 px-3.5 py-3"
    >
      <Languages className="mt-0.5 size-4 shrink-0 text-ex-blue" aria-hidden />
      <div className="min-w-0 space-y-1.5">
        <p className="text-[12.5px] leading-relaxed text-ex-text-secondary">
          {t.rich("traduccionAyuda", {
            code: (trozo) => (
              <code className="rounded-[5px] border border-ex-border bg-white dark:bg-ex-elevated px-1.5 py-px font-mono text-[12px] font-semibold text-ex-text">
                {trozo}
              </code>
            ),
          })}
        </p>
        {palabras.length > 0 ? (
          <p aria-live="polite" className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-ex-text">
            {t("noSeTraducen")}
            {palabras.map((palabra) => (
              <span
                key={palabra}
                className="rounded-pill bg-white dark:bg-ex-elevated px-2 py-0.5 font-mono text-[11.5px] font-semibold text-ex-blue-deep ring-1 ring-ex-blue/20"
              >
                {palabra}
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </div>
  );
}


function IconButton({
  title,
  onClick,
  disabled,
  danger = false,
  children,
}: {
  title: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-control border",
        "border-ex-border text-ex-text-muted transition-colors duration-150",
        "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-30",
        danger
          ? "hover:border-ex-danger/40 hover:text-ex-danger"
          : "hover:border-ex-blue/40 hover:text-ex-text"
      )}
    >
      {children}
    </button>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-control border border-ex-danger/25 bg-ex-danger/10 px-3 py-2 text-xs text-ex-danger"
    >
      {message}
    </p>
  );
}

/**
 * Igual que en la carta pública: "6500 $" y no "$6500.00".
 *
 * El separador decimal sale del idioma activo (12,50 en castellano, 12.50 en
 * inglés): el número tiene que leerse igual acá que en la página del cliente.
 * `currency` es el símbolo que cargó el local ("€", "$"), no un código ISO,
 * así que se formatea el número y el símbolo se pone aparte, después.
 */
function formatearPrecio(
  price: string,
  currency: string,
  formato: ReturnType<typeof useFormatter>
): string {
  const numero = Number(price);
  if (!Number.isFinite(numero)) return `${price} ${currency}`;

  const texto = Number.isInteger(numero)
    ? formato.number(numero)
    : formato.number(numero, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

  return `${texto} ${currency}`;
}
