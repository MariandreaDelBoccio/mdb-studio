import { useEffect, useRef } from "react";
import { BOOKING_URL, lab, projects, type ProjectId } from "../data";
import { scrollToId, useReducedMotion } from "../hooks";
import { useI18n } from "../i18n";

/** One piece per project, inner to outer: each is √φ+ bigger than the one before. */
const CARDS: { id: ProjectId; img: string; w: number; h: number }[] = [
  { id: "aether", img: "aether", w: 720, h: 480 },
  { id: "brote", img: "brote-line", w: 720, h: 450 },
  { id: "muse", img: "muse-coat", w: 720, h: 540 },
  { id: "nucleo", img: "nucleo-golden", w: 720, h: 468 },
  { id: "kai", img: "kai-bowl", w: 720, h: 450 },
];

const all = [...projects, lab];

export function SpiralHero() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const host = useRef<HTMLElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("../hero/spiral").then(({ startSpiral }) => {
      if (cancelled || !host.current) return;
      stop = startSpiral(host.current, { reduced });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [reduced]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToId(id);
  };

  // the full stop becomes the spiral's centre
  const tagline = t.hero.tagline.replace(/\.$/, "");
  // the line breaks after the comma, never leaving a short word hanging
  const [first, ...rest] = tagline.split(", ");

  return (
    <section className="hero shero" id="top" data-surface="light" ref={host}>
      <div className="spiral" aria-hidden="false">
        <svg className="spiral-svg" width="1" height="1" aria-hidden="true">
          <defs>
            <filter id="spiral-feather" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            {/* the ink passes behind the words: hidden over the copy, except the curl at the dot, and never over the reading text */}
            <mask id="spiral-mask" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000">
              <rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff" />
              <g className="spiral-mask-copy" fill="#000" filter="url(#spiral-feather)" />
              <circle className="spiral-mask-dot" cx="0" cy="0" fill="#fff" filter="url(#spiral-feather)" />
              <g className="spiral-mask-text" fill="#000" filter="url(#spiral-feather)" />
            </mask>
          </defs>
          <path className="spiral-line" pathLength={1} mask="url(#spiral-mask)" />
        </svg>
        <p className="spiral-note" aria-hidden="true">
          φ ≈ 1,618
        </p>
        <ul className="spiral-cards" aria-label={t.hero.cardsLabel}>
          {CARDS.map((c, i) => {
            const p = all.find((x) => x.id === c.id)!;
            return (
              <li key={c.img} className="spiral-card" data-aspect={(c.w / c.h).toFixed(3)} data-optional={c.id === "aether" ? "true" : undefined} hidden style={{ zIndex: 20 - i }}>
                <a href={p.href} target="_blank" rel="noreferrer" aria-label={`${p.name} — ${t.projects[c.id].category}`}>
                  <img src={`${import.meta.env.BASE_URL}spiral/${c.img}.webp`} alt="" width={c.w} height={c.h} draggable={false} />
                  <span className="spiral-tag">
                    {p.name} <em>{t.projects[c.id].category}</em>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="hero-copy">
        <p className="hero-kicker">{t.hero.kicker}</p>
        <h1>
          {rest.length ? (
            <>
              {first},<br />
              {rest.join(", ")}
            </>
          ) : (
            tagline
          )}
          <span className="hero-dot">.</span>
        </h1>
        <p className="hero-sub">{t.hero.sub}</p>
        <div className="hero-cta">
          {/* straight to the free call when there is a calendar; the form otherwise */}
          {BOOKING_URL ? (
            <a className="btn blush" href={BOOKING_URL} target="_blank" rel="noreferrer">
              {t.hero.cta2}
            </a>
          ) : (
            <a className="btn blush" href="#contact" onClick={go("contact")}>
              {t.hero.cta2}
            </a>
          )}
          <a className="hero-link" href="#work" onClick={go("work")}>
            {t.hero.cta} <span aria-hidden="true">→</span>
          </a>
        </div>
        <p className="hero-hint">{t.hero.spiralHint}</p>
      </div>

      {/* a quiet sign that the hero is drawn, kept faint so it never competes with the copy */}
      <p className="spiral-fig" aria-hidden="true">
        <span>FIG. 01</span>
        <span>
          r = a·φ<sup>θ/π</sup>
        </span>
        <span>
          θ <b className="spiral-theta">0</b>°
        </span>
      </p>
    </section>
  );
}
