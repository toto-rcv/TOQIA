import { getTableColumns, getTableName, is } from "drizzle-orm";
import { MySqlTable } from "drizzle-orm/mysql-core";
import type mysql from "mysql2/promise";

import * as esquema from "@/db/schema";

/**
 * Puesta al día del esquema de una base que ya tiene datos.
 *
 * Vive acá y no en `scripts/` porque se usa desde dos lados:
 *
 *  - `npm run migrate` (scripts/migrar-esquema.ts), para desarrollo.
 *  - `/admin/mantenimiento`, para producción — donde normalmente no hay una
 *    terminal a mano y `tsx` es una dependencia de desarrollo que puede no
 *    estar instalada en el contenedor.
 *
 * Por qué existe esto y no alcanza con `drizzle-kit push`: ante *cualquier*
 * cambio de tipo de columna, push emite un `truncate table <tabla>` "por las
 * dudas" antes de tocar nada. Ese truncate falla siempre (MySQL no deja
 * truncar una tabla referenciada por una foreign key) y push aborta ahí,
 * dejando el resto de los cambios sin aplicar. Y si llegara a funcionar sería
 * peor: se llevaría los datos por delante.
 *
 * Acá cada cambio se aplica a mano, en orden, y sin borrar ni una fila. Cada
 * paso consulta `information_schema` antes de tocar nada, así que correrlo dos
 * veces no hace daño: la segunda vez no hay nada para hacer.
 */

export type EstadoPaso =
  /** Falta y hay que aplicarlo (solo aparece en el diagnóstico). */
  | "pendiente"
  /** Se acaba de aplicar. */
  | "aplicado"
  /** Ya estaba en la base. */
  | "ya-estaba"
  /** No corresponde en esta base (la columna vieja ni siquiera existe). */
  | "no-aplica";

export type PasoMigracion = {
  grupo: string;
  descripcion: string;
  estado: EstadoPaso;
};

export type InformeMigracion = {
  base: string;
  pasos: PasoMigracion[];
  pendientes: number;
  aplicados: number;
  yaEstaban: number;
  /** true si la base está al día: no queda ningún paso pendiente. */
  alDia: boolean;
};

/**
 * Revisa el esquema sin tocar nada y devuelve qué falta.
 * Es lo que muestra la página de mantenimiento antes de que nadie apriete
 * ningún botón.
 */
export function revisarEsquema(pool: mysql.Pool): Promise<InformeMigracion> {
  return recorrer(pool, true);
}

/** Aplica lo que falte. Idempotente: lo que ya está se saltea. */
export function aplicarMigraciones(pool: mysql.Pool): Promise<InformeMigracion> {
  return recorrer(pool, false);
}

/* ── Motor ────────────────────────────────────────────────────────────────── */

async function recorrer(
  pool: mysql.Pool,
  soloDiagnostico: boolean
): Promise<InformeMigracion> {
  const ctx = await crearContexto(pool, soloDiagnostico);

  if (!(await ctx.existeTabla("locations"))) {
    throw new Error(
      "La tabla `locations` no existe: esta base todavía no tiene el esquema " +
        "base. Corré `npm run db:push -- --force` sobre una base vacía antes " +
        "de migrar."
    );
  }

  await crearTablasDeCarta(ctx);
  await crearTablaDeArchivos(ctx);
  await crearTablaDeTraducciones(ctx);
  await agregarColumnas(ctx);
  await crearTablaDeEventos(ctx);
  await crearTablasDelClub(ctx);
  await configurarModoDeCarta(ctx);
  await habilitarStockDePulseras(ctx);
  await ensancharEnums(ctx);
  await convertirUrlsATexto(ctx);
  await normalizarFechas(ctx);
  await verificarContraElEsquema(ctx);

  const pendientes = ctx.pasos.filter((p) => p.estado === "pendiente").length;
  const aplicados = ctx.pasos.filter((p) => p.estado === "aplicado").length;
  const yaEstaban = ctx.pasos.filter((p) => p.estado === "ya-estaba").length;

  return {
    base: ctx.base,
    pasos: ctx.pasos,
    pendientes,
    aplicados,
    yaEstaban,
    alDia: pendientes === 0,
  };
}

type Contexto = {
  base: string;
  soloDiagnostico: boolean;
  pasos: PasoMigracion[];
  grupo: string;
  existeTabla(tabla: string): Promise<boolean>;
  /** Tipo declarado de la columna, o null si no existe. */
  tipoColumna(tabla: string, columna: string): Promise<string | null>;
  existeIndice(tabla: string, indice: string): Promise<boolean>;
  /** Aplica un cambio (o lo anota como pendiente si es un diagnóstico). */
  correr(descripcion: string, sql: string): Promise<void>;
  anotar(descripcion: string, estado: EstadoPaso): void;
  consulta<T extends mysql.RowDataPacket[] | mysql.ResultSetHeader>(
    sql: string,
    valores?: unknown[]
  ): Promise<T>;
};

async function crearContexto(
  pool: mysql.Pool,
  soloDiagnostico: boolean
): Promise<Contexto> {
  const consulta = async <
    T extends mysql.RowDataPacket[] | mysql.ResultSetHeader,
  >(
    sql: string,
    valores?: unknown[]
  ): Promise<T> => {
    const [filas] = await pool.query<T>(sql, valores);
    return filas;
  };

  // Se le pregunta a la base cómo se llama en vez de deducirlo de la URL: así
  // funciona igual con una URL de conexión rara o con un socket.
  const filas = await consulta<mysql.RowDataPacket[]>(
    "SELECT DATABASE() AS base"
  );
  const base = String(filas[0]?.base ?? "");
  if (!base) {
    throw new Error("La conexión no tiene una base seleccionada.");
  }

  const ctx: Contexto = {
    base,
    soloDiagnostico,
    pasos: [],
    grupo: "",
    consulta,

    async existeTabla(tabla) {
      const filas = await consulta<mysql.RowDataPacket[]>(
        `SELECT 1 FROM information_schema.TABLES
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? LIMIT 1`,
        [base, tabla]
      );
      return filas.length > 0;
    },

    async tipoColumna(tabla, columna) {
      const filas = await consulta<mysql.RowDataPacket[]>(
        `SELECT COLUMN_TYPE FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
        [base, tabla, columna]
      );
      return filas.length > 0 ? String(filas[0].COLUMN_TYPE) : null;
    },

    async existeIndice(tabla, indice) {
      const filas = await consulta<mysql.RowDataPacket[]>(
        `SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
        [base, tabla, indice]
      );
      return filas.length > 0;
    },

    anotar(descripcion, estado) {
      ctx.pasos.push({ grupo: ctx.grupo, descripcion, estado });
    },

    async correr(descripcion, sql) {
      if (soloDiagnostico) {
        ctx.anotar(descripcion, "pendiente");
        return;
      }
      try {
        await consulta<mysql.ResultSetHeader>(sql);
        ctx.anotar(descripcion, "aplicado");
      } catch (error) {
        // El mensaje de MySQL solo dice qué falló; sin saber en qué paso, no
        // sirve para arreglarlo.
        const detalle = error instanceof Error ? error.message : String(error);
        throw new Error(`Falló "${descripcion}": ${detalle}`, { cause: error });
      }
    },
  };

  return ctx;
}

/* ── 1. Tablas nuevas de la carta ─────────────────────────────────────────── */

async function crearTablasDeCarta(ctx: Contexto) {
  ctx.grupo = "Carta digital";

  if (await ctx.existeTabla("menu_categories")) {
    ctx.anotar("tabla menu_categories", "ya-estaba");
  } else {
    await ctx.correr(
      "tabla menu_categories",
      `CREATE TABLE \`menu_categories\` (
        \`id\` int AUTO_INCREMENT NOT NULL,
        \`location_id\` int NOT NULL,
        \`name\` varchar(120) NOT NULL,
        \`description\` varchar(255),
        \`position\` smallint NOT NULL DEFAULT 0,
        \`active\` boolean NOT NULL DEFAULT true,
        \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`menu_categories_id\` PRIMARY KEY(\`id\`),
        CONSTRAINT \`menu_categories_location_id_locations_id_fk\`
          FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
      )`
    );
  }

  if (await ctx.existeTabla("menu_items")) {
    ctx.anotar("tabla menu_items", "ya-estaba");
  } else {
    await ctx.correr(
      "tabla menu_items",
      `CREATE TABLE \`menu_items\` (
        \`id\` int AUTO_INCREMENT NOT NULL,
        \`category_id\` int NOT NULL,
        \`location_id\` int NOT NULL,
        \`name\` varchar(160) NOT NULL,
        \`description\` varchar(500),
        \`price\` decimal(10,2),
        \`image_url\` text,
        \`position\` smallint NOT NULL DEFAULT 0,
        \`available\` boolean NOT NULL DEFAULT true,
        \`active\` boolean NOT NULL DEFAULT true,
        \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`menu_items_id\` PRIMARY KEY(\`id\`),
        CONSTRAINT \`menu_items_category_id_menu_categories_id_fk\`
          FOREIGN KEY (\`category_id\`) REFERENCES \`menu_categories\`(\`id\`) ON DELETE cascade,
        CONSTRAINT \`menu_items_location_id_locations_id_fk\`
          FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
      )`
    );
  }

  const indices: Array<[string, string, string]> = [
    ["menu_categories", "menu_categories_location_idx", "(`location_id`)"],
    ["menu_items", "menu_items_category_idx", "(`category_id`)"],
    ["menu_items", "menu_items_location_idx", "(`location_id`)"],
  ];

  for (const [tabla, indice, columnas] of indices) {
    if (await ctx.existeIndice(tabla, indice)) {
      ctx.anotar(`índice ${indice}`, "ya-estaba");
    } else {
      await ctx.correr(
        `índice ${indice}`,
        `CREATE INDEX \`${indice}\` ON \`${tabla}\` ${columnas}`
      );
    }
  }
}

/* ── 1b. Archivos subidos ─────────────────────────────────────────────────── */

async function crearTablaDeArchivos(ctx: Contexto) {
  ctx.grupo = "Archivos subidos";

  if (await ctx.existeTabla("media_files")) {
    ctx.anotar("tabla media_files", "ya-estaba");
  } else {
    // mediumblob: hasta 16 MB por archivo. `blob` a secas se queda en 64 KB y
    // no entra ni un logo.
    await ctx.correr(
      "tabla media_files",
      `CREATE TABLE \`media_files\` (
        \`id\` int AUTO_INCREMENT NOT NULL,
        \`location_id\` int NOT NULL,
        \`kind\` enum('logo','cover','closing','menu_pdf','menu_header','dish') NOT NULL,
        \`filename\` varchar(255) NOT NULL,
        \`mime_type\` varchar(100) NOT NULL,
        \`size_bytes\` int NOT NULL,
        \`checksum\` varchar(64) NOT NULL,
        \`data\` mediumblob NOT NULL,
        \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`media_files_id\` PRIMARY KEY(\`id\`),
        CONSTRAINT \`media_files_location_id_locations_id_fk\`
          FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
      )`
    );
  }

  if (await ctx.existeIndice("media_files", "media_files_location_idx")) {
    ctx.anotar("índice media_files_location_idx", "ya-estaba");
  } else {
    await ctx.correr(
      "índice media_files_location_idx",
      "CREATE INDEX `media_files_location_idx` ON `media_files` (`location_id`)"
    );
  }
}

/* ── 1c. Traducciones del contenido ───────────────────────────────────────── */

/**
 * La tabla donde se guarda cada texto del local traducido a los siete idiomas.
 *
 * Sin foreign key a propósito: `entity_id` apunta a `menu_items`,
 * `menu_categories` o `locations` según la fila, y una columna no puede
 * referenciar tres tablas. El borrado en cascada lo hace el código.
 */
async function crearTablaDeTraducciones(ctx: Contexto) {
  ctx.grupo = "Traducciones del contenido";

  if (await ctx.existeTabla("content_translations")) {
    ctx.anotar("tabla content_translations", "ya-estaba");
  } else {
    await ctx.correr(
      "tabla content_translations",
      `CREATE TABLE \`content_translations\` (
        \`id\` int AUTO_INCREMENT NOT NULL,
        \`entity\` varchar(24) NOT NULL,
        \`entity_id\` int NOT NULL,
        \`field\` varchar(32) NOT NULL,
        \`locale\` varchar(5) NOT NULL,
        \`value\` text NOT NULL,
        \`source_hash\` varchar(40) NOT NULL,
        \`updated_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`content_translations_id\` PRIMARY KEY(\`id\`)
      )`
    );
  }

  const indices: Array<[string, string, string]> = [
    // El único que importa de verdad: es el que hace que guardar dos veces no
    // duplique filas, porque el INSERT usa ON DUPLICATE KEY.
    [
      "content_translations_unico",
      "CREATE UNIQUE INDEX",
      "(`entity`, `entity_id`, `field`, `locale`)",
    ],
    [
      "content_translations_lectura_idx",
      "CREATE INDEX",
      "(`entity`, `entity_id`, `locale`)",
    ],
  ];

  for (const [indice, comando, columnas] of indices) {
    if (await ctx.existeIndice("content_translations", indice)) {
      ctx.anotar(`índice ${indice}`, "ya-estaba");
    } else {
      await ctx.correr(
        `índice ${indice}`,
        `${comando} \`${indice}\` ON \`content_translations\` ${columnas}`
      );
    }
  }
}

/* ── 2. Columnas nuevas ───────────────────────────────────────────────────── */

async function agregarColumnas(ctx: Contexto) {
  ctx.grupo = "Columnas nuevas";

  const nuevas: Array<[string, string, string]> = [
    ["bracelets", "device_type", "enum('pulsera','placa') NOT NULL DEFAULT 'pulsera'"],
    ["locations", "menu_header_image_url", "text"],
    ["menu_categories", "icon", "varchar(32)"],
    ["locations", "cover_image_url", "text"],
    ["locations", "phone", "varchar(32)"],
    ["locations", "reservation_url", "text"],
    ["locations", "show_reservations", "tinyint(1)"],
    ["locations", "whatsapp_message", "varchar(300)"],
    ["locations", "welcome_kicker", "varchar(120)"],
    ["locations", "welcome_title", "varchar(200)"],
    ["locations", "closing_message", "varchar(200)"],
    ["locations", "closing_image_url", "text"],
    ["locations", "currency", "varchar(8) NOT NULL DEFAULT '€'"],
    ["locations", "price_color", "varchar(7)"],
    ["locations", "currency_color", "varchar(7)"],
    ["menu_items", "allergens", "json"],
    ["locations", "menu_button_label", "varchar(40)"],
    ["locations", "menu_button_sub", "varchar(60)"],
    ["locations", "menu_button_icon", "varchar(40)"],
    ["accounts", "business_type", "varchar(60)"],
    ["locations", "hours_blocks", "json"],
    ["locations", "hours_note", "varchar(300)"],
    ["locations", "wifi_ssid", "varchar(100)"],
    ["locations", "wifi_password", "varchar(100)"],
    ["locations", "wifi_note", "varchar(160)"],
    ["scans", "locale", "varchar(5)"],
  ];

  for (const [tabla, columna, definicion] of nuevas) {
    if (await ctx.tipoColumna(tabla, columna)) {
      ctx.anotar(`${tabla}.${columna}`, "ya-estaba");
    } else {
      await ctx.correr(
        `${tabla}.${columna}`,
        `ALTER TABLE \`${tabla}\` ADD \`${columna}\` ${definicion}`
      );
    }
  }
}

/* ── 2a. Qué hace el cliente después de abrir la página ───────────────────── */

/**
 * `scan_events`: un renglón por cada cosa que el cliente toca en la página
 * (carta, Wi-Fi, horarios, cambio de idioma…). Va después de las columnas
 * porque cuelga de `scans` con una foreign key en cascada.
 */
async function crearTablaDeEventos(ctx: Contexto) {
  ctx.grupo = "Eventos de las interacciones";

  if (await ctx.existeTabla("scan_events")) {
    ctx.anotar("tabla scan_events", "ya-estaba");
  } else {
    await ctx.correr(
      "tabla scan_events",
      `CREATE TABLE \`scan_events\` (
        \`id\` bigint AUTO_INCREMENT NOT NULL,
        \`scan_id\` bigint NOT NULL,
        \`kind\` varchar(16) NOT NULL,
        \`detail\` varchar(16),
        \`created_at\` datetime NOT NULL,
        CONSTRAINT \`scan_events_id\` PRIMARY KEY(\`id\`),
        CONSTRAINT \`scan_events_scan_id_scans_id_fk\` FOREIGN KEY (\`scan_id\`)
          REFERENCES \`scans\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      )`
    );
  }

  if (await ctx.existeIndice("scan_events", "scan_events_scan_kind_idx")) {
    ctx.anotar("índice scan_events_scan_kind_idx", "ya-estaba");
  } else {
    await ctx.correr(
      "índice scan_events_scan_kind_idx",
      "CREATE INDEX `scan_events_scan_kind_idx` ON `scan_events` (`scan_id`, `kind`)"
    );
  }
}

/* ── 2b. Qué carta muestra cada local ─────────────────────────────────────── */

/* ── Club de recompensas ──────────────────────────────────────────────────── */

const TABLAS_DEL_CLUB: Array<[string, string]> = [
  [
    "club_programs",
    `CREATE TABLE \`club_programs\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`location_id\` int NOT NULL,
      \`enabled\` boolean NOT NULL DEFAULT false,
      \`stamps_required\` smallint NOT NULL DEFAULT 10,
      \`min_purchase_cents\` int,
      \`reward_type\` enum('percent','amount','item','experience') NOT NULL DEFAULT 'percent',
      \`reward_value\` decimal(10,2),
      \`reward_label\` varchar(160),
      \`stamp_icon\` varchar(40),
      \`reward_expiry_days\` smallint,
      \`min_redeem_cents\` int,
      \`max_discount_cents\` int,
      \`terms\` varchar(300),
      \`cooldown_minutes\` smallint NOT NULL DEFAULT 10,
      \`daily_limit\` smallint,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_programs_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_programs_location_uq\` UNIQUE(\`location_id\`),
      CONSTRAINT \`club_programs_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_members",
    `CREATE TABLE \`club_members\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`email\` varchar(255) NOT NULL,
      \`first_name\` varchar(60),
      \`locale\` varchar(8),
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`last_seen_at\` datetime,
      CONSTRAINT \`club_members_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_members_email_uq\` UNIQUE(\`email\`)
    )`,
  ],
  [
    "club_sessions",
    `CREATE TABLE \`club_sessions\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`member_id\` int NOT NULL,
      \`token_hash\` varchar(64) NOT NULL,
      \`expires_at\` datetime NOT NULL,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_sessions_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_sessions_token_uq\` UNIQUE(\`token_hash\`),
      INDEX \`club_sessions_member_idx\` (\`member_id\`),
      CONSTRAINT \`club_sessions_member_id_club_members_id_fk\`
        FOREIGN KEY (\`member_id\`) REFERENCES \`club_members\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_email_codes",
    `CREATE TABLE \`club_email_codes\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`email\` varchar(255) NOT NULL,
      \`purpose\` varchar(16) NOT NULL DEFAULT 'acceso',
      \`member_id\` int,
      \`code_hash\` varchar(64) NOT NULL,
      \`attempts\` smallint NOT NULL DEFAULT 0,
      \`expires_at\` datetime NOT NULL,
      \`consumed_at\` datetime,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_email_codes_id\` PRIMARY KEY(\`id\`),
      INDEX \`club_email_codes_email_idx\` (\`email\`, \`created_at\`)
    )`,
  ],
  [
    "club_cards",
    `CREATE TABLE \`club_cards\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`member_id\` int NOT NULL,
      \`location_id\` int NOT NULL,
      \`alias\` varchar(8) NOT NULL,
      \`stamps\` smallint NOT NULL DEFAULT 0,
      \`last_stamp_at\` datetime,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_cards_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_cards_member_location_uq\` UNIQUE(\`member_id\`, \`location_id\`),
      INDEX \`club_cards_location_idx\` (\`location_id\`),
      CONSTRAINT \`club_cards_member_id_club_members_id_fk\`
        FOREIGN KEY (\`member_id\`) REFERENCES \`club_members\`(\`id\`) ON DELETE cascade,
      CONSTRAINT \`club_cards_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_rewards",
    `CREATE TABLE \`club_rewards\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`card_id\` int NOT NULL,
      \`location_id\` int NOT NULL,
      \`snapshot\` json NOT NULL,
      \`unlocked_at\` datetime NOT NULL,
      \`expires_at\` datetime,
      \`redeemed_at\` datetime,
      \`redeemed_by_waiter_id\` int,
      \`voided_at\` datetime,
      CONSTRAINT \`club_rewards_id\` PRIMARY KEY(\`id\`),
      INDEX \`club_rewards_card_idx\` (\`card_id\`),
      INDEX \`club_rewards_location_idx\` (\`location_id\`, \`unlocked_at\`),
      CONSTRAINT \`club_rewards_card_id_club_cards_id_fk\`
        FOREIGN KEY (\`card_id\`) REFERENCES \`club_cards\`(\`id\`) ON DELETE cascade,
      CONSTRAINT \`club_rewards_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_devices",
    `CREATE TABLE \`club_devices\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`location_id\` int NOT NULL,
      \`name\` varchar(80) NOT NULL,
      \`token_hash\` varchar(64) NOT NULL,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`last_used_at\` datetime,
      \`revoked_at\` datetime,
      CONSTRAINT \`club_devices_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_devices_token_uq\` UNIQUE(\`token_hash\`),
      INDEX \`club_devices_location_idx\` (\`location_id\`),
      CONSTRAINT \`club_devices_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_device_pairings",
    `CREATE TABLE \`club_device_pairings\` (
      \`id\` int AUTO_INCREMENT NOT NULL,
      \`location_id\` int NOT NULL,
      \`name\` varchar(80) NOT NULL,
      \`code_hash\` varchar(64) NOT NULL,
      \`expires_at\` datetime NOT NULL,
      \`used_at\` datetime,
      \`device_id\` int,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_device_pairings_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_device_pairings_code_uq\` UNIQUE(\`code_hash\`),
      INDEX \`club_device_pairings_location_idx\` (\`location_id\`),
      CONSTRAINT \`club_device_pairings_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade
    )`,
  ],
  [
    "club_events",
    `CREATE TABLE \`club_events\` (
      \`id\` bigint AUTO_INCREMENT NOT NULL,
      \`location_id\` int NOT NULL,
      \`card_id\` int NOT NULL,
      \`kind\` enum('stamp','redeem') NOT NULL,
      \`reward_id\` int,
      \`waiter_id\` int,
      \`device_id\` int,
      \`request_key\` varchar(64) NOT NULL,
      \`created_at\` datetime NOT NULL,
      \`voided_at\` datetime,
      \`voided_by\` varchar(160),
      \`void_reason\` varchar(200),
      CONSTRAINT \`club_events_id\` PRIMARY KEY(\`id\`),
      CONSTRAINT \`club_events_request_uq\` UNIQUE(\`request_key\`),
      INDEX \`club_events_location_idx\` (\`location_id\`, \`created_at\`),
      INDEX \`club_events_card_idx\` (\`card_id\`, \`created_at\`),
      CONSTRAINT \`club_events_location_id_locations_id_fk\`
        FOREIGN KEY (\`location_id\`) REFERENCES \`locations\`(\`id\`) ON DELETE cascade,
      CONSTRAINT \`club_events_card_id_club_cards_id_fk\`
        FOREIGN KEY (\`card_id\`) REFERENCES \`club_cards\`(\`id\`) ON DELETE cascade,
      CONSTRAINT \`club_events_waiter_id_waiters_id_fk\`
        FOREIGN KEY (\`waiter_id\`) REFERENCES \`waiters\`(\`id\`) ON DELETE set null
    )`,
  ],
  [
    "club_admin_access",
    `CREATE TABLE \`club_admin_access\` (
      \`id\` bigint AUTO_INCREMENT NOT NULL,
      \`admin_user_id\` varchar(36) NOT NULL,
      \`admin_email\` varchar(255) NOT NULL,
      \`member_id\` int,
      \`action\` varchar(40) NOT NULL,
      \`reason\` varchar(300) NOT NULL,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT \`club_admin_access_id\` PRIMARY KEY(\`id\`),
      INDEX \`club_admin_access_created_idx\` (\`created_at\`)
    )`,
  ],
];

/**
 * Las tablas del Club, en el orden que piden sus claves foráneas, y el PIN de
 * los empleados para el modo validación.
 */
async function crearTablasDelClub(ctx: Contexto) {
  ctx.grupo = "Club de recompensas";

  for (const [tabla, sql] of TABLAS_DEL_CLUB) {
    if (await ctx.existeTabla(tabla)) {
      ctx.anotar(`tabla ${tabla}`, "ya-estaba");
    } else {
      await ctx.correr(`tabla ${tabla}`, sql);
    }
  }

  if ((await ctx.tipoColumna("waiters", "pin_hash")) !== null) {
    ctx.anotar("waiters.pin_hash", "ya-estaba");
  } else {
    await ctx.correr(
      "waiters.pin_hash",
      "ALTER TABLE `waiters` ADD `pin_hash` varchar(64)"
    );
  }

  await agregarRegalosDelClub(ctx);
}

/**
 * Regalos de bienvenida y de cumpleaños. Van después de crear las tablas del
 * Club (y no en `agregarColumnas`) porque en una base nueva esas tablas
 * todavía no existen cuando corre ese paso.
 */
async function agregarRegalosDelClub(ctx: Contexto) {
  ctx.grupo = "Club: regalos de bienvenida y cumpleaños";

  const nuevas: Array<[string, string, string]> = [
    ["club_programs", "welcome_enabled", "boolean NOT NULL DEFAULT false"],
    ["club_programs", "welcome_on_join", "boolean NOT NULL DEFAULT false"],
    ["club_programs", "welcome_reward_type", "varchar(16)"],
    ["club_programs", "welcome_reward_value", "decimal(10,2)"],
    ["club_programs", "welcome_reward_label", "varchar(160)"],
    ["club_programs", "welcome_expiry_days", "smallint"],
    ["club_programs", "birthday_enabled", "boolean NOT NULL DEFAULT false"],
    ["club_programs", "birthday_reward_type", "varchar(16)"],
    ["club_programs", "birthday_reward_value", "decimal(10,2)"],
    ["club_programs", "birthday_reward_label", "varchar(160)"],
    ["club_programs", "birthday_days_before", "smallint"],
    ["club_programs", "birthday_days_after", "smallint"],
    ["club_members", "birth_day", "tinyint"],
    ["club_members", "birth_month", "tinyint"],
    ["club_members", "birthday_set_at", "datetime"],
    ["club_rewards", "kind", "varchar(16) NOT NULL DEFAULT 'stamps'"],
    ["club_rewards", "occasion", "varchar(24)"],
  ];

  for (const [tabla, columna, definicion] of nuevas) {
    if (await ctx.tipoColumna(tabla, columna)) {
      ctx.anotar(`${tabla}.${columna}`, "ya-estaba");
    } else {
      await ctx.correr(`${tabla}.${columna}`, `ALTER TABLE \`${tabla}\` ADD \`${columna}\` ${definicion}`);
    }
  }

  if (await ctx.existeIndice("club_rewards", "club_rewards_card_occasion_uq")) {
    ctx.anotar("índice club_rewards_card_occasion_uq", "ya-estaba");
  } else {
    await ctx.correr(
      "índice club_rewards_card_occasion_uq",
      "CREATE UNIQUE INDEX `club_rewards_card_occasion_uq` ON `club_rewards` (`card_id`, `occasion`)"
    );
  }
}

async function configurarModoDeCarta(ctx: Contexto) {
  ctx.grupo = "Modo de carta";

  if (await ctx.tipoColumna("locations", "menu_mode")) {
    ctx.anotar("locations.menu_mode", "ya-estaba");
    return;
  }

  await ctx.correr(
    "locations.menu_mode",
    "ALTER TABLE `locations` ADD `menu_mode` enum('toqia','pdf') NOT NULL DEFAULT 'toqia'"
  );

  // Antes de esta columna la regla era implícita: si el local tenía platos
  // cargados ganaba la carta de Toqia, y si no, el PDF externo. Acá se congela
  // esa decisión para cada local, así ninguno se queda sin el botón "Ver menú"
  // el día que se sube este cambio.
  const backfill = `UPDATE locations l
        SET l.menu_mode = 'pdf'
      WHERE l.menu_url IS NOT NULL
        AND TRIM(l.menu_url) <> ''
        AND NOT EXISTS (
          SELECT 1 FROM menu_items mi
            JOIN menu_categories mc ON mc.id = mi.category_id
           WHERE mi.location_id = l.id AND mi.active = 1 AND mc.active = 1
        )`;

  if (ctx.soloDiagnostico) {
    ctx.anotar("marcar qué locales siguen con su carta en PDF", "pendiente");
    return;
  }

  const resultado = await ctx.consulta<mysql.ResultSetHeader>(backfill);
  ctx.anotar(
    `${resultado.affectedRows} local(es) quedaron con su carta en PDF`,
    "aplicado"
  );
}

/* ── 2c. Stock de pulseras ────────────────────────────────────────────────── */

/**
 * Una pulsera puede existir sin local: en el stock de Toqia o en el de un
 * distribuidor. Para eso `location_id` deja de ser obligatoria y aparece
 * `distributor_id`.
 *
 * Nada de esto toca las pulseras que ya están puestas en un local: siguen con
 * su `location_id` y con `distributor_id` en NULL hasta que alguien diga quién
 * las colocó.
 */
async function habilitarStockDePulseras(ctx: Contexto) {
  ctx.grupo = "Stock de pulseras";

  if (await ctx.tipoColumna("bracelets", "distributor_id")) {
    ctx.anotar("bracelets.distributor_id", "ya-estaba");
  } else {
    await ctx.correr(
      "bracelets.distributor_id",
      "ALTER TABLE `bracelets` ADD `distributor_id` varchar(36)"
    );
  }

  if (await ctx.existeIndice("bracelets", "bracelets_distributor_idx")) {
    ctx.anotar("índice bracelets_distributor_idx", "ya-estaba");
  } else {
    await ctx.correr(
      "índice bracelets_distributor_idx",
      "CREATE INDEX `bracelets_distributor_idx` ON `bracelets` (`distributor_id`)"
    );
  }

  // `IS_NULLABLE` es lo único que dice si la columna ya admite NULL;
  // COLUMN_TYPE devuelve "int(11)" en los dos casos.
  const filas = await ctx.consulta<mysql.RowDataPacket[]>(
    `SELECT IS_NULLABLE FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'bracelets'
        AND COLUMN_NAME = 'location_id' LIMIT 1`,
    [ctx.base]
  );

  if (filas.length === 0) {
    ctx.anotar("bracelets.location_id (no existe)", "no-aplica");
  } else if (filas[0].IS_NULLABLE === "YES") {
    ctx.anotar("bracelets.location_id acepta NULL", "ya-estaba");
  } else {
    // La foreign key sobrevive al MODIFY: sigue siendo la misma columna, solo
    // cambia si admite NULL.
    await ctx.correr(
      "bracelets.location_id pasa a aceptar NULL",
      "ALTER TABLE `bracelets` MODIFY COLUMN `location_id` int NULL"
    );
  }
}

/* ── 2d. Valores nuevos en los enums ──────────────────────────────────────── */

/**
 * Los `enum` que crecieron con el tiempo.
 *
 * Este paso existe por un agujero real: las tablas se crean una sola vez, y
 * los pasos de arriba las saltean cuando ya existen. Si una tabla se creó con
 * una versión vieja del esquema, su enum se queda con los valores de entonces
 * para siempre. MySQL no avisa: acepta el INSERT y falla recién al escribir,
 * con un "Data truncated for column …" que no dice nada.
 *
 * Es lo que pasaba al subir la foto de un plato: `media_files.kind` no conocía
 * el valor "dish" y el guardado fallaba con un error genérico.
 */
const ENUMS: Array<{
  tabla: string;
  columna: string;
  valores: string[];
  definicion: string;
}> = [
  {
    tabla: "media_files",
    columna: "kind",
    valores: ["logo", "cover", "closing", "menu_pdf", "menu_header", "dish"],
    definicion:
      "enum('logo','cover','closing','menu_pdf','menu_header','dish') NOT NULL",
  },
  {
    tabla: "bracelets",
    columna: "device_type",
    valores: ["pulsera", "placa"],
    definicion: "enum('pulsera','placa') NOT NULL DEFAULT 'pulsera'",
  },
  {
    tabla: "locations",
    columna: "menu_mode",
    valores: ["toqia", "pdf"],
    definicion: "enum('toqia','pdf') NOT NULL DEFAULT 'toqia'",
  },
  {
    tabla: "accounts",
    columna: "subscription_status",
    valores: ["trial", "active", "past_due", "cancelled"],
    definicion:
      "enum('trial','active','past_due','cancelled') NOT NULL DEFAULT 'trial'",
  },
  {
    tabla: "user",
    columna: "role",
    valores: ["admin", "distributor", "restaurant"],
    definicion:
      "enum('admin','distributor','restaurant') NOT NULL DEFAULT 'restaurant'",
  },
];

async function ensancharEnums(ctx: Contexto) {
  ctx.grupo = "Valores de los enums";

  for (const { tabla, columna, valores, definicion } of ENUMS) {
    const tipo = await ctx.tipoColumna(tabla, columna);

    if (!tipo) {
      ctx.anotar(`${tabla}.${columna} (no existe)`, "no-aplica");
      continue;
    }

    const actuales = valoresDeEnum(tipo);
    const faltan = valores.filter((valor) => !actuales.includes(valor));

    if (faltan.length === 0) {
      ctx.anotar(`${tabla}.${columna}`, "ya-estaba");
      continue;
    }

    // Si la base tiene un valor que el código no conoce, aplicar la definición
    // nueva lo borraría de las filas que lo usan. Eso no lo arregla una
    // migración automática: se avisa y se sigue.
    const sobran = actuales.filter((valor) => !valores.includes(valor));
    if (sobran.length > 0) {
      ctx.anotar(
        `${tabla}.${columna}: la base tiene valores que el código no conoce (${sobran.join(", ")}); no se toca`,
        "no-aplica"
      );
      continue;
    }

    await ctx.correr(
      `${tabla}.${columna}: faltaba ${faltan.join(", ")}`,
      `ALTER TABLE \`${tabla}\` MODIFY COLUMN \`${columna}\` ${definicion}`
    );
  }
}

/** `enum('a','b')` → `["a", "b"]`. */
function valoresDeEnum(tipo: string): string[] {
  const contenido = tipo.match(/^enum\((.*)\)$/i);
  if (!contenido) return [];

  return contenido[1]
    .split(",")
    .map((parte) => parte.trim().replace(/^'|'$/g, "").replace(/''/g, "'"));
}

/* ── 3. varchar(2048) → TEXT en las URLs de locations ─────────────────────── */

async function convertirUrlsATexto(ctx: Contexto) {
  ctx.grupo = "URLs de locations a TEXT";

  // Nueve columnas de URL a varchar(2048) con utf8mb4 reservan más de 65535
  // bytes por fila y MySQL rechaza el INSERT con "Row size too large".
  const columnas = [
    "logo_url",
    "google_review_url",
    "instagram_url",
    "website_url",
    "menu_url",
    "maps_url",
  ];

  for (const columna of columnas) {
    const tipo = await ctx.tipoColumna("locations", columna);
    if (!tipo) {
      ctx.anotar(`locations.${columna} (no existe)`, "no-aplica");
    } else if (tipo.toLowerCase().startsWith("text")) {
      ctx.anotar(`locations.${columna}`, "ya-estaba");
    } else {
      // MySQL conserva el contenido al pasar de varchar a text.
      await ctx.correr(
        `locations.${columna}: ${tipo} → text`,
        `ALTER TABLE \`locations\` MODIFY COLUMN \`${columna}\` text`
      );
    }
  }
}

/* ── 4. Defaults de las columnas de fecha ─────────────────────────────────── */

async function normalizarFechas(ctx: Contexto) {
  ctx.grupo = "Defaults de created_at / updated_at";

  const columnas: Array<[string, string]> = [
    ["accounts", "created_at"],
    ["accounts", "updated_at"],
    ["bracelets", "created_at"],
    ["bracelets", "updated_at"],
    ["locations", "created_at"],
    ["locations", "updated_at"],
    ["waiters", "created_at"],
  ];

  for (const [tabla, columna] of columnas) {
    const filas = await ctx.consulta<mysql.RowDataPacket[]>(
      `SELECT COLUMN_DEFAULT, IS_NULLABLE FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
      [ctx.base, tabla, columna]
    );

    if (filas.length === 0) {
      ctx.anotar(`${tabla}.${columna} (no existe)`, "no-aplica");
      continue;
    }

    const porDefecto = filas[0].COLUMN_DEFAULT;
    const yaEsta =
      typeof porDefecto === "string" &&
      porDefecto.toLowerCase().includes("current_timestamp") &&
      filas[0].IS_NULLABLE === "NO";

    if (yaEsta) {
      ctx.anotar(`${tabla}.${columna}`, "ya-estaba");
    } else {
      await ctx.correr(
        `${tabla}.${columna}`,
        `ALTER TABLE \`${tabla}\` MODIFY COLUMN \`${columna}\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP`
      );
    }
  }
}

/* ── 5. Red de seguridad: la base contra lo que el código espera ──────────── */

/**
 * Compara cada columna declarada en `src/db/schema.ts` con lo que hay en la
 * base, y agrega las que falten.
 *
 * Los pasos de arriba son una lista escrita a mano, y una lista se olvida: si
 * alguien agrega una columna al esquema y no la anota ahí, la migración dice
 * "al día" mientras producción se cae con `Unknown column`. Eso ya pasó más de
 * una vez, y el síntoma —`Application error` sin explicación— cuesta horas.
 *
 * Este paso no depende de que nadie se acuerde de nada: la fuente de verdad es
 * el propio esquema de Drizzle. Solo mira columnas, que es de lejos lo que más
 * cambia; índices y foreign keys siguen a cargo de los pasos de arriba.
 *
 * Agrega sola las columnas que puede agregar sin riesgo —las que aceptan NULL
 * o traen valor por defecto—. Una columna obligatoria y sin default no se
 * puede agregar a una tabla con filas sin inventar un valor, así que esas se
 * reportan y se dejan para una migración escrita a mano.
 */
async function verificarContraElEsquema(ctx: Contexto) {
  ctx.grupo = "Columnas que el código espera";

  for (const valor of Object.values(esquema)) {
    if (!is(valor, MySqlTable)) continue;

    const tabla = getTableName(valor);
    if (!(await ctx.existeTabla(tabla))) {
      ctx.anotar(`tabla ${tabla} (no existe)`, "no-aplica");
      continue;
    }

    const existentes = await columnasDe(ctx, tabla);

    for (const columna of Object.values(getTableColumns(valor))) {
      const nombre = columna.name;
      if (existentes.has(nombre)) continue;

      // En modo diagnóstico los pasos de arriba no llegaron a aplicarse, así
      // que una columna que ya está en la lista escrita a mano aparecería dos
      // veces y el contador de pendientes diría de más.
      if (yaReportada(ctx, tabla, nombre)) continue;

      const tipo = columna.getSQLType();
      const obligatoriaSinDefault = columna.notNull && !columna.hasDefault;

      if (obligatoriaSinDefault) {
        ctx.anotar(
          `${tabla}.${nombre} falta y es obligatoria sin valor por defecto: hay que agregarla a mano (${tipo})`,
          "no-aplica"
        );
        continue;
      }

      // Se agrega siempre como nullable aunque el esquema la declare NOT NULL
      // con default: MySQL rellena las filas existentes con el default, pero
      // el orden de los pasos anteriores ya puede haberla creado de otra forma
      // y no queremos pelearnos con eso. Lo que importa es que la columna
      // exista y las consultas dejen de romperse.
      await ctx.correr(
        `${tabla}.${nombre} (faltaba en la base)`,
        `ALTER TABLE \`${tabla}\` ADD \`${nombre}\` ${tipo}`
      );
    }
  }
}

/** ¿Algún paso anterior ya se hizo cargo de esta columna? */
function yaReportada(ctx: Contexto, tabla: string, columna: string): boolean {
  const prefijo = `${tabla}.${columna}`;
  return ctx.pasos.some((paso) => paso.descripcion.startsWith(prefijo));
}

/** Nombres de las columnas que hoy tiene una tabla. */
async function columnasDe(ctx: Contexto, tabla: string): Promise<Set<string>> {
  const filas = await ctx.consulta<mysql.RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [ctx.base, tabla]
  );
  return new Set(filas.map((fila) => String(fila.COLUMN_NAME)));
}
