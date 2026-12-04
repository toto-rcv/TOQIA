import type { Alergeno } from "@/lib/alergenos";

/**
 * Icono de cada alérgeno: un círculo con borde de color y un dibujo simple
 * dentro, del mismo color. Son dibujos propios (no copian ninguna lámina) y
 * van en SVG para que se vean nítidos a cualquier tamaño y no pesen nada.
 *
 * Es un componente sin estado, sirve igual en el servidor (carta pública) y en
 * el cliente (formulario del panel). Con `titulo` se anuncia como imagen; sin
 * él es decorativo (`aria-hidden`), para cuando el nombre ya está al lado.
 */

const COLOR: Record<Alergeno, string> = {
  gluten: "#E8B923",
  crustaceos: "#E8714F",
  huevo: "#EDA33B",
  pescado: "#4FB4E3",
  cacahuetes: "#B98F5E",
  soja: "#5FAE5B",
  lacteos: "#4DAEE3",
  frutos_secos: "#A9784A",
  apio: "#6FB53B",
  mostaza: "#D9A82A",
  sesamo: "#A98055",
  sulfitos: "#6F9BE6",
  altramuces: "#EE9A33",
  moluscos: "#2FB5BA",
};

function Dibujo({ codigo, c }: { codigo: Alergeno; c: string }) {
  switch (codigo) {
    case "gluten":
      return (
        <g fill={c} stroke={c}>
          <path d="M24 37V15" strokeWidth="2" fill="none" strokeLinecap="round" />
          <ellipse cx="24" cy="13" rx="2.6" ry="4.2" strokeWidth="0" />
          {[19, 25, 31].map((y) => (
            <g key={y} strokeWidth="0">
              <ellipse cx="20" cy={y - 1} rx="2.6" ry="4.4" transform={`rotate(-28 20 ${y - 1})`} />
              <ellipse cx="28" cy={y - 1} rx="2.6" ry="4.4" transform={`rotate(28 28 ${y - 1})`} />
            </g>
          ))}
        </g>
      );
    case "crustaceos":
      return (
        <g fill={c} stroke={c} strokeLinecap="round">
          <ellipse cx="24" cy="27" rx="9" ry="6.5" strokeWidth="0" />
          <circle cx="13" cy="18" r="3.6" strokeWidth="0" />
          <circle cx="35" cy="18" r="3.6" strokeWidth="0" />
          <path d="M15 22l4 3M33 22l-4 3" strokeWidth="2" fill="none" />
          <path d="M15 28l-5 2M16 32l-4 4M33 28l5 2M32 32l4 4" strokeWidth="2" fill="none" />
        </g>
      );
    case "huevo":
      return (
        <path
          d="M24 11c7 0 10.5 10 10.5 17a10.5 10.5 0 0 1-21 0C13.5 21 17 11 24 11z"
          fill={c}
        />
      );
    case "pescado":
      return (
        <g fill={c}>
          <ellipse cx="22" cy="24" rx="12" ry="6" />
          <path d="M32 24l8-6v12z" />
          <circle cx="15.5" cy="22.5" r="1.4" fill="#fff" />
        </g>
      );
    case "cacahuetes":
      return (
        <g fill={c}>
          <circle cx="24" cy="17" r="6.5" />
          <circle cx="24" cy="31" r="7.5" />
          <rect x="19.5" y="17" width="9" height="14" />
          <circle cx="22" cy="29" r="1" fill="#fff" />
          <circle cx="26.5" cy="33" r="1" fill="#fff" />
          <circle cx="23" cy="16" r="1" fill="#fff" />
        </g>
      );
    case "soja":
      return (
        <g fill={c}>
          <path
            d="M18 14c8-3 15 3 14 10s-8 14-14 12c-4-6-4-17 0-22z"
            fill="none"
            stroke={c}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="19" r="3.2" />
          <circle cx="25" cy="25" r="3.2" />
          <circle cx="22" cy="31" r="3.2" />
        </g>
      );
    case "lacteos":
      return (
        <g fill={c}>
          <rect x="20" y="10.5" width="8" height="3.5" rx="1.2" />
          <path d="M21.5 15h5v4.5l3.5 3V35a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 16.5 35V22.5l3-3z" fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="18.5" y="26" width="11" height="9" rx="1" />
        </g>
      );
    case "frutos_secos":
      return (
        <g>
          <circle cx="24" cy="24" r="11" fill={c} />
          <path d="M24 13.5c-3 4 3 7-1 11s2 7 1 10.5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M18 19c2 1 3 0 4-1.5M30 29c-2-1-3 0-4 1.5" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "apio":
      return (
        <g stroke={c} strokeLinecap="round" fill="none">
          <path d="M24 37V16M24 37L17 18M24 37l7-19" strokeWidth="3.6" />
          <g fill={c} strokeWidth="0">
            <circle cx="24" cy="13" r="3.4" />
            <circle cx="16.5" cy="15.5" r="3" />
            <circle cx="31.5" cy="15.5" r="3" />
          </g>
        </g>
      );
    case "mostaza":
      return (
        <g fill={c}>
          <rect x="23" y="9.5" width="2" height="4" rx="1" />
          <path d="M21 14h6l1 8H20z" />
          <rect x="18.5" y="22" width="11" height="15" rx="3" />
        </g>
      );
    case "sesamo":
      return (
        <g fill={c}>
          <ellipse cx="24" cy="17" rx="3.2" ry="5.2" />
          <ellipse cx="17.5" cy="28" rx="3.2" ry="5.2" transform="rotate(-25 17.5 28)" />
          <ellipse cx="30.5" cy="28" rx="3.2" ry="5.2" transform="rotate(25 30.5 28)" />
        </g>
      );
    case "sulfitos":
      return (
        <g>
          <path
            d="M20.5 11h7M22 11v9l-8 14.5a2 2 0 0 0 1.8 3h16.4a2 2 0 0 0 1.8-3L26 20v-9"
            fill="none"
            stroke={c}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="24" y="33.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={c} fontFamily="Arial, sans-serif">
            SO₂
          </text>
        </g>
      );
    case "altramuces":
      return (
        <g fill={c}>
          <circle cx="24" cy="17.5" r="6" />
          <circle cx="17.5" cy="29" r="6" />
          <circle cx="30.5" cy="29" r="6" />
        </g>
      );
    case "moluscos":
      return (
        <g>
          <path d="M24 37L11.5 25a13.5 12 0 0 1 25 0z" fill={c} />
          <path d="M24 36V17M24 36L16.5 20M24 36l7.5-16M24 36l-11-9M24 36l11-9" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <rect x="19.5" y="37" width="9" height="3" rx="1.2" fill={c} />
        </g>
      );
  }
}

export function AlergenoIcono({
  codigo,
  className,
  titulo,
}: {
  codigo: Alergeno;
  className?: string;
  /** Nombre ya traducido. Sin él el icono es decorativo. */
  titulo?: string;
}) {
  const color = COLOR[codigo];

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      {titulo ? <title>{titulo}</title> : null}
      <circle cx="24" cy="24" r="21.5" fill="#fff" stroke={color} strokeWidth="2.6" />
      <Dibujo codigo={codigo} c={color} />
    </svg>
  );
}
