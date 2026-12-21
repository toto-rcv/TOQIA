import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  datetime,
  decimal,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  smallint,
  text,
  timestamp,
  tinyint,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// Import relativo y no por el alias `@/`: drizzle-kit carga este archivo por
// su cuenta, fuera del resolvedor de rutas de Next, y con el alias no lo
// encontraría.
import type { BloqueDeHorario } from "../lib/horarios";
import { ACCIONES, type Accion } from "../lib/acciones";

/* ───────────────────────────────────────────────────────────────────────────
   Jerarquía del dominio

     account (la cuenta del cliente, lo que se factura)
       └── location (cada local con su propia landing pública)
             ├── waiter   (camareros)
             └── bracelet (pulseras, opcionalmente de un camarero)
                   └── scan

   Un escaneo guarda location_id, account_id y waiter_id desnormalizados: son
   los tres ejes por los que se filtra en los reportes y así se evitan joins
   en las consultas más frecuentes.
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * De dónde sale la carta que ve el cliente.
 *   toqia → la que el local edita en /panel/carta, se actualiza sola
 *   pdf   → un PDF que el local subió y mantiene por su cuenta
 * Es una elección explícita del restaurante: antes se adivinaba (si había
 * platos ganaba la de Toqia) y nadie entendía por qué se mostraba una u otra.
 */
export const menuModes = ["toqia", "pdf"] as const;
export type MenuMode = (typeof menuModes)[number];

/** Formatos físicos que puede tener un dispositivo NFC. */
export const deviceTypes = ["pulsera", "placa"] as const;
export type DeviceType = (typeof deviceTypes)[number];

export const subscriptionStatuses = [
  "trial",
  "active",
  "past_due",
  "cancelled",
] as const;

export const accounts = mysqlTable(
  "accounts",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),

    /* Cómo se llama el rubro de esta empresa: "Ferretería", "Peluquería",
       "Restaurante". Lo escribe quien la da de alta y reemplaza a la palabra
       genérica "Empresa" donde el panel muestra de qué tipo de negocio se
       trata.

       Es texto libre y no una lista cerrada a propósito: Toqia no sabe de
       antemano a qué rubros va a llegar, y una lista fija obliga a tocar
       código —y siete archivos de traducción— cada vez que entra uno nuevo.

       Nullable: las cuentas que ya existen no tienen rubro cargado y siguen
       mostrando "Empresa" hasta que alguien se lo ponga. */
    businessType: varchar("business_type", { length: 60 }),

    // Distribuidor asignado. Es un usuario con rol "distributor".
    // Se usa en la etapa 2; el campo ya queda listo para no migrar dos veces.
    distributorId: varchar("distributor_id", { length: 36 }),

    // Suscripción: por ahora la carga el admin a mano.
    subscriptionStatus: mysqlEnum("subscription_status", subscriptionStatuses)
      .notNull()
      .default("trial"),
    subscriptionPrice: decimal("subscription_price", { precision: 10, scale: 2 }),
    subscriptionExpiresAt: datetime("subscription_expires_at"),

    active: boolean("active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [index("accounts_distributor_idx").on(table.distributorId)]
);

export const locations = mysqlTable(
  "locations",
  {
    id: int("id").autoincrement().primaryKey(),
    accountId: int("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),

    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    active: boolean("active").notNull().default(true),

    /* ── Contenido de la landing pública ──────────────────────────────────
       Todo esto lo edita el propio restaurante desde su panel. Los campos
       vacíos simplemente no muestran su botón: la página se arma con lo que
       haya cargado.

       Las URLs son TEXT y no varchar: con utf8mb4 cada varchar(2048) reserva
       8 KB dentro de la fila, y nueve columnas de URL superan el límite de
       65535 bytes por fila de InnoDB. TEXT se guarda aparte y en la fila deja
       solo un puntero. */

    // Si está vacío se usa `name`. Sirve para cuando el nombre comercial es
    // distinto del nombre interno.
    displayName: varchar("display_name", { length: 255 }),
    logoUrl: text("logo_url"),
    tagline: varchar("tagline", { length: 255 }),

    // El destino principal. Sin esto la landing no muestra el botón de reseña.
    googleReviewUrl: text("google_review_url"),

    instagramUrl: text("instagram_url"),
    // Solo dígitos con código de país, sin + ni espacios: 5491133334444
    whatsappPhone: varchar("whatsapp_phone", { length: 32 }),
    // Lo que aparece escrito al abrir el WhatsApp desde la landing. Vacío = el
    // chat se abre sin texto. No se traduce: lo lee el local, no el cliente.
    whatsappMessage: varchar("whatsapp_message", { length: 300 }),
    websiteUrl: text("website_url"),
    menuUrl: text("menu_url"),
    address: varchar("address", { length: 500 }),
    // Si está vacío pero hay dirección, la landing arma una búsqueda de Maps.
    mapsUrl: text("maps_url"),

    // Foto de portada, detrás del logo. Sin esto la cabecera queda en negro.
    coverImageUrl: text("cover_image_url"),
    // Teléfono para el botón de llamar. Puede ser distinto del de WhatsApp.
    phone: varchar("phone", { length: 32 }),
    // Reservas: link a la plataforma que use el local.
    reservationUrl: text("reservation_url"),
    // Si la landing muestra el botón "Reservar". Sin valor (los locales de
    // antes) vale lo de siempre menos el atajo automático: se muestra solo si
    // cargaron un link de reservas. Ya no aparece solo por tener WhatsApp.
    showReservations: boolean("show_reservations"),

    // Textos de la página. Tienen valores por defecto en el render, así que
    // un local recién dado de alta ya muestra algo coherente.
    welcomeKicker: varchar("welcome_kicker", { length: 120 }),
    welcomeTitle: varchar("welcome_title", { length: 200 }),
    closingMessage: varchar("closing_message", { length: 200 }),
    closingImageUrl: text("closing_image_url"),
    // Imagen que encabeza la carta, arriba de las categorías.
    menuHeaderImageUrl: text("menu_header_image_url"),
    // Cuál de las dos cartas se muestra. Ver `menuModes`.
    menuMode: mysqlEnum("menu_mode", menuModes).notNull().default("toqia"),

    /* Qué dice el botón que abre la carta.
       Vacío = "Ver menú". Es nullable a propósito y no un NOT NULL con ese
       texto por defecto: escribírselo a cada local congelaría la etiqueta, y
       el día que el default cambie no le llegaría a ninguno de los que ya
       existen. Además deja a Toqia salir de gastronomía sin tocar código: un
       comercio pone "Catálogo", una peluquería "Lista de precios". */
    menuButtonLabel: varchar("menu_button_label", { length: 40 }),
    /* La línea chica debajo del botón de la carta. Vacío = "Nuestra carta",
       por la misma razón que el texto del botón: un comercio que lo llamó
       "Catálogo" no quiere que abajo siga diciendo "Nuestra carta". */
    menuButtonSub: varchar("menu_button_sub", { length: 60 }),
    /* Ícono del botón que abre la carta, un id del mismo catálogo que las
       categorías del menú (ver `lib/menu-icons.ts`). Nulo = usar el ícono de
       siempre (cubiertos cruzados): así un local que ya existía no pierde su
       ícono el día que se agregó esta columna, y uno nuevo ve algo coherente
       sin tener que elegir nada. */
    menuButtonIcon: varchar("menu_button_icon", { length: 40 }),
    // Moneda con la que se muestran los precios de la carta.
    currency: varchar("currency", { length: 8 }).notNull().default("€"),
    /* Colores de los precios en la carta pública, `#RRGGBB` (se validan en
       `lib/color.ts` antes de guardar). Nulos = el color de siempre, así los
       locales que ya existían no cambian. El símbolo de moneda nulo sigue al
       color de los números. */
    priceColor: varchar("price_color", { length: 7 }),
    currencyColor: varchar("currency_color", { length: 7 }),

    /* ── Horarios y Wi-Fi ─────────────────────────────────────────────────
       Los dos únicos accesos que no llevan a ninguna parte: abren un panel
       con lo que el local cargó. Existen porque son las dos preguntas que un
       cliente sentado a la mesa termina buscando en Google — a qué hora
       cierran y cuál es la clave del Wi-Fi—, que es justo el viaje que esta
       página existe para evitar.

       Los horarios van en JSON y no en columnas fijas: ver `lib/horarios.ts`
       para por qué no hay un esquema de días y turnos. Como toda columna de
       esta tabla, vacío significa que el botón no se muestra. */
    hoursBlocks: json("hours_blocks").$type<BloqueDeHorario[]>(),
    hoursNote: varchar("hours_note", { length: 300 }),

    wifiSsid: varchar("wifi_ssid", { length: 100 }),
    // Puede quedar vacía: hay locales con la red abierta.
    wifiPassword: varchar("wifi_password", { length: 100 }),
    wifiNote: varchar("wifi_note", { length: 160 }),

    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [index("locations_account_idx").on(table.accountId)]
);

/* ───────────────────────────────────────────────────────────────────────────
   Archivos subidos

   Logos, portadas, fotos de platos y cartas en PDF viven acá, dentro de la
   base, y se sirven por `/api/media/<id>/<token>`.

   Por qué en la base y no en el disco del servidor: en Coolify el contenedor
   se recrea en cada deploy y el disco se pierde con él. Guardarlos acá los
   hace sobrevivir a los deploys, entrar en el backup de la base junto con el
   resto de los datos, y funcionar igual en local que en producción sin montar
   volúmenes ni contratar un bucket.

   El `token` de la URL es el checksum del contenido: cuando el local cambia
   la foto cambia la URL, así que el navegador nunca muestra la anterior aunque
   la tenga cacheada para siempre.
   ─────────────────────────────────────────────────────────────────────────── */

/** MySQL: hasta 16 MB por archivo. `blob` a secas se queda en 64 KB. */
const mediumblob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "mediumblob",
});

export const mediaKinds = [
  "logo",
  "cover",
  "closing",
  "menu_pdf",
  "menu_header",
  "dish",
] as const;
export type MediaKind = (typeof mediaKinds)[number];

export const mediaFiles = mysqlTable(
  "media_files",
  {
    id: int("id").autoincrement().primaryKey(),
    // Al borrar un local se van sus archivos. Es la única forma de que no
    // queden megabytes huérfanos en la base para siempre.
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),

    kind: mysqlEnum("kind", mediaKinds).notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: int("size_bytes").notNull(),
    // SHA-256 del contenido. Va en la URL para invalidar el caché del navegador.
    checksum: varchar("checksum", { length: 64 }).notNull(),

    data: mediumblob("data").notNull(),

    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("media_files_location_idx").on(table.locationId)]
);

export const waiters = mysqlTable(
  "waiters",
  {
    id: int("id").autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    active: boolean("active").notNull().default(true),
    /* PIN de 4 dígitos con el que se identifica en el modo validación del
       Club. Se guarda su HMAC (ver `lib/club/cripto.ts`), nunca el número:
       es determinista para poder buscar al empleado por PIN y comprobar que
       no se repita dentro del local. Nulo = todavía no tiene PIN. */
    pinHash: varchar("pin_hash", { length: 64 }),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("waiters_location_idx").on(table.locationId)]
);

/* ───────────────────────────────────────────────────────────────────────────
   Carta / menú

   Cada local arma su carta con categorías y platos. Es contenido que edita el
   propio restaurante y que ve el cliente al escanear, así que vive acá y no en
   un PDF externo: el local lo cambia desde su panel y se actualiza al toque.
   ─────────────────────────────────────────────────────────────────────────── */

export const menuCategories = mysqlTable(
  "menu_categories",
  {
    id: int("id").autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: varchar("description", { length: 255 }),
    // Id del ícono elegido en el panel (ver src/lib/menu-icons.ts). Se guarda
    // el id y no el SVG: si mañana cambia el dibujo, cambia en toda la app.
    icon: varchar("icon", { length: 32 }),
    // Orden en que se muestran. Lo maneja el panel con los botones de subir
    // y bajar; no se expone el número al usuario.
    position: smallint("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("menu_categories_location_idx").on(table.locationId)]
);

export const menuItems = mysqlTable(
  "menu_items",
  {
    id: int("id").autoincrement().primaryKey(),
    categoryId: int("category_id")
      .notNull()
      .references(() => menuCategories.id, { onDelete: "cascade" }),
    // Desnormalizado: la carta pública se arma filtrando por local, y así no
    // hace falta pasar por categorías para saber de quién es cada plato.
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),

    name: varchar("name", { length: 160 }).notNull(),
    description: varchar("description", { length: 500 }),
    // decimal y no float: con float, 19.90 se guarda como 19.899999618530273.
    price: decimal("price", { precision: 10, scale: 2 }),
    imageUrl: text("image_url"),
    // Alérgenos del plato: lista de códigos de `lib/alergenos.ts` (los 14 de
    // declaración obligatoria), cada uno una sola vez. Nulo = ninguno, así los
    // platos que ya existían no cambian.
    allergens: json("allergens").$type<string[]>(),

    position: smallint("position").notNull().default(0),
    // Sin stock hoy: se muestra tachado en vez de desaparecer, así el cliente
    // sabe que existe y puede preguntarlo mañana.
    available: boolean("available").notNull().default(true),
    active: boolean("active").notNull().default(true),

    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("menu_items_category_idx").on(table.categoryId),
    index("menu_items_location_idx").on(table.locationId),
  ]
);

/* ───────────────────────────────────────────────────────────────────────────
   Traducciones del contenido que carga cada local
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * Lo que el local escribe —el nombre de un plato, su descripción, el título de
 * bienvenida— traducido a los idiomas de la app.
 *
 * Por qué una tabla aparte y no una columna `name_en`, `name_fr`, … por cada
 * texto: son siete idiomas y crecerán. Una columna por idioma y por campo son
 * decenas de columnas, una migración cada vez que se agrega un idioma, y
 * ninguna forma de saber si una traducción quedó vieja. Acá agregar un idioma
 * no toca el esquema.
 *
 * Es una tabla polimórfica (`entity` + `entity_id`) y por eso no tiene foreign
 * key: no se puede apuntar a tres tablas distintas desde la misma columna. El
 * precio es que borrar un plato no borra solas sus traducciones; de eso se
 * encarga `src/lib/traduccion/contenido.ts`, y una fila huérfana no se muestra
 * en ningún lado porque siempre se consulta por el id de algo que existe.
 */
export const contentTranslations = mysqlTable(
  "content_translations",
  {
    id: int("id").autoincrement().primaryKey(),

    /** "menu_category" | "menu_item" | "location". */
    entity: varchar("entity", { length: 24 }).notNull(),
    entityId: int("entity_id").notNull(),
    /** Nombre del campo en el modelo: "name", "description", "welcomeTitle"… */
    field: varchar("field", { length: 32 }).notNull(),
    locale: varchar("locale", { length: 5 }).notNull(),

    value: text("value").notNull(),

    /**
     * Huella del texto original del que salió esta traducción.
     *
     * Es lo que evita pedir dos veces la misma traducción: al guardar, si el
     * original no cambió, la huella coincide y no se traduce nada. Y al revés,
     * si cambió, la traducción vieja se borra en vez de quedar mostrando el
     * plato anterior en francés.
     */
    sourceHash: varchar("source_hash", { length: 40 }).notNull(),

    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("content_translations_unico").on(
      table.entity,
      table.entityId,
      table.field,
      table.locale
    ),
    // Cómo lo lee la carta pública: todo lo de un idioma para un puñado de ids.
    index("content_translations_lectura_idx").on(
      table.entity,
      table.entityId,
      table.locale
    ),
  ]
);

export const bracelets = mysqlTable(
  "bracelets",
  {
    id: int("id").autoincrement().primaryKey(),
    // Lo que va grabado en el chip (ej. "B001"). Único en todo el sistema.
    code: varchar("code", { length: 50 }).notNull().unique(),

    /* ── Dónde está esta pulsera ──────────────────────────────────────────
       El recorrido físico es TOQIA → DISTRIBUIDOR → RESTAURANTE, y una
       pulsera puede estar parada en cualquiera de las tres etapas:

         location_id = NULL, distributor_id = NULL  → stock de Toqia
         location_id = NULL, distributor_id = X     → entregada al distribuidor
         location_id = N                            → puesta en un local

       Por eso `location_id` es nullable: antes una pulsera no podía existir
       sin local y no había forma de representar el stock. */
    locationId: int("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),

    // El distribuidor que la tiene o que la colocó. Se conserva después de
    // asignarla a un local: es lo que permite saber quién vendió qué.
    distributorId: varchar("distributor_id", { length: 36 }),

    // Camarero al que se le asignó. Null = pulsera de mesa, sin dueño.
    // onDelete: set null → borrar un camarero no borra sus pulseras.
    waiterId: int("waiter_id").references(() => waiters.id, {
      onDelete: "set null",
    }),

    // Formato físico del dispositivo. Cambia solo cómo se lo nombra en los
    // paneles; el funcionamiento es idéntico.
    deviceType: mysqlEnum("device_type", deviceTypes).notNull().default("pulsera"),

    label: varchar("label", { length: 255 }),

    // Excepción: si tiene valor, esta pulsera saltea la landing y redirige
    // directo acá. Sirve para campañas puntuales o para una pulsera que tiene
    // que ir a otro lado que el resto del local.
    overrideUrl: varchar("override_url", { length: 2048 }),

    active: boolean("active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("bracelets_location_idx").on(table.locationId),
    index("bracelets_waiter_idx").on(table.waiterId),
    index("bracelets_distributor_idx").on(table.distributorId),
  ]
);

export const scans = mysqlTable(
  "scans",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),

    // Identificador opaco que viaja a la landing. Cuando la persona toca el
    // botón de reseña, el navegador devuelve este token y así sabemos qué
    // escaneo terminó en Google. No se usa el id numérico para no exponer
    // cuántos escaneos tiene el sistema.
    token: varchar("token", { length: 36 }).notNull().unique(),

    braceletId: int("bracelet_id")
      .notNull()
      .references(() => bracelets.id, { onDelete: "cascade" }),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    accountId: int("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    // Se copia de la pulsera en el momento del escaneo. Si después la pulsera
    // cambia de camarero, los escaneos viejos siguen atribuidos al que la
    // tenía entonces, que es lo correcto para un ranking mensual.
    waiterId: int("waiter_id").references(() => waiters.id, {
      onDelete: "set null",
    }),

    scannedAt: datetime("scanned_at").notNull(),
    // Se completa si la persona tocó el botón de reseña. La tasa de
    // conversión sale de contar cuántos escaneos tienen esta columna llena.
    reviewClickedAt: datetime("review_clicked_at"),

    userAgent: varchar("user_agent", { length: 512 }),
    // SHA-256(salt + ip). Nunca se guarda la IP en claro.
    ipHash: varchar("ip_hash", { length: 64 }),

    /* Idioma en el que la persona vio la página: el que resolvió next-intl al
       abrirla y, si después lo cambió con el selector, el que eligió. De acá
       sale «Idiomas más utilizados». Nulo en las interacciones anteriores a
       que existiera la columna. */
    locale: varchar("locale", { length: 5 }),
  },
  (table) => [
    index("scans_bracelet_idx").on(table.braceletId),
    index("scans_location_idx").on(table.locationId),
    index("scans_account_idx").on(table.accountId),
    index("scans_waiter_idx").on(table.waiterId),
    index("scans_scanned_at_idx").on(table.scannedAt),
    // Los reportes filtran por local y rango de fechas casi siempre.
    index("scans_location_scanned_idx").on(table.locationId, table.scannedAt),
    index("scans_account_scanned_idx").on(table.accountId, table.scannedAt),
    // Para la deduplicación de recargas: buscar el último escaneo de esta
    // pulsera desde el mismo dispositivo.
    index("scans_dedupe_idx").on(table.braceletId, table.ipHash, table.scannedAt),
  ]
);

/* ───────────────────────────────────────────────────────────────────────────
   Qué hace el cliente después de abrir la página

   Cada interacción (`scans`) puede tener varios eventos: tocó la carta, abrió
   el Wi-Fi, cambió de idioma… Es lo que alimenta «Contenido más utilizado»
   en el Resumen y la columna de acciones en Interacciones.

   El clic a Google NO va acá: ya vive en `scans.review_clicked_at` desde el
   principio y todas las tasas de conversión salen de ahí.

   Cuelga de la interacción con ON DELETE CASCADE, así que borrar una pulsera,
   un local o una cuenta se lleva sus eventos sin código extra.
   ─────────────────────────────────────────────────────────────────────────── */

export const scanEventKinds = ACCIONES;
export type ScanEventKind = Accion;

export const scanEvents = mysqlTable(
  "scan_events",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    scanId: bigint("scan_id", { mode: "number" })
      .notNull()
      .references(() => scans.id, { onDelete: "cascade" }),
    /** Uno de `scanEventKinds`. varchar y no enum: sumar un tipo no migra. */
    kind: varchar("kind", { length: 16 }).notNull(),
    /** Dato extra del evento. Hoy solo lo usa "idioma": el idioma elegido. */
    detail: varchar("detail", { length: 16 }),
    createdAt: datetime("created_at").notNull(),
  },
  (table) => [index("scan_events_scan_kind_idx").on(table.scanId, table.kind)]
);

/* ───────────────────────────────────────────────────────────────────────────
   Better Auth
   Los nombres de tabla y columna los impone Better Auth; no cambiarlos.
   `role` y `accountId` son campos adicionales declarados en src/lib/auth.ts.
   ─────────────────────────────────────────────────────────────────────────── */

export const userRoles = ["admin", "distributor", "restaurant"] as const;
export type UserRole = (typeof userRoles)[number];

export const user = mysqlTable(
  "user",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: text("name").notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    emailVerified: boolean("emailVerified").notNull().default(false),
    image: text("image"),

    // admin: ve todo. distributor: sus cuentas asignadas. restaurant: la suya.
    role: mysqlEnum("role", userRoles).notNull().default("restaurant"),
    // Solo para role = "restaurant": a qué cuenta pertenece.
    accountId: int("accountId"),

    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("user_account_idx").on(table.accountId)]
);

export const session = mysqlTable("session", {
  id: varchar("id", { length: 36 }).primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: varchar("token", { length: 255 }).notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: varchar("userId", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = mysqlTable("account", {
  id: varchar("id", { length: 36 }).primaryKey(),
  accountId: varchar("accountId", { length: 255 }).notNull(),
  providerId: varchar("providerId", { length: 255 }).notNull(),
  userId: varchar("userId", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const verification = mysqlTable("verification", {
  id: varchar("id", { length: 36 }).primaryKey(),
  identifier: varchar("identifier", { length: 255 }).notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* ───────────────────────────────────────────────────────────────────────────
   Relaciones
   ─────────────────────────────────────────────────────────────────────────── */

export const accountsRelations = relations(accounts, ({ many }) => ({
  locations: many(locations),
  scans: many(scans),
}));

export const locationsRelations = relations(locations, ({ one, many }) => ({
  account: one(accounts, {
    fields: [locations.accountId],
    references: [accounts.id],
  }),
  waiters: many(waiters),
  bracelets: many(bracelets),
  scans: many(scans),
  menuCategories: many(menuCategories),
}));

export const menuCategoriesRelations = relations(
  menuCategories,
  ({ one, many }) => ({
    location: one(locations, {
      fields: [menuCategories.locationId],
      references: [locations.id],
    }),
    items: many(menuItems),
  })
);

export const menuItemsRelations = relations(menuItems, ({ one }) => ({
  category: one(menuCategories, {
    fields: [menuItems.categoryId],
    references: [menuCategories.id],
  }),
  location: one(locations, {
    fields: [menuItems.locationId],
    references: [locations.id],
  }),
}));

export const waitersRelations = relations(waiters, ({ one, many }) => ({
  location: one(locations, {
    fields: [waiters.locationId],
    references: [locations.id],
  }),
  bracelets: many(bracelets),
}));

export const braceletsRelations = relations(bracelets, ({ one, many }) => ({
  location: one(locations, {
    fields: [bracelets.locationId],
    references: [locations.id],
  }),
  waiter: one(waiters, {
    fields: [bracelets.waiterId],
    references: [waiters.id],
  }),
  scans: many(scans),
}));

export const scansRelations = relations(scans, ({ one }) => ({
  bracelet: one(bracelets, {
    fields: [scans.braceletId],
    references: [bracelets.id],
  }),
  location: one(locations, {
    fields: [scans.locationId],
    references: [locations.id],
  }),
  account: one(accounts, {
    fields: [scans.accountId],
    references: [accounts.id],
  }),
  waiter: one(waiters, { fields: [scans.waiterId], references: [waiters.id] }),
}));

/* Tipos derivados */
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Location = typeof locations.$inferSelect;
export type NewLocation = typeof locations.$inferInsert;
export type Waiter = typeof waiters.$inferSelect;
export type NewWaiter = typeof waiters.$inferInsert;
export type Bracelet = typeof bracelets.$inferSelect;
export type NewBracelet = typeof bracelets.$inferInsert;
export type Scan = typeof scans.$inferSelect;
export type NewScan = typeof scans.$inferInsert;
export type ScanEvent = typeof scanEvents.$inferSelect;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];
export type MenuCategory = typeof menuCategories.$inferSelect;
export type NewMenuCategory = typeof menuCategories.$inferInsert;
export type MenuItem = typeof menuItems.$inferSelect;
export type NewMenuItem = typeof menuItems.$inferInsert;
export type ContentTranslation = typeof contentTranslations.$inferSelect;
export type NewContentTranslation = typeof contentTranslations.$inferInsert;

/* ───────────────────────────────────────────────────────────────────────────
   Club de recompensas (TOQIA Club)

   Tarjeta de sellos digital por local. El cliente se registra una vez con su
   email y usa la misma cuenta en todos los locales, pero cada local solo ve
   su propia tarjeta: alias, sellos y fechas. **El email nunca sale de estas
   tablas hacia el panel de un negocio**: solo lo leen el login del cliente y
   las pantallas de /admin, que dejan registro en `club_admin_access`.

     club_programs   la configuración del club de cada local (uno por local)
     club_members    el cliente: su email y poco más
     club_cards      su tarjeta en un local: alias y sellos
     club_rewards    cada recompensa desbloqueada, con sus condiciones copiadas
                     (de la tarjeta de sellos, de bienvenida o de cumpleaños)
     club_events     cada sello y cada canje, con empleado y dispositivo
   ─────────────────────────────────────────────────────────────────────────── */

export const clubRewardTypes = ["percent", "amount", "item", "experience"] as const;
export type ClubRewardType = (typeof clubRewardTypes)[number];

/**
 * De dónde sale una recompensa: la tarjeta de sellos completa, el regalo de
 * bienvenida o el de cumpleaños. Solo la de sellos cuenta para la regla de
 * "una recompensa pendiente a la vez".
 */
export const clubRewardKinds = ["stamps", "welcome", "birthday"] as const;
export type ClubRewardKind = (typeof clubRewardKinds)[number];

export const clubPrograms = mysqlTable(
  "club_programs",
  {
    id: int("id").autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    // Apagado por defecto: un local nuevo no muestra el Club hasta que lo activa.
    enabled: boolean("enabled").notNull().default(false),
    stampsRequired: smallint("stamps_required").notNull().default(10),
    // En céntimos. Nulo = cualquier compra suma un sello.
    minPurchaseCents: int("min_purchase_cents"),
    rewardType: mysqlEnum("reward_type", clubRewardTypes).notNull().default("percent"),
    // Porcentaje (percent) o euros (amount). Nulo en item y experience.
    rewardValue: decimal("reward_value", { precision: 10, scale: 2 }),
    // Qué se regala en item y experience: "un café", "un menú para dos".
    rewardLabel: varchar("reward_label", { length: 160 }),
    // Id del catálogo de íconos de la carta (`lib/menu-icons.ts`).
    stampIcon: varchar("stamp_icon", { length: 40 }),
    // Días que dura una recompensa desbloqueada. Nulo = no caduca.
    rewardExpiryDays: smallint("reward_expiry_days"),
    minRedeemCents: int("min_redeem_cents"),
    maxDiscountCents: int("max_discount_cents"),
    terms: varchar("terms", { length: 300 }),
    // Minutos mínimos entre dos sellos de la misma tarjeta.
    cooldownMinutes: smallint("cooldown_minutes").notNull().default(10),
    // Máximo de sellos por tarjeta y día. Nulo = sin límite.
    dailyLimit: smallint("daily_limit"),

    // Regalo de bienvenida (opcional). Se da una sola vez por tarjeta.
    welcomeEnabled: boolean("welcome_enabled").notNull().default(false),
    // true = apenas se une; false = con el primer sello (una compra real).
    welcomeOnJoin: boolean("welcome_on_join").notNull().default(false),
    welcomeRewardType: varchar("welcome_reward_type", { length: 16 }).$type<ClubRewardType>(),
    welcomeRewardValue: decimal("welcome_reward_value", { precision: 10, scale: 2 }),
    welcomeRewardLabel: varchar("welcome_reward_label", { length: 160 }),
    // Días que dura. Nulo = no caduca.
    welcomeExpiryDays: smallint("welcome_expiry_days"),

    // Regalo de cumpleaños (opcional). Una vez por año y por tarjeta, durante
    // la ventana que va de `birthdayDaysBefore` antes a `birthdayDaysAfter`
    // después del día.
    birthdayEnabled: boolean("birthday_enabled").notNull().default(false),
    birthdayRewardType: varchar("birthday_reward_type", { length: 16 }).$type<ClubRewardType>(),
    birthdayRewardValue: decimal("birthday_reward_value", { precision: 10, scale: 2 }),
    birthdayRewardLabel: varchar("birthday_reward_label", { length: 160 }),
    birthdayDaysBefore: smallint("birthday_days_before"),
    birthdayDaysAfter: smallint("birthday_days_after"),

    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("club_programs_location_uq").on(table.locationId)]
);

export const clubMembers = mysqlTable(
  "club_members",
  {
    id: int("id").autoincrement().primaryKey(),
    // Siempre en minúsculas y sin espacios (ver `normalizarEmail`).
    email: varchar("email", { length: 255 }).notNull(),
    // Opcional, lo escribe el propio cliente. Es lo único personal que ve el local.
    firstName: varchar("first_name", { length: 60 }),
    locale: varchar("locale", { length: 8 }),
    // Cumpleaños, opcional y sin año: solo sirve para el regalo de cumpleaños.
    // El local no lo ve nunca.
    birthDay: tinyint("birth_day"),
    birthMonth: tinyint("birth_month"),
    // Cuándo lo cargó: el regalo exige 30 días de antigüedad y se puede
    // cambiar una vez por año.
    birthdaySetAt: datetime("birthday_set_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    lastSeenAt: datetime("last_seen_at"),
  },
  (table) => [uniqueIndex("club_members_email_uq").on(table.email)]
);

export const clubSessions = mysqlTable(
  "club_sessions",
  {
    id: int("id").autoincrement().primaryKey(),
    memberId: int("member_id")
      .notNull()
      .references(() => clubMembers.id, { onDelete: "cascade" }),
    // SHA-256 del token de la cookie: con la tabla a la vista no se entra.
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: datetime("expires_at").notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("club_sessions_token_uq").on(table.tokenHash),
    index("club_sessions_member_idx").on(table.memberId),
  ]
);

export const clubEmailCodes = mysqlTable(
  "club_email_codes",
  {
    id: int("id").autoincrement().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    // "acceso" para entrar; "cambio" para confirmar un email nuevo.
    purpose: varchar("purpose", { length: 16 }).notNull().default("acceso"),
    memberId: int("member_id"),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: smallint("attempts").notNull().default(0),
    expiresAt: datetime("expires_at").notNull(),
    consumedAt: datetime("consumed_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("club_email_codes_email_idx").on(table.email, table.createdAt)]
);

export const clubCards = mysqlTable(
  "club_cards",
  {
    id: int("id").autoincrement().primaryKey(),
    memberId: int("member_id")
      .notNull()
      .references(() => clubMembers.id, { onDelete: "cascade" }),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    // Lo que ve el local en lugar del email: "4F2K".
    alias: varchar("alias", { length: 8 }).notNull(),
    // Sellos de la tarjeta en curso. Vuelve a 0 al desbloquear la recompensa.
    stamps: smallint("stamps").notNull().default(0),
    lastStampAt: datetime("last_stamp_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("club_cards_member_location_uq").on(table.memberId, table.locationId),
    index("club_cards_location_idx").on(table.locationId),
  ]
);

/** Las condiciones de la recompensa tal como estaban al desbloquearla. */
export type ClubRewardSnapshot = {
  /** Falta en las recompensas anteriores a los regalos: son de sellos. */
  kind?: ClubRewardKind;
  type: ClubRewardType;
  value: number | null;
  label: string | null;
  minRedeemCents: number | null;
  maxDiscountCents: number | null;
  terms: string | null;
  stampsRequired: number;
};

export const clubRewards = mysqlTable(
  "club_rewards",
  {
    id: int("id").autoincrement().primaryKey(),
    cardId: int("card_id")
      .notNull()
      .references(() => clubCards.id, { onDelete: "cascade" }),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    snapshot: json("snapshot").$type<ClubRewardSnapshot>().notNull(),
    kind: varchar("kind", { length: 16 }).$type<ClubRewardKind>().notNull().default("stamps"),
    // "welcome" o "cumple-2027": con el índice único, el mismo regalo no se da
    // dos veces. Nulo en las de sellos y en los regalos anulados.
    occasion: varchar("occasion", { length: 24 }),
    unlockedAt: datetime("unlocked_at").notNull(),
    expiresAt: datetime("expires_at"),
    redeemedAt: datetime("redeemed_at"),
    redeemedByWaiterId: int("redeemed_by_waiter_id"),
    // Anulada desde el panel (el sello que la desbloqueó se anuló).
    voidedAt: datetime("voided_at"),
  },
  (table) => [
    index("club_rewards_card_idx").on(table.cardId),
    uniqueIndex("club_rewards_card_occasion_uq").on(table.cardId, table.occasion),
    index("club_rewards_location_idx").on(table.locationId, table.unlockedAt),
  ]
);

export const clubEventKinds = ["stamp", "redeem"] as const;
export type ClubEventKind = (typeof clubEventKinds)[number];

export const clubDevices = mysqlTable(
  "club_devices",
  {
    id: int("id").autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    lastUsedAt: datetime("last_used_at"),
    revokedAt: datetime("revoked_at"),
  },
  (table) => [
    uniqueIndex("club_devices_token_uq").on(table.tokenHash),
    index("club_devices_location_idx").on(table.locationId),
  ]
);

/**
 * Códigos de un solo uso para vincular una caja sin iniciar sesión en ella:
 * el dueño lo genera en su panel y se teclea (o se escanea) en /validar.
 * El código no se guarda en claro, solo su HMAC.
 */
export const clubDevicePairings = mysqlTable(
  "club_device_pairings",
  {
    id: int("id").autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    expiresAt: datetime("expires_at").notNull(),
    usedAt: datetime("used_at"),
    deviceId: int("device_id"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("club_device_pairings_code_uq").on(table.codeHash),
    index("club_device_pairings_location_idx").on(table.locationId),
  ]
);

export const clubEvents = mysqlTable(
  "club_events",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    locationId: int("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    cardId: int("card_id")
      .notNull()
      .references(() => clubCards.id, { onDelete: "cascade" }),
    kind: mysqlEnum("kind", clubEventKinds).notNull(),
    // El sello que completó la tarjeta, o el canje: la recompensa en juego.
    rewardId: int("reward_id"),
    waiterId: int("waiter_id").references(() => waiters.id, { onDelete: "set null" }),
    deviceId: int("device_id"),
    // Identificador que manda la pantalla de caja: un doble toque o un
    // reintento de red llegan con la misma clave y la base rechaza el segundo.
    requestKey: varchar("request_key", { length: 64 }).notNull(),
    createdAt: datetime("created_at").notNull(),
    voidedAt: datetime("voided_at"),
    voidedBy: varchar("voided_by", { length: 160 }),
    voidReason: varchar("void_reason", { length: 200 }),
  },
  (table) => [
    uniqueIndex("club_events_request_uq").on(table.requestKey),
    index("club_events_location_idx").on(table.locationId, table.createdAt),
    index("club_events_card_idx").on(table.cardId, table.createdAt),
  ]
);

/**
 * Cada vez que un administrador de TOQIA mira o cambia los datos de un socio.
 * Sin clave foránea a propósito: si el socio borra su cuenta, el registro de
 * quién lo consultó tiene que seguir existiendo.
 */
export const clubAdminAccess = mysqlTable(
  "club_admin_access",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    adminUserId: varchar("admin_user_id", { length: 36 }).notNull(),
    adminEmail: varchar("admin_email", { length: 255 }).notNull(),
    memberId: int("member_id"),
    action: varchar("action", { length: 40 }).notNull(),
    reason: varchar("reason", { length: 300 }).notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("club_admin_access_created_idx").on(table.createdAt)]
);
