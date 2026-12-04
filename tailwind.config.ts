import type { Config } from "tailwindcss";
// Import ESM en vez de require(): según cómo Node cargue este archivo, el
// require no está definido y Tailwind revienta al leer la configuración.
import tailwindcssAnimate from "tailwindcss-animate";

/**
 * Tres sistemas de diseño conviven en esta app y no se mezclan:
 *
 *  - `ex-*`  → el panel interno (/admin, /panel, /distribuidor).
 *            SaaS claro: lienzo lavanda muy pálido, tarjetas blancas con
 *            esquinas redondeadas, violeta como único acento, tinta azul
 *            oscura para el texto. Los nombres de token son semánticos
 *            (surface, border, text…), así que el mismo `bg-ex-surface`
 *            siguió funcionando cuando el panel pasó de oscuro a claro.
 *
 *  - `tq-*`  → la landing del restaurante y la carta que ve su cliente.
 *            Dos ambientes: la portada negra con dorado, y la carta en tonos
 *            arena, cálida y liviana.
 *
 *  - `mn-*`  → las páginas de estado de /pulsera (no reconocida, inactiva).
 *
 *  - `mk-*`  → el sitio público de Toqia en `/`: la web comercial que ve el
 *            dueño de un restaurante antes de ser cliente. Oscuro y
 *            minimalista, con el degradado de marca solo en logo, botones y
 *            detalles destacados.
 *
 * El prefijo evita que un token del panel se cuele en la página pública.
 */
/**
 * Un color del panel leído de su variable CSS (canales RGB sueltos), para que
 * el modo oscuro cambie la paleta entera sin tocar las clases y las
 * opacidades como `border-ex-danger/40` sigan funcionando.
 */
const ex = (nombre: string) => `rgb(var(--ex-${nombre}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // ── Panel interno (SaaS claro, con modo oscuro) ──────────────────
        // Los valores viven como variables CSS en globals.css: `:root` tiene
        // los claros y `html.dark` los oscuros. Ver la función ex() arriba.
        ex: {
          // Paleta de Toqia: tinta azul noche y cian como acento. Los nombres
          // de token son semánticos (surface, border, text…) y `blue` sigue
          // llamándose así por compatibilidad: hoy es el cian oscuro de la
          // marca, con contraste AA sobre blanco.
          black: ex("black"), // lienzo de la aplicación
          navy: ex("navy"), // zonas hundidas (cabeceras de tabla, rieles)
          surface: ex("surface"), // tarjeta
          elevated: ex("elevated"), // hover / superficie sutil
          border: ex("border"),
          "border-subtle": ex("border-subtle"),

          text: ex("text"), // tinta principal
          "text-secondary": ex("text-secondary"),
          "text-muted": ex("text-muted"),
          "text-disabled": ex("text-disabled"),

          blue: ex("blue"), // acento: cian profundo
          "blue-bright": ex("blue-bright"), // barras y gráficos
          "blue-deep": ex("blue-deep"),
          "blue-wash": ex("blue-wash"), // fondo de estado activo

          // Azul noche: la tarjeta destacada del Resumen y el botón principal.
          ink: ex("ink"),
          "ink-soft": ex("ink-soft"),
          cyan: ex("cyan"), // acento sobre el azul noche

          // Botón principal y pestaña activa: azul noche en claro, cian en oscuro.
          action: ex("action"),
          "action-hover": ex("action-hover"),
          "on-action": ex("on-action"),

          success: ex("success"),
          warning: ex("warning"),
          danger: ex("danger"),
          neutral: ex("neutral"),
        },
        // ── landing pública del restaurante ──────────────────────────────
        // Negro de fondo, tarjeta color crema y dorado como acento. Es la
        // pantalla que ve el cliente del restaurante en el celular, y la única
        // que lleva la marca del local.
        tq: {
          black: "#0C0C0A", // velos sobre fotos
          surface: "#151512", // portada sin foto
          elevated: "#1E1E1A",
          border: "#2A2822",

          /* Fondo blanco roto y tarjetas blancas: el estilo por defecto de
             todas las páginas de cliente, pensado para encajar con cualquier
             negocio. Los nombres "cream" se conservan por compatibilidad. */
          cream: "#F7F5F1", // fondo de la página
          "cream-alt": "#FFFFFF", // tarjetas
          "cream-border": "#ECE7DF",

          gold: "#E3A82B", // solo las estrellas y el ornamento del cierre
          "gold-soft": "#F1D58F",
          "gold-dim": "#8A7328",

          // Botones e íconos. Blanco sobre este azul da 5,9:1.
          blue: "#0B5ED7",
          "blue-dark": "#0A4FB8",
          "blue-wash": "#EAF2FE",

          ink: "#15171C", // texto principal
          "ink-soft": "#3F4550", // texto secundario
          muted: "#5B616B", // los grises chicos, con contraste AA

          text: "#F5F1E6", // texto sobre negro
          "text-muted": "#9A937F",

          /* ── La carta ──────────────────────────────────────────────────
             Mismo estilo que la página: fondo blanco roto, tarjetas blancas,
             texto oscuro y el azul como acento. Los nombres "night" y
             "champagne" vienen de cuando la carta era oscura; se conservan
             para no tocar cada clase que los usa. */
          night: "#F7F5F1", // fondo de la carta (blanco roto)
          "night-raised": "#FFFFFF", // tarjetas de categoría
          "night-line": "#F0ECE5", // filete entre platos
          "night-ink": "#15171C", // nombres y textos
          "night-soft": "#5B616B", // descripciones
          "night-muted": "#5B616B", // firmas y avisos

          // El acento de la carta pasó del champagne al azul de la página.
          champagne: "#0B5ED7",
          "champagne-light": "#0A4FB8",
          "champagne-deep": "#0A4FB8",
        },
        // ── minimalist-ui ────────────────────────────────────────────────
        mn: {
          canvas: "#F7F6F3",
          "canvas-alt": "#FBFBFA",
          card: "#FFFFFF",
          "card-alt": "#F9F9F8",
          border: "#EAEAEA",
          ink: "#111111", // nunca negro absoluto
          "ink-soft": "#5C5C58",
          "ink-muted": "#8A8A85",
          red: "#FDEBEC",
          blue: "#E1F3FE",
          green: "#EDF3EC",
          yellow: "#FBF3DB",
        },
        // ── Sitio público de Toqia (la web comercial, "/") ───────────────
        // Oscuro, limpio y minimalista. El degradado azul → turquesa → verde
        // es la marca y se reserva para el logo, los botones y los detalles
        // destacados; el resto de la página es fondo oscuro y tipografía.
        mk: {
          bg: "#050B12",        // fondo principal
          surface: "#0B141D",   // tarjetas y bandas
          elevated: "#101B26",  // hover sobre una tarjeta
          border: "#1C2935",    // bordes y divisores

          text: "#F5F7FA",      // texto principal
          muted: "#A7B0BA",     // texto secundario

          blue: "#1677FF",
          turquoise: "#00B8C8",
          green: "#00D084",
        },
      },
      fontFamily: {
        // Geist se sirve local vía next/font (paquete `geist`), sin pedidos de red.
        sans: ["var(--font-geist-sans)", "SF Pro Display", "Helvetica Neue", "sans-serif"],
        mono: ["var(--font-geist-mono)", "JetBrains Mono", "monospace"],
        // Serif editorial solo para las páginas públicas.
        serif: ["Ivy Text", "Newsreader", "Playfair Display", "Georgia", "serif"],
      },
      backgroundImage: {
        // El degradado principal de Toqia. Vive acá y no repetido en cada
        // componente para que un cambio de marca sea una línea.
        "mk-brand":
          "linear-gradient(90deg, #1677FF 0%, #00B8C8 50%, #00D084 100%)",
        "mk-brand-diag":
          "linear-gradient(135deg, #1677FF 0%, #00B8C8 50%, #00D084 100%)",
      },
      borderRadius: {
        // Redondeo generoso: es lo que le da el aire de producto moderno.
        card: "16px",
        control: "10px",
        pill: "999px",
      },
      boxShadow: {
        // En un panel claro la sombra es lo que separa la tarjeta del lienzo:
        // muy difusa y de opacidad baja, nunca un borde gris duro.
        subtle: "0 1px 2px rgba(18,22,46,0.04)",
        card: "0 1px 2px rgba(18,22,46,0.04), 0 8px 24px -12px rgba(18,22,46,0.10)",
        pop: "0 12px 32px -12px rgba(18,22,46,0.22)",
        "ex-glow": "0 0 0 3px rgba(27,191,216,0.18)",
      },
      fontSize: {
        // Escala para métricas: el número pesa más que su etiqueta.
        metric: ["2.125rem", { lineHeight: "1.05", letterSpacing: "-0.03em" }],
        "metric-lg": ["2.75rem", { lineHeight: "1", letterSpacing: "-0.035em" }],
        label: ["0.75rem", { lineHeight: "1.3", letterSpacing: "0.01em" }],
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "bar-grow": {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
        "bar-grow-x": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 600ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "bar-grow": "bar-grow 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "bar-grow-x": "bar-grow-x 800ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
