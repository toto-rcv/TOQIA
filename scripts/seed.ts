/**
 * Semilla de la base.
 *
 *   npm run db:seed
 *
 * Dos modos, según SEED_DEMO:
 *
 *  - Sin SEED_DEMO (producción, o cualquier base real): crea SOLO el usuario
 *    admin. Exige SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD (12+ caracteres, sin
 *    valores por defecto). No depende de NODE_ENV: así no importa si el
 *    `.env` con el que se corre lo trae o no.
 *
 *  - SEED_DEMO="1" (solo desarrollo local): además crea un sistema completo
 *    para probar los tres roles:
 *      - un distribuidor
 *      - dos cuentas de cliente (una con dos locales, otra con uno)
 *      - un usuario de restaurante por cuenta
 *      - camareros, pulseras y cartas por local
 *      - ~400 escaneos de los últimos 45 días, con clics a reseña
 *    Estos usuarios tienen contraseñas fijas conocidas: NUNCA contra una base
 *    real. Si NODE_ENV=production, el modo demo se rechaza.
 *
 * Es idempotente: se puede correr varias veces sin duplicar nada, y solo
 * genera escaneos si la tabla está vacía.
 *
 * Nunca imprime contraseñas.
 */
import "dotenv/config";

import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";

import {
  account as authAccount,
  accounts,
  bracelets,
  locations,
  menuCategories,
  menuItems,
  scans,
  user,
  waiters,
} from "../src/db/schema";
import { hashIp } from "../src/lib/hash";

// `../src/db` y `../src/lib/auth` se importan DENTRO de main(), después de
// validar la configuración: si falta algo, el proceso termina sin haber
// cargado siquiera el módulo de la base.
type Db = (typeof import("../src/db"))["db"];

/** Contraseña mínima del admin cuando no es una semilla de demo. */
export const MIN_PASSWORD_ADMIN = 12;

/** Contraseñas que nunca se aceptan para el admin fuera del modo demo. */
const PASSWORDS_PROHIBIDAS = ["admin1234"];

export type ConfigSeed = {
  demo: boolean;
  admin: { email: string; password: string; name: string };
};

/**
 * Lee y valida la configuración de la semilla. Es pura (no toca la base ni
 * process.env directamente) para poder probarla aparte.
 */
export function leerConfigSeed(
  entorno: Record<string, string | undefined>
): { ok: true; config: ConfigSeed } | { ok: false; errores: string[] } {
  const errores: string[] = [];

  const valorDemo = entorno.SEED_DEMO?.trim() ?? "";
  if (valorDemo !== "" && valorDemo !== "0" && valorDemo !== "1") {
    errores.push(`SEED_DEMO solo acepta "1" (demo), "0" o vacío; vino "${valorDemo}".`);
  }
  const demo = valorDemo === "1";

  if (demo && entorno.NODE_ENV === "production") {
    errores.push(
      "SEED_DEMO=1 con NODE_ENV=production: los datos demo tienen contraseñas fijas y no se cargan en producción."
    );
  }

  let email = entorno.SEED_ADMIN_EMAIL?.trim() ?? "";
  let password = entorno.SEED_ADMIN_PASSWORD ?? "";
  const name = entorno.SEED_ADMIN_NAME?.trim() || "Administrador";

  if (demo) {
    // Solo en desarrollo local se mantienen los valores de siempre.
    email ||= "admin@toqia.local";
    password ||= "admin1234";
  } else {
    if (!email) {
      errores.push("Falta SEED_ADMIN_EMAIL.");
    } else if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
      errores.push("SEED_ADMIN_EMAIL no parece un email válido.");
    }

    if (!password.trim()) {
      errores.push("Falta SEED_ADMIN_PASSWORD.");
    } else if (PASSWORDS_PROHIBIDAS.includes(password.trim().toLowerCase())) {
      errores.push("SEED_ADMIN_PASSWORD es una contraseña por defecto conocida: elegí otra.");
    } else if (password.length < MIN_PASSWORD_ADMIN) {
      errores.push(`SEED_ADMIN_PASSWORD tiene que tener al menos ${MIN_PASSWORD_ADMIN} caracteres.`);
    }
  }

  if (errores.length > 0) return { ok: false, errores };
  return { ok: true, config: { demo, admin: { email, password, name } } };
}

const TOTAL_ESCANEOS = 400;
const DIAS = 45;
/** Proporción de escaneos que terminan en la reseña de Google. */
const TASA_CONVERSION = 0.38;

/**
 * Los place IDs son de ejemplo. Reemplazalos por los reales de cada local
 * antes de grabar pulseras de producción.
 */
const REVIEW_URL_1 =
  "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4";
const REVIEW_URL_2 =
  "https://search.google.com/local/writereview?placeid=ChIJrTLr-GyuEmsRBfy61i59si0";

const CUENTAS = [
  {
    name: "Grupo Gastronómico Norte",
    slug: "grupo-gastronomico-norte",
    usuario: { email: "norte@toqia.local", password: "norte1234", name: "Marina Ruiz" },
    locales: [
      {
        name: "La Parrilla del Centro",
        slug: "la-parrilla-del-centro",
        displayName: "La Parrilla del Centro",
        tagline: "Asado a la parrilla desde 1998",
        googleReviewUrl: REVIEW_URL_1,
        instagramUrl: "https://instagram.com/laparrilladelcentro",
        whatsappPhone: "5491133334444",
        menuUrl: "https://laparrilladelcentro.com.ar/menu",
        menuMode: "toqia" as const,
        websiteUrl: "https://laparrilladelcentro.com.ar",
        address: "Av. Corrientes 1234, CABA",
        phone: "+541133334444",
        reservationUrl: "https://laparrilladelcentro.com.ar/reservas",
        welcomeKicker: "Gracias por visitarnos",
        welcomeTitle: "Tu opinión nos ayuda a seguir mejorando",
        closingMessage: "Gracias por ser parte de nuestra experiencia",
        currency: "$",
        prefijo: "B",
        camareros: ["Diego Fernández", "Lucía Paz", "Martín Sosa"],
      },
      {
        name: "La Parrilla Vicente López",
        slug: "la-parrilla-vicente-lopez",
        displayName: "La Parrilla · Vicente López",
        tagline: "La misma parrilla, frente al río",
        googleReviewUrl: REVIEW_URL_1,
        instagramUrl: "https://instagram.com/laparrilladelcentro",
        whatsappPhone: "5491144445555",
        menuUrl: "https://laparrilladelcentro.com.ar/menu",
        menuMode: "pdf" as const,
        websiteUrl: "https://laparrilladelcentro.com.ar",
        address: "Paseo de la Costa 500, Vicente López",
        phone: "+541144445555",
        reservationUrl: "https://laparrilladelcentro.com.ar/reservas",
        welcomeKicker: "Gracias por visitarnos",
        welcomeTitle: "Tu opinión nos ayuda a seguir mejorando",
        closingMessage: "Gracias por ser parte de nuestra experiencia",
        currency: "$",
        prefijo: "V",
        camareros: ["Carla Méndez", "Nicolás Ferrari"],
      },
    ],
  },
  {
    name: "Nikkei Palermo",
    slug: "nikkei-palermo",
    usuario: { email: "nikkei@toqia.local", password: "nikkei1234", name: "Tomás Aoki" },
    locales: [
      {
        name: "Sushi Nikkei Palermo",
        slug: "sushi-nikkei-palermo",
        displayName: "Nikkei",
        tagline: "Cocina nikkei en Palermo Soho",
        googleReviewUrl: REVIEW_URL_2,
        instagramUrl: "https://instagram.com/nikkeipalermo",
        whatsappPhone: "5491155556666",
        menuUrl: "https://nikkeipalermo.com/carta",
        menuMode: "toqia" as const,
        websiteUrl: "https://nikkeipalermo.com",
        address: "Gorriti 4800, CABA",
        phone: "+541155556666",
        reservationUrl: "https://nikkeipalermo.com/reservas",
        welcomeKicker: "Gracias por elegirnos",
        welcomeTitle: "Contanos cómo la pasaste",
        closingMessage: "Nos vemos pronto",
        currency: "$",
        prefijo: "S",
        camareros: ["Ana Torres", "Julián Vera"],
      },
    ],
  },
];

/**
 * Cartas de ejemplo. Sirven para ver la página del cliente con contenido real
 * y para probar el editor sin tener que cargar todo a mano.
 */
const CARTAS: Record<string, { categoria: string; platos: [string, string, number][] }[]> = {
  "la-parrilla-del-centro": [
    {
      categoria: "Entradas",
      platos: [
        ["Provoleta a la parrilla", "Con orégano y aceite de oliva", 6500],
        ["Empanadas de carne", "Cortada a cuchillo, dos unidades", 4800],
        ["Mollejas al limón", "Doradas a las brasas", 9200],
      ],
    },
    {
      categoria: "Principales",
      platos: [
        ["Bife de chorizo", "400 g, con guarnición a elección", 18500],
        ["Entraña", "Con chimichurri de la casa", 17800],
        ["Ojo de bife", "350 g, cocción a punto", 19200],
        ["Pollo deshuesado", "Marinado en hierbas", 13500],
      ],
    },
    {
      categoria: "Postres",
      platos: [
        ["Flan casero", "Con dulce de leche y crema", 5200],
        ["Panqueque de dulce de leche", "Flambeado en la mesa", 5800],
      ],
    },
  ],
  "sushi-nikkei-palermo": [
    {
      categoria: "Entradas",
      platos: [
        ["Ceviche nikkei", "Corvina, leche de tigre y batata", 11800],
        ["Gyozas de cerdo", "Cinco unidades, salsa ponzu", 8900],
      ],
    },
    {
      categoria: "Rolls",
      platos: [
        ["Tiradito roll", "Salmón, palta y salsa acevichada", 12500],
        ["Nikkei crunch", "Langostino tempura y queso crema", 13200],
        ["Veggie roll", "Palta, mango y pepino", 9800],
      ],
    },
    {
      categoria: "Postres",
      platos: [["Mochi de matcha", "Tres unidades", 6400]],
    },
  ],
};

const DISTRIBUIDOR = {
  email: "distribuidor@toqia.local",
  password: "distri1234",
  name: "Pablo Giménez",
};

const USER_AGENTS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 12; motorola edge 30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
];

function elegir<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Crea un usuario con su credencial.
 *
 * Usa el hasher del propio Better Auth: si escribiéramos el hash a mano con
 * otro algoritmo, el login fallaría sin decir por qué.
 */
async function crearUsuario(db: Db, datos: {
  email: string;
  password: string;
  name: string;
  role: "admin" | "distributor" | "restaurant";
  accountId?: number;
}): Promise<string> {
  const existentes = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, datos.email))
    .limit(1);

  if (existentes[0]) {
    console.log(`· Usuario ya existe: ${datos.email}`);
    return existentes[0].id;
  }

  if (datos.password.length < 8) {
    throw new Error(
      `La contraseña de ${datos.email} tiene menos de 8 caracteres, que es el mínimo de Better Auth.`
    );
  }

  const { auth } = await import("../src/lib/auth");
  const ctx = await auth.$context;
  const passwordHash = await ctx.password.hash(datos.password);

  const userId = randomUUID();
  const ahora = new Date();

  await db.insert(user).values({
    id: userId,
    name: datos.name,
    email: datos.email,
    emailVerified: true,
    role: datos.role,
    accountId: datos.accountId ?? null,
    createdAt: ahora,
    updatedAt: ahora,
  });

  await db.insert(authAccount).values({
    id: randomUUID(),
    accountId: userId,
    providerId: "credential",
    userId,
    password: passwordHash,
    createdAt: ahora,
    updatedAt: ahora,
  });

  console.log(`· Usuario creado: ${datos.email} (${datos.role})`);
  return userId;
}

/**
 * Carga la carta de ejemplo de un local, si todavía no tiene ninguna.
 * No pisa lo que ya exista: si el local ya tiene categorías, no toca nada.
 */
async function cargarCarta(db: Db, locationId: number, slug: string): Promise<void> {
  const definicion = CARTAS[slug];
  if (!definicion) return;

  const yaTiene = await db
    .select({ id: menuCategories.id })
    .from(menuCategories)
    .where(eq(menuCategories.locationId, locationId))
    .limit(1);

  if (yaTiene[0]) return;

  for (const [indice, bloque] of definicion.entries()) {
    const [categoria] = await db.insert(menuCategories).values({
      locationId,
      name: bloque.categoria,
      position: indice,
      active: true,
    });

    await db.insert(menuItems).values(
      bloque.platos.map(([nombre, descripcion, precio], posicion) => ({
        categoryId: categoria.insertId,
        locationId,
        name: nombre,
        description: descripcion,
        price: precio.toFixed(2),
        position: posicion,
        available: true,
        active: true,
      }))
    );
  }
}

async function main(config: ConfigSeed) {
  // Recién acá se carga el módulo de la base: la configuración ya es válida.
  const { db, pool } = await import("../src/db");

  try {
    await sembrar(db, config);
  } finally {
    // Sin esto el proceso queda colgado con el pool abierto.
    await pool.end();
  }
}

async function sembrar(db: Db, config: ConfigSeed) {
  console.log(
    config.demo
      ? "Sembrando la base con datos de DEMO (SEED_DEMO=1)…\n"
      : "Sembrando la base: solo el usuario admin…\n"
  );

  await crearUsuario(db, { ...config.admin, role: "admin" });

  if (!config.demo) {
    console.log(`\nListo. Admin: ${config.admin.email}`);
    return;
  }

  const distribuidorId = await crearUsuario(db, {
    ...DISTRIBUIDOR,
    role: "distributor",
  });

  for (const definicion of CUENTAS) {
    // ── Cuenta ─────────────────────────────────────────────────────────────
    let accountId: number;
    const cuentaExistente = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(eq(accounts.slug, definicion.slug))
      .limit(1);

    if (cuentaExistente[0]) {
      accountId = cuentaExistente[0].id;
      console.log(`· Cuenta ya existe: ${definicion.name}`);
    } else {
      const vence = new Date();
      vence.setMonth(vence.getMonth() + 6);

      const [resultado] = await db.insert(accounts).values({
        name: definicion.name,
        slug: definicion.slug,
        distributorId: distribuidorId,
        subscriptionStatus: "active",
        subscriptionPrice: "35000.00",
        subscriptionExpiresAt: vence,
        active: true,
      });
      accountId = resultado.insertId;
      console.log(`· Cuenta creada: ${definicion.name}`);
    }

    await crearUsuario(db, {
      ...definicion.usuario,
      role: "restaurant",
      accountId,
    });

    // ── Locales ────────────────────────────────────────────────────────────
    for (const local of definicion.locales) {
      let locationId: number;
      const localExistente = await db
        .select({ id: locations.id })
        .from(locations)
        .where(eq(locations.slug, local.slug))
        .limit(1);

      if (localExistente[0]) {
        locationId = localExistente[0].id;
      } else {
        const [resultado] = await db.insert(locations).values({
          accountId,
          name: local.name,
          slug: local.slug,
          displayName: local.displayName,
          tagline: local.tagline,
          googleReviewUrl: local.googleReviewUrl,
          instagramUrl: local.instagramUrl,
          whatsappPhone: local.whatsappPhone,
          menuUrl: local.menuUrl,
          websiteUrl: local.websiteUrl,
          address: local.address,
          phone: local.phone,
          reservationUrl: local.reservationUrl,
          welcomeKicker: local.welcomeKicker,
          welcomeTitle: local.welcomeTitle,
          closingMessage: local.closingMessage,
          currency: local.currency,
          // Los que reciben carta en el seed la muestran desde Toqia; el que
          // no, cae en su PDF externo. Así el ejemplo cubre los dos modos.
          menuMode: local.menuMode,
          active: true,
        });
        locationId = resultado.insertId;
        console.log(`  Local creado: ${local.name}`);
      }

      // ── Camareros ────────────────────────────────────────────────────────
      const camarerosIds: number[] = [];
      for (const nombre of local.camareros) {
        const existente = await db
          .select({ id: waiters.id })
          .from(waiters)
          .where(eq(waiters.locationId, locationId))
          .limit(50);

        const yaEsta = existente.length >= local.camareros.length;
        if (yaEsta) {
          camarerosIds.push(...existente.map((fila) => fila.id));
          break;
        }

        const [resultado] = await db.insert(waiters).values({
          locationId,
          name: nombre,
          active: true,
        });
        camarerosIds.push(resultado.insertId);
      }

      // ── Pulseras ─────────────────────────────────────────────────────────
      // Cinco por local: las tres primeras a camareros, el resto de mesa.
      for (let i = 1; i <= 5; i++) {
        const code = `${local.prefijo}${String(i).padStart(3, "0")}`;

        const existente = await db
          .select({ id: bracelets.id })
          .from(bracelets)
          .where(eq(bracelets.code, code))
          .limit(1);
        if (existente[0]) continue;

        const camareroId = camarerosIds[i - 1] ?? null;

        await db.insert(bracelets).values({
          code,
          locationId,
          waiterId: camareroId,
          label: camareroId ? null : `Mesa ${i}`,
          active: true,
        });
      }

      await cargarCarta(db, locationId, local.slug);

      console.log(`  ${local.camareros.length} camareros y 5 pulseras verificados`);
    }
  }

  await crearEscaneos(db);

  // Solo emails: las contraseñas de demo están en este archivo (y la del
  // admin, en SEED_ADMIN_PASSWORD o el valor por defecto de demo).
  console.log("\nListo. Entrá a http://localhost:3000/login");
  console.log("\n  Admin         " + config.admin.email);
  console.log("  Distribuidor  " + DISTRIBUIDOR.email);
  for (const cuenta of CUENTAS) {
    console.log(`  Restaurante   ${cuenta.usuario.email}  (${cuenta.name})`);
  }
}

/**
 * Escaneos con una distribución parecida a la real: más los fines de semana y
 * concentrados en almuerzo y cena. Un dashboard con datos planos no sirve para
 * saber si los gráficos están bien.
 */
async function crearEscaneos(db: Db): Promise<void> {
  const [{ total }] = await db
    .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(scans);

  if (total > 0) {
    console.log(`\n· Ya hay ${total} escaneos cargados; no se generan más.`);
    return;
  }

  // Solo las que ya están puestas en un local: una pulsera en stock no puede
  // haber sido escaneada. El `locations.id` del join es lo que da el
  // `location_id` no nulo que necesita cada escaneo.
  const pulseras = (
    await db
      .select({
        id: bracelets.id,
        locationId: locations.id,
        waiterId: bracelets.waiterId,
        accountId: locations.accountId,
      })
      .from(bracelets)
      .innerJoin(locations, eq(bracelets.locationId, locations.id))
  ).filter((fila) => fila.locationId !== null);

  if (pulseras.length === 0) {
    console.log("\n· No hay pulseras: no se generan escaneos.");
    return;
  }

  const ahora = new Date();
  const filas: (typeof scans.$inferInsert)[] = [];

  for (let i = 0; i < TOTAL_ESCANEOS; i++) {
    const diasAtras = Math.floor(Math.random() * DIAS);

    const fecha = new Date(
      Date.UTC(
        ahora.getUTCFullYear(),
        ahora.getUTCMonth(),
        ahora.getUTCDate() - diasAtras
      )
    );

    const finDeSemana = fecha.getUTCDay() === 5 || fecha.getUTCDay() === 6;
    if (!finDeSemana && Math.random() < 0.3) {
      i--;
      continue;
    }

    const almuerzo = Math.random() < 0.35;
    const hora = almuerzo
      ? 15 + Math.floor(Math.random() * 3) // ~12-14 hora local
      : 23 + Math.floor(Math.random() * 1); // ~20-21 hora local

    fecha.setUTCHours(
      hora % 24,
      Math.floor(Math.random() * 60),
      Math.floor(Math.random() * 60),
      0
    );

    // El día de hoy todavía no terminó: si el sorteo cayó en una hora que no
    // llegó, volvemos a tirar en vez de crear escaneos con fecha futura.
    if (fecha.getTime() > ahora.getTime()) {
      i--;
      continue;
    }

    const pulsera = elegir(pulseras);

    // Una parte de los escaneos termina tocando el botón de reseña, entre 5 y
    // 90 segundos después de llegar a la página.
    const convirtio = Math.random() < TASA_CONVERSION;
    const reviewClickedAt = convirtio
      ? new Date(fecha.getTime() + (5 + Math.floor(Math.random() * 85)) * 1000)
      : null;

    filas.push({
      token: randomUUID(),
      braceletId: pulsera.id,
      locationId: pulsera.locationId,
      accountId: pulsera.accountId,
      waiterId: pulsera.waiterId,
      scannedAt: fecha,
      reviewClickedAt,
      userAgent: elegir(USER_AGENTS),
      // IPs de ejemplo dentro de un /24, guardadas hasheadas igual que en
      // producción.
      ipHash: hashIp(`190.51.24.${Math.floor(Math.random() * 254) + 1}`),
    });
  }

  // Insert por lotes: 400 filas en pocos INSERT en vez de 400 idas y vueltas.
  const TAMANIO_LOTE = 100;
  for (let i = 0; i < filas.length; i += TAMANIO_LOTE) {
    await db.insert(scans).values(filas.slice(i, i + TAMANIO_LOTE));
  }

  const conversiones = filas.filter((fila) => fila.reviewClickedAt).length;
  console.log(
    `\n· ${filas.length} escaneos generados en los últimos ${DIAS} días (${conversiones} con reseña).`
  );
}

// Solo se ejecuta al correr el script (`npm run db:seed`), no al importarlo
// para probar leerConfigSeed.
if (require.main === module) {
  const resultado = leerConfigSeed(process.env);

  if (!resultado.ok) {
    console.error(
      "\n  [seed] Configuración inválida; no se tocó la base:\n" +
        resultado.errores.map((error) => `   - ${error}`).join("\n") +
        "\n\n  Para producción: SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD (12+ caracteres).\n" +
        "  Para datos de demo en desarrollo local: SEED_DEMO=\"1\".\n"
    );
    process.exit(1);
  }

  main(resultado.config).catch((error) => {
    console.error("\nLa semilla falló:");
    console.error(error);
    process.exitCode = 1;
  });
}
