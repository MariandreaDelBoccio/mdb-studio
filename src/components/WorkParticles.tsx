import { useCallback, useEffect, useRef, useState } from "react";
import { lab, projects, type Project, type ProjectId } from "../data";
import { hasWebGL, useNoHoverOrNarrow, useReducedMotion } from "../hooks";
import { useI18n } from "../i18n";
import type { ParticlesApi } from "../work/particles";

/**
 * The work, as ink. An editorial list on the left; on the right a cloud of
 * dots that forms each project's object as you point at its name. Opening one
 * pulls the cloud into the vermilion full stop of the hero, and the project
 * opens out of that point. Phones and reduced motion get golden-ratio cards.
 */

const ITEMS: Project[] = [...projects, lab];
const pad = (n: number) => String(n).padStart(2, "0");

function useMeta() {
  const { t } = useI18n();
  return (p: Project) => ({
    category: t.projects[p.id as ProjectId].category,
    blurb: t.projects[p.id as ProjectId].blurb,
    isLab: p.id === lab.id,
  });
}

function Particles() {
  const { t, lang } = useI18n();
  const meta = useMeta();
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<ParticlesApi | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const busy = useRef(false);
  const count = 9000;

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    import("../work/particles").then(({ startParticles }) => {
      if (cancelled || !canvas.current) return;
      const a = startParticles(canvas.current, ITEMS.map((p) => p.id), { count });
      api.current = a;
      stop = a.dispose;
    });
    return () => {
      cancelled = true;
      stop?.();
      api.current = null;
    };
  }, []);

  const point = (i: number) => {
    if (open || busy.current) return;
    setActive(i);
    api.current?.show(i);
  };

  const openItem = async (i: number, el: HTMLButtonElement) => {
    if (busy.current) return;
    busy.current = true;
    opener.current = el;
    setActive(i);
    api.current?.show(i);
    await api.current?.collapse();
    setOpen(true);
    busy.current = false;
  };

  const close = useCallback(() => {
    setOpen(false);
    api.current?.expand();
    opener.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const p = ITEMS[active];
  const m = meta(p);

  return (
    <div className="pw-body">
      <ol className="pw-list">
        {ITEMS.map((it, i) => {
          const im = meta(it);
          return (
            <li key={it.id} className={i === active ? "is-on" : ""}>
              <button
                type="button"
                aria-controls="pw-reveal"
                aria-expanded={open && i === active}
                onPointerEnter={() => point(i)}
                onFocus={() => point(i)}
                onClick={(e) => openItem(i, e.currentTarget)}
              >
                <span className="pw-num">φ / {pad(i + 1)}</span>
                <span className="pw-name">{it.name}</span>
                <span className="pw-meta">
                  {im.isLab ? `${t.work.labTag} · ` : ""}
                  {im.category}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="pw-stage">
        <span className="pw-corner tl" aria-hidden="true" />
        <span className="pw-corner tr" aria-hidden="true" />
        <span className="pw-corner bl" aria-hidden="true" />
        <span className="pw-corner br" aria-hidden="true" />
        <canvas ref={canvas} className="pw-canvas" aria-hidden="true" />
        <p className="pw-fig" aria-hidden="true">
          <span>FIG. 02</span>
          <span>{p.name}</span>
          <span>
            n = {count.toLocaleString(lang === "es" ? "es-ES" : "en-GB")} {t.work.dots}
          </span>
        </p>
        <p className="pw-hint">{t.work.hint}</p>

        <div id="pw-reveal" className={`pw-reveal${open ? " is-open" : ""}`} role="dialog" aria-modal="false" aria-label={p.name} inert={!open}>
          <figure>
            <img src={p.image} alt="" loading="lazy" />
          </figure>
          <div className="pw-reveal-text">
            <p className="pw-num">
              φ / {pad(active + 1)} · {m.category} · {p.stack}
            </p>
            <h3>{p.name}</h3>
            <p className="pw-blurb">{m.blurb}</p>
            <div className="pw-actions">
              <a className="btn blush" href={p.href} target="_blank" rel="noreferrer">
                {t.work.visit} ↗
              </a>
              <button ref={closeBtn} type="button" className="hero-link" onClick={close}>
                {t.work.close} ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Phones and reduced motion: each project in a golden rectangle. */
function GoldCards() {
  const { t } = useI18n();
  const meta = useMeta();
  return (
    <ol className="pw-gold">
      {ITEMS.map((it, i) => {
        const im = meta(it);
        return (
          <li key={it.id}>
            <a href={it.href} target="_blank" rel="noreferrer">
              <span className="pw-gold-img">
                <img src={it.image} alt="" loading="lazy" />
              </span>
              <span className="pw-gold-cap">
                <span className="pw-num">
                  φ / {pad(i + 1)} · {im.isLab ? `${t.work.labTag} · ` : ""}
                  {im.category}
                </span>
                <span className="pw-name">{it.name} ↗</span>
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

export function WorkParticles() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const narrow = useNoHoverOrNarrow();
  const [gl] = useState(() => hasWebGL());
  const particles = gl && !reduced && !narrow;

  return (
    <section id="work" className="pw" data-surface="light">
      <div className="pw-bar">
        <span>01 / {t.nav.work}</span>
        <span>[ φ / {pad(ITEMS.length)} ]</span>
      </div>
      <div className="pw-head">
        <h2 className="pw-title">{t.work.title}</h2>
        <p className="pw-lead">{t.work.lead}</p>
      </div>
      {particles ? <Particles /> : <GoldCards />}
    </section>
  );
}
