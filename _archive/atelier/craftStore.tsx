import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CraftFont = "display" | "brand" | "script";
export type CraftDensity = "air" | "balanced" | "dense";

export type CraftTheme = {
  font: CraftFont;
  accent: string;
  density: CraftDensity;
};

type CraftValue = CraftTheme & {
  setFont: (f: CraftFont) => void;
  setAccent: (c: string) => void;
  setDensity: (d: CraftDensity) => void;
};

const DEFAULT: CraftTheme = {
  font: "brand",
  accent: "#f0d4d4",
  density: "balanced",
};

const CraftContext = createContext<CraftValue | null>(null);

export function CraftProvider({ children }: { children: ReactNode }) {
  const [font, setFont] = useState<CraftFont>(DEFAULT.font);
  const [accent, setAccent] = useState(DEFAULT.accent);
  const [density, setDensity] = useState<CraftDensity>(DEFAULT.density);

  const value = useMemo(
    () => ({ font, accent, density, setFont, setAccent, setDensity }),
    [font, accent, density],
  );

  return (
    <CraftContext.Provider value={value}>{children}</CraftContext.Provider>
  );
}

export function useCraft() {
  const ctx = useContext(CraftContext);
  if (!ctx) throw new Error("useCraft within CraftProvider");
  return ctx;
}

export const ACCENTS = [
  { id: "blush", hex: "#f0d4d4", label: { en: "Blush", es: "Blush" } },
  { id: "lilac", hex: "#ddd6ea", label: { en: "Lilac", es: "Lila" } },
  { id: "sage", hex: "#d4d8c6", label: { en: "Sage", es: "Salvia" } },
  { id: "ink", hex: "#1a1a1a", label: { en: "Ink", es: "Tinta" } },
] as const;
