import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useI18n } from "../../i18n";
import { useCraft } from "./craftStore";
import { useIsMobile, useReducedMotion } from "./useReducedMotion";

const HeroWorld = lazy(() =>
  import("../gl/HeroWorld").then((m) => ({ default: m.HeroWorld })),
);

export function IntroStage() {
  const { t } = useI18n();
  const { accent, density, font } = useCraft();
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const stageRef = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reduced) return;
    const el = stageRef.current;
    if (!el) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      setPointer({
        x: ((e.clientX - r.left) / r.width) * 2 - 1,
        y: -(((e.clientY - r.top) / r.height) * 2 - 1),
      });
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    return () => el.removeEventListener("pointermove", onMove);
  }, [reduced]);

  return (
    <section
      className={`intro-stage intro-hero font-${font} density-${density}`}
      id="top"
      aria-label={t.hero.title}
      ref={stageRef}
      style={
        {
          "--craft-accent": accent,
          "--craft-gap":
            density === "air" ? "1.45" : density === "dense" ? "0.78" : "1",
        } as CSSProperties
      }
    >
      <div className="intro-hero-stage" aria-hidden>
        <div className="intro-hero-fallback" />
        {reduced ? null : (
          <Suspense fallback={null}>
            <HeroWorld
              pointer={pointer}
              accent={accent}
              reduced={reduced}
              mobile={mobile}
            />
          </Suspense>
        )}
      </div>

      <div className="intro-hero-veil" aria-hidden />

      <div className="intro-hero-inner">
        <h1 className="intro-hero-word">
          mdb<span className="plus">+</span>
        </h1>
        <p className="intro-hero-tagline">{t.hero.title}</p>
        <p className="intro-hero-make">Make. Design. Build.</p>
        <p className="intro-hero-lead">{t.hero.lead}</p>
        <div className="hero-cta intro-cta">
          <a className="btn solid" href="#work">
            {t.hero.cta}
          </a>
          <a className="btn ghost" href="#contact">
            {t.hero.cta2}
          </a>
        </div>
      </div>
    </section>
  );
}
