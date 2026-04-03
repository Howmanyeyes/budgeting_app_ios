import type { ReactNode } from "react";

export type IconName =
  | "wallet"
  | "card"
  | "cash"
  | "food"
  | "cafe"
  | "leisure"
  | "transport"
  | "health"
  | "gifts"
  | "shopping"
  | "family"
  | "salary"
  | "other"
  | "tag";

interface AppIconProps {
  name: string;
  size?: number;
  className?: string;
}

type IconDef = {
  viewBox: string;
  children: ReactNode;
};

function hexToRgba(hex: string, alpha: number): string {
  const n = hex.replace("#", "").trim();
  if (n.length !== 6) return `rgba(128,128,128,${alpha})`;
  const r = Number.parseInt(n.slice(0, 2), 16);
  const g = Number.parseInt(n.slice(2, 4), 16);
  const b = Number.parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function pair(fgHex: string, bgAlpha = 0.24) {
  const h = fgHex.startsWith("#") ? fgHex : `#${fgHex}`;
  return { fg: h, bg: hexToRgba(h, bgAlpha) };
}

/**
 * Theme swatches from project `colors` file + legacy keys still stored in IndexedDB.
 * Picker order: `THEME_COLOR_OPTIONS`.
 */
const PALETTE_BY_NAME: Record<string, { fg: string; bg: string }> = {
  red: pair("#ff0000"),
  darkred: pair("#730000"),
  orange: pair("#ff6f00"),
  yellow: pair("#ffee00"),
  swampy: pair("#91ff00"),
  lime: pair("#00ff6f"),
  green: pair("#00ff04"),
  aqua: pair("#00ffaa"),
  olive: pair("#ADC178"),
  cyan: pair("#00f2ff"),
  sky: pair("#7BDFF2"),
  lightblue: pair("#005eff"),
  blue: pair("#0004ff"),
  darkblue: pair("#060073"),
  purple: pair("#8400ff"),
  darkpurple: pair("#4d0073"),
  pink: pair("#e600ff"),
  darkpink: pair("#730060"),
  lavender: pair("#E7C6FF"),
  white: { fg: "#3a4a42", bg: "rgba(247,255,247,0.72)" },
  // Legacy aliases (older saves)
  violet: pair("#8400ff"),
  rose: pair("#730060"),
  mint: pair("#00ffaa")
};

/** Single source for category + account color pickers */
export const THEME_COLOR_OPTIONS = [
  "red",
  "darkred",
  "orange",
  "yellow",
  "swampy",
  "lime",
  "green",
  "aqua",
  "olive",
  "cyan",
  "sky",
  "lightblue",
  "blue",
  "darkblue",
  "purple",
  "darkpurple",
  "pink",
  "darkpink",
  "lavender",
  "white"
] as const satisfies readonly (keyof typeof PALETTE_BY_NAME)[];

const PALETTE_CYCLE = THEME_COLOR_OPTIONS.map((k) => PALETTE_BY_NAME[k]!);

const ICONS: Record<IconName, IconDef> = {
  wallet: {
    viewBox: "0 0 24 24",
    children: (
      <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect width={18.5} height={3} x={2.75} y={18.376} rx={1} />
        <path d="M11.04 3.15L3.27 7.4a1 1 0 0 0-.52.877v.997a.6.6 0 0 0 .6.6h17.3a.6.6 0 0 0 .6-.6v-.997a1 1 0 0 0-.52-.877l-7.77-4.25a2 2 0 0 0-1.92 0M5.25 9.874v8.51m13.5-8.51v8.51m-4.25-8.51v8.51m-5-8.51v8.51" />
      </g>
    )
  },
  card: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="currentColor"
        d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2m0 14H4v-6h16zm0-10H4V6h16z"
      />
    )
  },
  cash: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="currentColor"
        d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15c0-1.09 1.01-1.85 2.7-1.85c1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61c0 2.31 1.91 3.46 4.7 4.13c2.5.6 3 1.48 3 2.41c0 .69-.49 1.79-2.7 1.79c-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55c0-2.84-2.43-3.81-4.7-4.4"
      />
    )
  },
  food: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.25 2.75v7a3 3 0 0 0 3 3h1m4-10v7a3 3 0 0 1-3 3h-1m0-10v10m0 0v8.5m13.5 0v-6.5m0 0V3.286a.536.536 0 0 0-.536-.536a4.464 4.464 0 0 0-4.464 4.464v5.536a2 2 0 0 0 2 2z"
      />
    )
  },
  cafe: {
    viewBox: "0 0 24 24",
    children: <path fill="currentColor" d="M6 3v6c0 2.97 2.16 5.43 5 5.91V19H8v2h8v-2h-3v-4.09c2.84-.48 5-2.94 5-5.91V3zm10 5H8V5h8z" />
  },
  leisure: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="currentColor"
        d="M20 6h-3V4c0-1.11-.89-2-2-2H9c-1.11 0-2 .89-2 2v2H4c-1.11 0-2 .89-2 2v11c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2M9 4h6v2H9zm11 15H4v-2h16zm0-5H4V8h3v2h2V8h6v2h2V8h3z"
      />
    )
  },
  transport: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="currentColor"
        d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16m11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5s1.5.67 1.5 1.5s-.67 1.5-1.5 1.5M5 11l1.5-4.5h11L19 11z"
      />
    )
  },
  health: {
    viewBox: "0 0 16 16",
    children: (
      <path
        fill="currentColor"
        d="M11.02 5.364a3 3 0 0 0-4.242-4.243L1.121 6.778a3 3 0 1 0 4.243 4.243l5.657-5.657Zm-6.413-.657l2.878-2.879a2 2 0 1 1 2.829 2.829L7.435 7.536zM12 8a4 4 0 1 1 0 8a4 4 0 0 1 0-8m-.5 1.042a3 3 0 0 0 0 5.917zm1 5.917a3 3 0 0 0 0-5.917z"
      />
    )
  },
  gifts: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 10h16v10H4z M4 10h16 M12 10v10 M8 10c-1.5 0-2-2-1-3s3-1 5 3 M16 10c1.5 0 2-2 1-3s-3-1-5 3"
      />
    )
  },
  shopping: {
    viewBox: "0 0 24 24",
    children: (
      <>
        <path
          fill="currentColor"
          d="M21.822 7.431A1 1 0 0 0 21 7H7.333L6.179 4.23A1.994 1.994 0 0 0 4.333 3H2v2h2.333l4.744 11.385A1 1 0 0 0 10 17h8c.417 0 .79-.259.937-.648l3-8a1 1 0 0 0-.115-.921z"
        />
        <circle cx={10.5} cy={19.5} r={1.5} fill="currentColor" />
        <circle cx={17.5} cy={19.5} r={1.5} fill="currentColor" />
      </>
    )
  },
  family: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="currentColor"
        d="M20 4H4c-1.103 0-2 .897-2 2v12c0 1.103.897 2 2 2h16c1.103 0 2-.897 2-2V6c0-1.103-.897-2-2-2zM8.715 8c1.151 0 2 .849 2 2s-.849 2-2 2s-2-.849-2-2s.848-2 2-2zm3.715 8H5v-.465c0-1.373 1.676-2.785 3.715-2.785s3.715 1.412 3.715 2.785V16zM19 15h-4v-2h4v2zm0-4h-5V9h5v2z"
      />
    )
  },
  salary: {
    viewBox: "0 0 24 24",
    children: (
      <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.75 9.894a2.5 2.5 0 0 1 2.5-2.5h11.5a2.5 2.5 0 0 1 2.5 2.5V17.5a2.5 2.5 0 0 1-2.5 2.5H6.25a2.5 2.5 0 0 1-2.5-2.5z" />
        <path d="M17.75 7.394H6.25a2.5 2.5 0 0 0-2.5 2.5v.303a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-.303a2.5 2.5 0 0 0-2.5-2.5M8.603 5.5a1.5 1.5 0 0 1 1.5-1.5h3.794a1.5 1.5 0 0 1 1.5 1.5v1.894H8.603z" />
      </g>
    )
  },
  other: {
    viewBox: "0 0 24 24",
    children: (
      <g fill="none">
        <path
          stroke="currentColor"
          strokeWidth={1.5}
          d="M5.732 20.5c-2.29 0-3.723-2.498-2.581-4.5L9.419 5.006c1.144-2.008 4.018-2.008 5.163 0L20.849 16c1.142 2.002-.291 4.5-2.581 4.5z"
        />
        <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M12 13.375V9" />
        <circle cx={1.25} cy={1.25} r={1.25} fill="currentColor" transform="matrix(1 0 0 -1 10.75 17.938)" />
      </g>
    )
  },
  tag: {
    viewBox: "0 0 24 24",
    children: (
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 8l6-6h8l2 2v8l-6 6z M15 7a1 1 0 1 0 0.01 0"
      />
    )
  }
};

export const iconOptions: IconName[] = Object.keys(ICONS) as IconName[];

export function getIconPalette(token: string) {
  const key = token.trim().toLowerCase();
  if (key && PALETTE_BY_NAME[key]) {
    return PALETTE_BY_NAME[key]!;
  }
  let hash = 0;
  for (let i = 0; i < token.length; i += 1) {
    hash = (hash * 31 + token.charCodeAt(i)) >>> 0;
  }
  return PALETTE_CYCLE[hash % PALETTE_CYCLE.length]!;
}

export function AppIcon({ name, size = 22, className }: AppIconProps) {
  const normalized = (name ?? "").split("|")[0];
  const key = (normalized in ICONS ? normalized : "other") as IconName;
  const def = ICONS[key];
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={def.viewBox}
      fill="none"
      stroke="none"
      aria-hidden="true"
    >
      {def.children}
    </svg>
  );
}
