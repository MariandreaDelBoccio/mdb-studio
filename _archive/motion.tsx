import { useEffect, useState } from "react";

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return fine;
}

export function Cursor() {
  const reduced = usePrefersReducedMotion();
  const fine = useFinePointer();
  const [pos, setPos] = useState({ x: -80, y: -80 });
  const [hover, setHover] = useState(false);
  const [sparkle, setSparkle] = useState(false);

  useEffect(() => {
    if (!fine || reduced) return;
    document.body.classList.add("has-cursor");
    let x = -80;
    let y = -80;
    let tx = x;
    let ty = y;
    let raf = 0;

    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      document.documentElement.style.setProperty("--spot-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--spot-y", `${e.clientY}px`);
      const node = document.elementFromPoint(e.clientX, e.clientY);
      const interactive = Boolean(node?.closest("a, button"));
      setHover(interactive);
      setSparkle(
        Boolean(node?.closest(".intro-hero-stage, .work-frame, .stamp")),
      );
    };

    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      setPos({ x, y });
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", move);
    raf = requestAnimationFrame(tick);
    return () => {
      document.body.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [fine, reduced]);

  if (!fine || reduced) return null;

  const cls = [
    "cursor",
    "cursor-atelier",
    hover ? "is-hover" : "",
    sparkle ? "is-sparkle" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div className="cursor-spotlight" aria-hidden="true" />
      <div
        className={cls}
        style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
        aria-hidden="true"
      >
        <span />
      </div>
    </>
  );
}
