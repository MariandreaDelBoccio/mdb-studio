import { useEffect, useRef, useState } from "react";
import { hasWebGL, scrollToId, useReducedMotion } from "../hooks";
import { useI18n } from "../i18n";
import { SpiralHero } from "./SpiralHero";

const LETTERS = ["A", "U", "R", "E", "A"];

/** The golden spiral by default; ?hero=objetos or ?hero=bandera keep the earlier takes. */
export function Hero() {
  const v = new URLSearchParams(location.search).get("hero");
  return v === "objetos" || v === "bandera" ? <ObjectsHero /> : <SpiralHero />;
}

function ObjectsHero() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (!hasWebGL()) {
      setFallback(true);
      return;
    }
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        await document.fonts.load("600 120px Fraunces");
      } catch {
        /* the banner falls back to Georgia */
      }
      if (cancelled || !canvas.current || !host.current) return;
      try {
        const v = new URLSearchParams(location.search).get("hero");
        const mod =
          v === "bandera"
            ? (await import("../hero/banner")).startBanner
            : (await import("../hero/objects")).startObjects;
        if (cancelled) return;
        stop = mod(canvas.current, host.current, {
          reduced,
          wide: () => window.matchMedia("(min-width: 821px)").matches,
        });
      } catch {
        setFallback(true);
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [reduced]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToId(id);
  };

  return (
    <section className="hero" id="top" data-surface="light" ref={host}>
      {fallback ? (
        <div className="hero-flag" aria-hidden="true">
          {LETTERS.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      ) : (
        <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />
      )}
      <div className="hero-copy">
        <p className="hero-kicker">{t.hero.kicker}</p>
        <h1>{t.hero.tagline}</h1>
        <p className="hero-sub">{t.hero.sub}</p>
        <div className="hero-cta">
          <a className="btn solid" href="#work" onClick={go("work")}>
            {t.hero.cta}
          </a>
          <a className="btn" href="#contact" onClick={go("contact")}>
            {t.hero.cta2}
          </a>
        </div>
        {!reduced && !fallback && <p className="hero-hint">{t.hero.hint}</p>}
      </div>
    </section>
  );
}
