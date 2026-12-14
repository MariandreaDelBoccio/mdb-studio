import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { lab, projects, type ProjectId } from "../data";
import { useI18n } from "../i18n";
import { hasWebGL, scrollToY, useReducedMotion } from "../hooks";

function useReveal() {
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    document.documentElement.classList.add("reveal-ready");
    const nodes = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
  return root;
}

function ProjectTile({
  href,
  name,
  number,
  category,
  image,
  openLabel,
  reduced,
  delay,
}: {
  href: string;
  name: string;
  number: string;
  category: string;
  image: string;
  openLabel: string;
  reduced: boolean;
  delay: number;
}) {
  const media = useRef<HTMLSpanElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const raf = useRef(0);

  useEffect(() => {
    if (reduced) return;
    const tick = () => {
      current.current.x += (target.current.x - current.current.x) * 0.12;
      current.current.y += (target.current.y - current.current.y) * 0.12;
      if (img.current) {
        const hovering = Math.hypot(target.current.x, target.current.y) > 0.2;
        const s = hovering ? 1.02 : 1;
        img.current.style.transform = `translate3d(${current.current.x.toFixed(2)}px, ${current.current.y.toFixed(2)}px, 0) scale(${s})`;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [reduced]);

  const onMove = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    if (reduced || !media.current) return;
    const r = media.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    target.current = { x: nx * 6, y: ny * 4 };
  };

  const onLeave = () => {
    target.current = { x: 0, y: 0 };
  };

  return (
    <a
      className="feat"
      href={href}
      target="_blank"
      rel="noreferrer"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-reveal="rise"
      style={{ transitionDelay: `${delay}ms` }}
      aria-label={`${openLabel}: ${name}`}
    >
      <span className="feat-media" ref={media}>
        <img ref={img} src={image} alt="" draggable={false} loading="lazy" />
      </span>
      <span className="feat-meta">
        <span className="feat-tags">
          <span className="feat-num">{number}</span>
          <span aria-hidden>·</span>
          <span>{category}</span>
        </span>
        <span className="feat-title">
          <span className="feat-arrow" aria-hidden>
            →
          </span>
          <span className="feat-name">{name}</span>
        </span>
      </span>
    </a>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Scroll-driven WebGL showcase: each project is poured over the last in vermilion glaze. */
function Gallery({ onFail }: { onFail: () => void }) {
  const { t } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [idx, setIdx] = useState(0);
  const n = projects.length;

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const { startGallery } = await import("../work/gallery");
        if (cancelled || !canvas.current || !track.current || !stage.current) return;
        stop = startGallery(canvas.current, track.current, stage.current, {
          items: projects.map((p) => ({ id: p.id, image: p.image, href: p.href })),
          wide: () => window.matchMedia("(min-width: 821px)").matches,
          onIndex: setIdx,
        });
      } catch {
        onFail();
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [onFail]);

  const jump = (k: number) => {
    const el = track.current;
    if (!el) return;
    const span = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    // land on the hold of project k, not mid-pour
    scrollToY(top + (span * k) / Math.max(1, n - 1));
  };

  return (
    <div className="gallery" ref={track} style={{ height: `${n * 100}svh` }} data-surface="dark">
      <div className="gallery-stage" ref={stage}>
        <canvas ref={canvas} className="gallery-canvas" aria-hidden="true" />
        <div className="gallery-head">
          <h2>{t.work.title}</h2>
          <p className="gallery-count" aria-hidden="true">
            {pad(idx + 1)} / {pad(n)}
          </p>
        </div>
        <ol className="gallery-info">
          {projects.map((p, k) => {
            const copy = t.projects[p.id as ProjectId];
            return (
              <li key={p.id} className={k === idx ? "is-on" : ""}>
                <p className="gi-cat">
                  {p.number} · {copy.category}
                </p>
                <h3>{p.name}</h3>
                <p className="gi-blurb">{copy.blurb}</p>
                <a
                  className="gi-link"
                  href={p.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${t.work.open}: ${p.name}`}
                  onFocus={() => k !== idx && jump(k)}
                >
                  {t.work.open} ↗
                </a>
              </li>
            );
          })}
        </ol>
        <div className="gallery-dots">
          {projects.map((p, k) => (
            <button
              key={p.id}
              type="button"
              className={k === idx ? "is-on" : ""}
              aria-label={p.name}
              aria-current={k === idx}
              tabIndex={-1}
              onClick={() => jump(k)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorkStage() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const root = useReveal();
  const [gl, setGl] = useState(() => hasWebGL());
  const showGallery = gl && !reduced;

  useEffect(() => {
    [...projects, lab].forEach((p) => {
      const img = new Image();
      img.src = p.image;
    });
  }, []);

  return (
    <section id="work" className="work-wrap" ref={root}>
      {showGallery && <Gallery onFail={() => setGl(false)} />}
      <div className="work" data-surface="light">
      {!showGallery && (
      <header className="work-head" data-reveal="rise">
        <h2>{t.work.title}</h2>
      </header>
      )}

      {!showGallery && (
      <div className="feat-grid">
        {projects.map((project, i) => {
          const copy = t.projects[project.id as ProjectId];
          return (
            <ProjectTile
              key={project.id}
              href={project.href}
              name={project.name}
              number={project.number}
              category={copy.category}
              image={project.image}
              openLabel={t.work.open}
              reduced={reduced}
              delay={i * 40}
            />
          );
        })}
      </div>
      )}

      <div className="lab" data-reveal="rise">
        <div className="lab-text">
          <p className="lab-kicker">{t.work.lab.kicker}</p>
          <h3>{t.work.lab.title}</h3>
          <p>{t.work.lab.text}</p>
        </div>
        <ProjectTile
          href={lab.href}
          name={lab.name}
          number={lab.number}
          category={t.projects.aether.category}
          image={lab.image}
          openLabel={t.work.open}
          reduced={reduced}
          delay={0}
        />
      </div>
      </div>
    </section>
  );
}
